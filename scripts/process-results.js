/*
 * Processa a coleta: npm run results:process
 *
 * Lê data/raw (Lighthouse e axe-core) e os resultados importados das extensões, em
 * data/processed/axe-devtools e data/processed/wave, e grava em data/processed. Os
 * arquivos de origem nunca são alterados.
 *
 * Usa a sessão mais recente de cada ferramenta. Para reprocessar outra, defina
 * TCC_SESSAO_ANALISE com o identificador da sessão.
 */

import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { caminho, carregarCatalogos, gravarJson, gravarTexto, lerJson, relativo } from "../lib/arquivos.js";
import { listarApontamentosAvancados, obterConfianca, obterDimensoes } from "../lib/axe-devtools.js";
import { consolidar } from "../lib/consolidacao.js";
import { gerarCsv } from "../lib/csv.js";
import { formatarDataHora, obterDataLocal } from "../lib/formato.js";
import { criarMapaCriterios, normalizarAxe, normalizarAxeDevtools, normalizarLighthouse } from "../lib/normalizacao.js";
import { calcularHashPrototipos } from "../lib/sessao.js";
import { gerarTabelas } from "../lib/tabelas.js";
import { CATEGORIAS_WAVE, calcularDeteccoesWave, listarCriteriosWave } from "../lib/wave.js";

const avisos = [];

/* ---------- Sessões ---------- */

async function localizarSessao(pasta) {
	const raiz = caminho("data/raw", pasta);
	const desejada = process.env.TCC_SESSAO_ANALISE;

	if (!existsSync(raiz)) {
		return null;
	}

	const id = (await readdir(raiz))
		.map((nome) => nome.replace(/\.json$/, ""))
		.filter((nome) => !desejada || nome === desejada)
		.sort()
		.at(-1);

	if (!id) {
		return null;
	}

	const arquivoUnico = caminho("data/raw", pasta, `${id}.json`);
	const arquivo = existsSync(arquivoUnico)
		? arquivoUnico
		: caminho("data/raw", pasta, id, "sessao.json");

	if (!existsSync(arquivo)) {
		throw new Error(`A sessão ${id} de ${pasta} está incompleta: falta sessao.json.`);
	}

	return { ...(await lerJson(arquivo)), arquivo: relativo(arquivo) };
}

/** Resultados das extensões, gravados por npm run import:axe-devtools e import:wave. */
async function localizarImportacao(ferramenta) {
	const arquivo = caminho("data/processed", ferramenta, "sessao.json");
	return existsSync(arquivo) ? { ...(await lerJson(arquivo)), arquivo: relativo(arquivo) } : null;
}

/** Mantém os metadados da sessão, sem as listas de resultados. */
function descreverSessao(sessao) {
	if (!sessao) {
		return null;
	}

	const { execucoes, resultados, testes, verificacoes, relatorios, falhas, retestes, ...dados } = sessao;
	const registros = execucoes ?? verificacoes ?? [];
	const listarUnicos = (campo) => [...new Set(registros.map((item) => item[campo]).filter(Boolean))];

	return {
		...dados,
		inicio: registros.map((item) => item.dataHora).sort()[0] ?? dados.dataHora ?? relatorios?.[0]?.acessadoEm ?? null,
		versoesFerramenta: listarUnicos("versaoFerramenta"),
		navegadores: dados.navegador ? [dados.navegador] : listarUnicos("navegador")
	};
}

/* ---------- Avaliações automáticas ---------- */

const TIPOS_VIOLACAO = ["reprovada", "violations"];

/**
 * Uma falha é apontada quando o elemento está no catálogo E a regra se refere a um
 * critério da falha. Coincidir só no elemento, ou só no critério, não basta.
 */
