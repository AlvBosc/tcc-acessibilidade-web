/*
 * Importa os relatórios da extensão axe DevTools: npm run import:axe-devtools
 *
 * Os originais, em reports/axe/devtools, foram exportados pelo pesquisador e não são
 * alterados. O script não executa análise: ele confere os totais, grava cópias sem
 * dados pessoais em data/processed/axe-devtools e liga cada elemento apontado às
 * falhas do catálogo, com as mesmas regras usadas no axe-core.
 *
 * Cada página tem um relatório original e, se houver, um reteste complementar, com
 * "-reteste" no fim do nome. O reteste é guardado em uma lista separada.
 */

import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { caminho, carregarCatalogos, criarIdSessao, gravarJson, lerJson, relativo } from "../lib/arquivos.js";
import { conferirRelatorio, ehReteste, houveCaptura, localizarPaginaDoRelatorio, removerDadosPessoais } from "../lib/axe-devtools.js";
import { marcarElementos } from "../lib/marcacao.js";
import { VIEWPORT, calcularHashPrototipos, obterUrl } from "../lib/sessao.js";
import { iniciarServidorLivre } from "../lib/servidor.js";

const ORIGEM = caminho("reports/axe/devtools");
const DESTINO = caminho("data/processed/axe-devtools");

const { paginas, falhas } = await carregarCatalogos();
const nomes = (await readdir(ORIGEM)).filter((nome) => nome.endsWith(".json")).sort();
/*
 * Resumos da importação anterior. Se um editor só indentou o original, a forma compacta
 * reproduz o resumo da exportação, que é mantido. Qualquer mudança de conteúdo gera outro.
 */
const anterior = await lerJson(caminho("data/processed/axe-devtools/sessao.json")).catch((erro) => {
	if (erro.code !== "ENOENT") {
		throw erro;
	}
	return { execucoes: [], retestes: [] };
});

function obterResumo(nome, texto) {
	const registrado = [...anterior.execucoes, ...anterior.retestes]
		.find((item) => item.original.arquivo.endsWith(`/${nome}`))?.original.sha256;
	const resumos = [texto, JSON.stringify(JSON.parse(texto))].map(
		(conteudo) => createHash("sha256").update(conteudo).digest("hex")
	);
	return resumos.includes(registrado) ? registrado : resumos[0];
}

const lidos = new Map();

for (const nome of nomes) {
	const texto = await readFile(caminho("reports/axe/devtools", nome), "utf8");
	const relatorio = JSON.parse(texto);
	const pagina = localizarPaginaDoRelatorio(relatorio.url, paginas.paginas);
	const erros = conferirRelatorio(relatorio);
	const reteste = ehReteste(nome);
	const chave = `${pagina?.id}${reteste ? "-reteste" : ""}`;

	if (!pagina) {
		erros.push(`o endereço ${relatorio.url} não corresponde a uma página do estudo`);
	} else if (lidos.has(chave)) {
		erros.push(`a página ${pagina.id} tem mais de um ${reteste ? "reteste" : "relatório original"}`);
	}
	if (erros.length > 0) {
		throw new Error(`${nome}:\n${erros.join("\n")}`);
	}

	lidos.set(chave, {
		nome,
		reteste,
		pagina,
		relatorio,
		sha256: obterResumo(nome, texto)
	});
}

if (lidos.size === 0) {
	throw new Error(`Não há relatórios em ${relativo(ORIGEM)}.`);
}

for (const { nome, reteste, pagina } of lidos.values()) {
	if (reteste && !lidos.has(pagina.id)) {
		throw new Error(`${nome}: o reteste não tem relatório original correspondente.`);
	}
}

const servidor = await iniciarServidorLivre({ raiz: caminho(".") });
const navegador = await chromium.launch({ channel: "chrome" });
const execucoes = [];
const retestes = [];
const ordenados = paginas.paginas.flatMap((pagina) => [pagina.id, `${pagina.id}-reteste`]).filter((chave) => lidos.has(chave));

for (const chave of ordenados) {
	const { nome, reteste, pagina, relatorio, sha256 } = lidos.get(chave);
	const aba = await navegador.newPage({ viewport: VIEWPORT, locale: "pt-BR" });

	// A página é aberta só para localizar os elementos que o relatório já apontou.
	const resposta = await aba.goto(obterUrl(pagina, servidor.base), { waitUntil: "load" });
	if (!resposta.ok()) {
		throw new Error(`${pagina.id}: HTTP ${resposta.status()}`);
	}

	const marcacao = await marcarElementos(aba, pagina, falhas.falhas, relatorio.allIssues.map((item) => ({
		regra: item.ruleId,
		tipo: item.needsReview ? "incomplete" : "violations",
		seletor: [item.selector[0]].flat()[0]
	})));
	const perdidos = marcacao.itens.filter((item) => !item.localizado);
	await aba.close();

	if (perdidos.length > 0) {
		throw new Error(`${pagina.id}: elementos não localizados: ${perdidos.map((item) => item.seletor).join(", ")}`);
	}

	const arquivo = caminho("data/processed/axe-devtools", `${chave}.json`);
	await gravarJson(arquivo, removerDadosPessoais(relatorio));

	(reteste ? retestes : execucoes).push({
		pagina: pagina.id,
		execucao: reteste ? 2 : 1,
		url: relatorio.url,
		dataHora: relatorio.testingStartDate,
		versaoFerramenta: relatorio.extensionVersion,
		versaoMotor: relatorio.axeVersion,
		arquivoJson: relativo(arquivo),
		original: { arquivo: `reports/axe/devtools/${nome}`, sha256 },
		captura: houveCaptura(relatorio),
		valida: true,
		motivo: null,
		marcacao
	});
	console.log(`${chave}: ${relatorio.allIssues.length} ocorrências`);
}

await navegador.close();
await servidor.encerrar();

const inicio = execucoes.map((item) => item.dataHora).sort()[0];

await gravarJson(`${DESTINO}/sessao.json`, {
	sessao: criarIdSessao(new Date(inicio)),
	ferramenta: "axe DevTools",
	modo: "Extensão do Chrome operada pelo pesquisador. Os relatórios foram exportados por ela e importados sem nova análise.",
	configuracao: { padrao: "WCAG 2.1 AA", boasPraticas: false, regrasExperimentais: false },
	fuso: "As datas dos relatórios estão em UTC. A identificação da sessão e as tabelas usam o horário de Brasília.",
	importadoEm: new Date().toISOString(),
	// Código dos protótipos no momento da importação.
	ambiente: { hashPrototipos: await calcularHashPrototipos() },
	execucoes,
	// Avaliações complementares, fora dos totais principais.
	retestes
});

console.log(`\n${execucoes.length} relatórios e ${retestes.length} retestes importados em ${relativo(DESTINO)}.`);