function calcularDeteccoes(marcacao, ocorrencias, falhas) {
	const criteriosDaRegra = new Map(ocorrencias.map((item) => [item.regra, item.criterios]));
	const contarDistintos = (lista) => new Set(lista.map((item) => item.caminho ?? item.seletor)).size;

	return Object.fromEntries(Object.entries(marcacao.elementosPorFalha).map(([id, total]) => {
		const falha = falhas.find((item) => item.id === id);
		const aceitos = [falha.criterioPrincipal, ...falha.criteriosSecundarios];
		const itens = marcacao.itens.filter((item) => item.falhas.includes(id)
			&& (criteriosDaRegra.get(item.regra) ?? []).some((criterio) => aceitos.includes(criterio)));
		const violacoes = itens.filter((item) => TIPOS_VIOLACAO.includes(item.tipo));
		const revisoes = itens.filter((item) => !TIPOS_VIOLACAO.includes(item.tipo));

		return [id, {
			total,
			apontados: contarDistintos(violacoes),
			inconclusivos: contarDistintos(revisoes),
			regras: [...new Set((violacoes.length > 0 ? violacoes : revisoes).map((item) => item.regra))]
		}];
	}));
}

/** Nas páginas da BAD, separa os elementos da moldura do W3C. */
function contarRegioes(marcacao) {
	const violacoes = marcacao.itens.filter((item) => TIPOS_VIOLACAO.includes(item.tipo) && item.regiao);
	const contar = (regiao) => violacoes.filter((item) => item.regiao === regiao).length;

	if (violacoes.length === 0) {
		return null;
	}

	return {
		moldura: contar("moldura"),
		demonstracao: contar("demonstracao"),
		pagina: contar("pagina")
	};
}

async function converterExecucao(ferramenta, execucao, { falhas, mapa }) {
	const base = {
		ferramenta,
		pagina: execucao.pagina,
		execucao: execucao.execucao,
		url: execucao.url,
		dataHora: execucao.dataHora,
		navegador: execucao.navegador ?? null,
		versaoFerramenta: execucao.versaoFerramenta ?? null,
		valida: execucao.valida,
		motivo: execucao.motivo
	};

	if (!execucao.valida) {
		return { ...base, pontuacao: null, ocorrencias: [] };
	}

	const relatorio = await lerJson(caminho(execucao.arquivoJson));
	const normalizar = ferramenta === "lighthouse" ? normalizarLighthouse : normalizarAxe;
	const dados = normalizar(relatorio, mapa);

	return {
		...base,
		...dados,
		evidencias: {
			json: execucao.arquivoJson,
			html: execucao.arquivoHtml,
			captura: execucao.arquivoCaptura ?? null
		},
		deteccoes: calcularDeteccoes(execucao.marcacao, dados.ocorrencias, falhas),
		regioes: contarRegioes(execucao.marcacao)
	};
}

/** Acrescenta à avaliação os totais e as condições que só o relatório da extensão informa. */
function completarAxeDevtools(avaliacao, relatorio, execucao) {
	const { critical, serious, moderate, minor, needsReview } = relatorio.issueSummary;
	const violacoes = avaliacao.ocorrencias.filter((item) => item.tipo === "violacao");
	const listarFalhas = (filtro) => Object.entries(avaliacao.deteccoes)
		.filter(([, item]) => filtro(item))
		.map(([id]) => id)
		.join(";");

	return {
		...avaliacao,
		navegador: "Google Chrome (versão não informada no relatório)",
		versaoMotor: execucao.versaoMotor,
		totalIssues: critical + serious + moderate + minor,
		critical,
		serious,
		moderate,
		minor,
		needsReview,
		falhasDetectadas: listarFalhas((item) => item.apontados > 0 && item.apontados >= item.total),
		falhasParciais: listarFalhas((item) => item.apontados > 0 && item.apontados < item.total),
		falhasInconclusivas: listarFalhas((item) => item.apontados === 0 && item.inconclusivos > 0),
		criterios: [...new Set(violacoes.flatMap((item) => item.criterios))].sort().join(";"),
		detalhes: violacoes.map(
			(item) => `${item.regra}${item.avancada ? " (avançada, IA)" : ""}: ${item.elementos}`
		).join("; "),
		evidencia: execucao.arquivoJson,
		original: execucao.original,
		dimensoes: obterDimensoes(relatorio),
		captura: execucao.captura,
		confianca: obterConfianca(relatorio),
		apontamentosAvancados: listarApontamentosAvancados(relatorio)
	};
}

async function converterAxeDevtools(execucao, { falhas, mapa }) {
	const relatorio = await lerJson(caminho(execucao.arquivoJson));
	const { ocorrencias } = normalizarAxeDevtools(relatorio, mapa);

	return completarAxeDevtools({
		ferramenta: "axe-devtools",
		pagina: execucao.pagina,
		execucao: execucao.execucao,
		url: execucao.url,
		dataHora: execucao.dataHora,
		versaoFerramenta: execucao.versaoFerramenta,
		valida: execucao.valida,
		motivo: execucao.motivo,
		pontuacao: null,
		ocorrencias,
		evidencias: { json: execucao.arquivoJson, html: null, captura: null },
		deteccoes: calcularDeteccoes(execucao.marcacao, ocorrencias, falhas),
		regioes: contarRegioes(execucao.marcacao)
	}, relatorio, execucao);
}

async function converterWave(execucao, catalogo) {
	const { resumo, aimScore, detalhes, semDetalhamento, capturas } = await lerJson(caminho(execucao.arquivoJson));
	const deteccoes = calcularDeteccoesWave(detalhes, execucao.elementosPorFalha, catalogo.falhas);
	const listarFalhas = (filtro) => Object.entries(deteccoes)
		.filter(([, item]) => filtro(item))
		.map(([id]) => id)
		.join(";");

	return {
		ferramenta: "wave",
		pagina: execucao.pagina,
		execucao: execucao.execucao,
		dataHora: execucao.dataHora,
		navegador: execucao.navegador ?? null,
		versaoFerramenta: execucao.versaoFerramenta,
		valida: execucao.valida,
		motivo: execucao.motivo,
		pontuacao: null,
		...resumo,
		aimScore,
		detalhes,
		semDetalhamento,
		capturas,
		deteccoes,
		falhasDetectadas: listarFalhas((item) => item.apontados > 0 && item.apontados >= item.total),
		falhasParciais: listarFalhas((item) => item.apontados > 0 && item.apontados < item.total),
		falhasInconclusivas: listarFalhas((item) => item.apontados === 0 && item.inconclusivos > 0),
		// Só os erros contam como apontamento de um critério. Alertas ficam à parte.
		criterios: listarCriteriosWave(detalhes, ["errors", "contrastErrors"], catalogo.tipos),
		criteriosAlertas: listarCriteriosWave(detalhes, ["alerts"], catalogo.tipos),
		descricaoDetalhes: CATEGORIAS_WAVE.flatMap(
			({ id }) => (detalhes[id] ?? []).map((item) => `${item.tipo}: ${item.quantidade}`)
		).join("; "),
		evidencia: capturas[0].arquivo,
		evidencias: { json: execucao.arquivoJson, html: null, captura: capturas[0].arquivo }
	};
}

/* ---------- Conferências ---------- */

async function conferirSessoes(sessoes) {
	const hashAtual = await calcularHashPrototipos();

	for (const nome of ["lighthouse", "axe", "contraste", "controle"]) {
		const sessao = sessoes[nome];

		if (!sessao) {
			avisos.push(`Não há coleta de ${nome}.`);
		} else if (sessao.ambiente.hashPrototipos !== hashAtual) {
			avisos.push(`O código dos protótipos mudou depois da coleta de ${nome}. Repita as auditorias.`);
		}
	}

	if (sessoes.lighthouse && sessoes.axe && sessoes.lighthouse.sessao !== sessoes.axe.sessao) {
		avisos.push("Lighthouse e axe-core foram executados em sessões diferentes.");
	}

	const importacao = sessoes["axe-devtools"];

	for (const [id, nome] of [["axe-devtools", "axe DevTools"], ["wave", "WAVE"]]) {
		if (sessoes[id] && sessoes[id].ambiente.hashPrototipos !== hashAtual) {
			avisos.push(`O código dos protótipos mudou depois da importação do ${nome}. Repita a coleta da extensão.`);
		}
	}

	// O TCC prevê a mesma data para as ferramentas, no horário local do pesquisador.
	for (const nome of ["lighthouse", "axe"]) {
		const datas = [sessoes[nome], importacao].map(
			(sessao) => new Set((sessao?.execucoes ?? []).map((item) => obterDataLocal(item.dataHora)))
		);
		if (datas.every((conjunto) => conjunto.size > 0) && new Set([...datas[0], ...datas[1]]).size > 1) {
			avisos.push(`As coletas de ${nome} e do axe DevTools não ocorreram na mesma data.`);
		}
	}

	const listarDatas = (sessao) => (sessao?.execucoes ?? []).map((item) => obterDataLocal(item.dataHora));
	const datasWave = new Set(listarDatas(sessoes.wave));
	const outras = ["lighthouse", "axe", "axe-devtools"].flatMap((nome) => listarDatas(sessoes[nome]));

	if (datasWave.size > 0 && outras.some((data) => !datasWave.has(data))) {
		const descrever = (datas) => [...new Set(datas)].sort().map(formatarDataHora).join(" e ");
		avisos.push(`O WAVE foi aplicado em ${descrever(datasWave)}, e as demais ferramentas, em ${descrever(outras)}. O TCC prevê a mesma data. A flexibilização está proposta e depende da aprovação da orientação.`);
	}
}

/* ---------- Execução ---------- */

const { paginas, falhas, criterios } = await carregarCatalogos();
const catalogos = { paginas, falhas, criterios };
const sessoes = {};

for (const nome of ["disponibilidade", "bad-relatorios", "contraste", "controle", "axe", "lighthouse"]) {
	sessoes[nome] = await localizarSessao(nome);
}

for (const nome of ["axe-devtools", "wave"]) {
	sessoes[nome] = await localizarImportacao(nome);
}

await conferirSessoes(sessoes);

const contexto = { falhas: falhas.falhas, mapa: criarMapaCriterios(criterios) };
const avaliacoes = [];

for (const ferramenta of ["lighthouse", "axe"]) {
	for (const execucao of sessoes[ferramenta]?.execucoes ?? []) {
		avaliacoes.push(await converterExecucao(ferramenta, execucao, contexto));
	}
}

for (const execucao of sessoes["axe-devtools"]?.execucoes ?? []) {
	avaliacoes.push(await converterAxeDevtools(execucao, contexto));
}

const catalogoWave = await lerJson(caminho("data/catalog/wave.json"));

for (const execucao of sessoes.wave?.execucoes ?? []) {
	avaliacoes.push(await converterWave(execucao, catalogoWave));
}

// Os retestes ficam fora de "avaliacoes", para não duplicar ocorrências nos totais.
const retestesAxeDevtools = [];

for (const execucao of sessoes["axe-devtools"]?.retestes ?? []) {
	retestesAxeDevtools.push(await converterAxeDevtools(execucao, contexto));
}

const coleta = {
	natureza: "Dados reais produzidos pelas ferramentas. Não há dados demonstrativos neste arquivo.",
	geradoEm: new Date().toISOString(),
	avisos,
	sessoes: Object.fromEntries(
		Object.entries(sessoes).map(([nome, sessao]) => [nome, descreverSessao(sessao)])
	),
	disponibilidade: sessoes.disponibilidade?.verificacoes ?? [],
	relatoriosBad: sessoes["bad-relatorios"]?.relatorios ?? [],
	contraste: sessoes.contraste?.resultados ?? [],
	controle: sessoes.controle ? { falhas: sessoes.controle.falhas } : null,
	avaliacoes,
	retestesAxeDevtools,
	// Tipos, critérios e classificação das falhas, usados também pelo dashboard.
	catalogoWave
};
const resultados = consolidar({ catalogos, coleta });

await gravarJson(caminho("data/processed/coleta.json"), coleta);
await gravarJson(caminho("data/processed/resultados.json"), resultados);

for (const tabela of gerarTabelas(resultados)) {
	await gravarTexto(
		caminho("data/processed/csv", `${tabela.id}.csv`),
		gerarCsv(tabela.colunas, tabela.linhas)
	);
}

console.log(`\nAvaliações por ferramenta: ${avaliacoes.length}.`);
avisos.forEach((aviso) => console.warn(`AVISO: ${aviso}`));
console.log("Resultados em data/processed/.");
