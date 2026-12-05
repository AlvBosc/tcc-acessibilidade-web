/*
 * Gera a planilha XLSX de coleta e análise: npm run spreadsheet:generate
 *
 * Cada execução cria um arquivo novo, com data e hora no nome, e move os anteriores
 * para reports/comparison/historico. Todos os valores vêm dos relatórios ou de
 * fórmulas. As fórmulas tratam célula vazia como dado ausente, e nunca como zero.
 */

import { mkdir, readdir, rename } from "node:fs/promises";
import ExcelJS from "exceljs";
import { caminho, criarIdSessao, lerJson, relativo } from "../lib/arquivos.js";
import { FERRAMENTAS } from "../lib/consolidacao.js";
import { VERSOES, formatarDataHora } from "../lib/formato.js";
import { ESTADOS } from "../lib/indicadores.js";
import { CATEGORIAS_WAVE, CONJUNTOS_WAVE } from "../lib/wave.js";
import { MEDIDAS_AXE_DEVTOOLS, descreverCaptura, descreverDimensoes, gerarTabelas } from "../lib/tabelas.js";

const AUSENTE = "Pendente";
const COR_CABECALHO = "FF1D4F80";
const COR_LINHA = "FFB9C9D8";

const resultados = await lerJson(caminho("data/processed/resultados.json"));
const catalogo = await lerJson(caminho("data/catalog/falhas.json"));
const criterios = new Map(
	(await lerJson(caminho("data/catalog/criterios.json"))).criterios.map((item) => [item.id, item])
);
const { paginas } = resultados;
const planilha = new ExcelJS.Workbook();

planilha.created = new Date();
planilha.calcProperties.fullCalcOnLoad = true;

/* ---------- Apoio ---------- */

/** Cria uma aba com cabeçalho fixo, filtro e bordas. colunas: [título, largura]. */
function criarAba(nome, colunas, linhas) {
	const aba = planilha.addWorksheet(nome, { views: [{ state: "frozen", ySplit: 1 }] });

	aba.columns = colunas.map(([titulo, largura]) => ({ header: titulo, width: largura }));
	linhas.forEach((linha) => aba.addRow(linha));
	aba.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: colunas.length } };

	aba.eachRow((linha, numero) => linha.eachCell({ includeEmpty: true }, (celula) => {
		const borda = { style: "thin", color: { argb: COR_LINHA } };
		celula.border = { top: borda, bottom: borda, left: borda, right: borda };
		celula.alignment = { vertical: "top", wrapText: true };

		if (numero === 1) {
			celula.font = { bold: true, color: { argb: "FFFFFFFF" } };
			celula.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COR_CABECALHO } };
		}
	}));

	return aba;
}

/** Data da avaliação, sem valor quando não houve coleta. */
function descreverData(registro) {
	return registro?.dataHora ? formatarDataHora(registro.dataHora) : undefined;
}

/** A célula vazia continua vazia; nunca recebe zero. */
function valorOuVazio(valor) {
	return valor ?? null;
}

/** Informação que a evidência não mostra. Sem coleta, a célula fica vazia. */
function descreverAusencia(registro, campo) {
	return registro ? registro[campo] ?? "Não informado" : undefined;
}

function linhaDaPagina(id) {
	return paginas.findIndex((pagina) => pagina.id === id) + 2;
}

/* Coluna de cada ferramenta na aba Matriz de detecção. */
const COLUNAS_MATRIZ = Object.fromEntries(FERRAMENTAS.map(({ id }, i) => [id, "DEFG"[i]]));

/** Aba com uma das tabelas comuns a todas as saídas, sem fórmulas. */
function criarAbaDaTabela(id, nome, larguras) {
	const { colunas, linhas } = gerarTabelas(resultados).find((tabela) => tabela.id === id);
	return criarAba(nome, colunas.map((titulo, i) => [titulo, larguras[i] ?? larguras.at(-1)]), linhas);
}

/* ---------- Abas ---------- */

function criarInstrucoes() {
	const linhas = [
		["Finalidade", "Análise das avaliações automatizadas de acessibilidade do TCC."],
		["Origem dos dados", "Lighthouse e axe-core: relatórios originais, processados com npm run results:process. axe DevTools: relatórios exportados da extensão e importados com npm run import:axe-devtools. WAVE: valores transcritos das capturas da extensão e conferidos com npm run import:wave."],
		["Preenchimento", "Nenhuma célula precisa ser preenchida. Todos os valores vêm dos relatórios ou de fórmulas."],
		["Dados ausentes", "Célula vazia ou o texto Pendente indicam relatório ausente. Um valor que não foi medido nunca é zero."],
		["Nova geração", "Cada execução de npm run spreadsheet:generate cria outro arquivo e move os anteriores, sem alterá-los, para reports/comparison/historico."],
		["Pontuação", "A mediana exige três execuções válidas. A diferença entre versões é medida em pontos, e não em percentual."],
		["Redução percentual", "((antes − depois) ÷ antes) × 100, sempre dentro da mesma ferramenta. Não se aplica quando o valor inicial é zero."],
		["Cobertura estrita", "Falhas com detecção completa ÷ 11 falhas do catálogo. É o indicador principal."],
		["Cobertura ampliada", "Falhas com detecção completa ou parcial ÷ 11 falhas do catálogo. É o indicador complementar."],
		["Estados da matriz", "Detecção completa, detecção parcial, alerta ou apontamento inconclusivo e não sinalizada. Alertas não contam nas coberturas. Não sinalizada não é um falso negativo confirmado."],
		["Regras e elementos", "Uma regra violada pode afetar vários elementos. As duas contagens são apresentadas em colunas separadas."],
		["axe DevTools", "Ocorrências, regras distintas e falhas experimentais são três contagens diferentes. As regras avançadas usam IA e aparecem separadas das convencionais."],
		["Reteste do axe DevTools", "É complementar. A coleta original é o resultado principal. No cenário complementar, o reteste substitui o relatório original da mesma página, e os dois nunca são somados."],
		["WAVE", "Errors e Contrast Errors são erros detectados. Alerts são apontamentos não conclusivos. Features, Structural Elements e ARIA não são violações e nunca são somados aos erros."],
		["AIM Score", "Escala de 1 a 10, própria do WAVE. Não equivale à pontuação do Lighthouse."],
		["Contraste calculado", "Cálculo de um script do projeto, para conferir as cores implementadas. Não é uma das quatro ferramentas e não entra nas coberturas."],
		["Datas", "Horário de Brasília. Os relatórios originais usam UTC."],
		["Limites", "Estão na aba Limitações."],
		["Dados processados em", formatarDataHora(resultados.geradoEm)]
	];
	const aba = criarAba("Instruções", [["Item", 26], ["Orientação", 110]], linhas);
	aba.autoFilter = undefined;
}

function criarCadastro() {
	criarAba(
		"Cadastro das páginas",
		[["Identificador", 28], ["Página / versão", 42], ["Grupo", 16], ["Versão", 16], ["Endereço", 70], ["Situação", 18]],
		[
			...paginas.map((pagina) => [
				pagina.id, pagina.nome, pagina.grupo, VERSOES[pagina.versao],
				pagina.url ?? pagina.caminho, "Avaliada"
			]),
			...resultados.disponibilidade.filter((item) => item.id.startsWith("govbr")).map((item) => [
				item.id, item.nome, "previsto no TCC", "", item.url,
				item.disponivel ? "Disponível" : `Indisponível (${item.erro})`
			])
		]
	);
}

function criarLighthouse() {
	const aba = criarAba(
		"Lighthouse",
		[
			["Página / versão", 42], ["Grupo", 16], ["Versão da ferramenta", 14], ["Navegador", 24], ["Data", 18],
			["Execução 1", 12], ["Execução 2", 12], ["Execução 3", 12], ["Mediana", 12],
			["Auditorias reprovadas", 14], ["Reprovadas WCAG 2.1 A/AA", 16], ["Elementos afetados", 14],
			["Auditorias aprovadas", 14], ["Não aplicáveis", 14], ["Não automatizadas pelo Lighthouse", 16], ["Evidência (execução da mediana)", 70]
		],
		paginas.map((pagina, i) => {
			const { execucoes, mediana, representativa, resumo } = pagina.lighthouse;
			const linha = i + 2;
			const pontuacoes = [1, 2, 3].map((numero) => {
				const execucao = execucoes.find((item) => item.execucao === numero);
				return execucao?.valida ? execucao.pontuacao : null;
			});
			return [
				pagina.nome, pagina.grupo, execucoes[0]?.versaoFerramenta, execucoes[0]?.navegador,
				formatarDataHora(execucoes[0]?.dataHora), ...pontuacoes,
				{
					formula: `IF(COUNT(F${linha}:H${linha})=3,MEDIAN(F${linha}:H${linha}),"${AUSENTE}")`,
					result: mediana ?? AUSENTE
				},
				valorOuVazio(resumo?.regrasVioladas), valorOuVazio(resumo?.regrasVioladasWcag),
				valorOuVazio(resumo?.elementosAfetados), valorOuVazio(representativa?.auditorias.aprovadas),
				valorOuVazio(representativa?.auditorias.naoAplicaveis), valorOuVazio(representativa?.auditorias.naoAutomatizadas),
				representativa?.evidencias.json
			];
		})
	);
	aba.getColumn(9).font = { bold: true };
}

function criarWave() {
	const campos = CATEGORIAS_WAVE.map((categoria) => categoria.id);
	const listarCapturas = (registro) => registro?.capturas.map((item) => item.arquivo).join("\n");
	const aba = criarAba(
		"WAVE",
		[
			["Página / versão", 42], ["Versão da ferramenta", 14], ["Navegador", 22], ["Data", 14], ["Errors", 12],
			["Contrast Errors", 12], ["Alerts", 12], ["Features", 12], ["Structural Elements", 14], ["ARIA", 12],
			["Falhas detectadas", 18], ["Critérios WCAG dos erros", 20], ["Detalhes", 50], ["Evidência", 70], ["Situação", 14],
			["AIM Score", 10], ["Falhas detectadas em parte", 16], ["Falhas só com alerta", 16], ["Critérios WCAG dos alertas", 24]
		],
		paginas.map((pagina, i) => [
			pagina.nome, descreverAusencia(pagina.wave, "versaoFerramenta"), descreverAusencia(pagina.wave, "navegador"), descreverData(pagina.wave),
			...campos.map((campo) => valorOuVazio(pagina.wave?.[campo])),
			pagina.wave?.falhasDetectadas, pagina.wave?.criterios,
			pagina.wave?.descricaoDetalhes, listarCapturas(pagina.wave),
			{
				formula: `IF(COUNT(E${i + 2}:J${i + 2})=6,"Coletado","${AUSENTE}")`,
				result: pagina.wave ? "Coletado" : AUSENTE
			},
			valorOuVazio(pagina.wave?.aimScore), pagina.wave?.falhasParciais, pagina.wave?.falhasInconclusivas,
			pagina.wave?.criteriosAlertas
		])
	);
	aba.getColumn(16).numFmt = "0.0";
}

/* Coluna de cada categoria na aba WAVE e na aba de conjuntos. */
const COLUNAS_WAVE = { errors: "E", contrastErrors: "F", alerts: "G", features: "H", structuralElements: "I", aria: "J" };
const COLUNAS_CONJUNTOS = {
	errors: "C", contrastErrors: "D", alerts: "E", features: "F", structuralElements: "G", aria: "H", aimMedio: "I"
};

/** Abas derivadas do WAVE. Totais, médias, diferenças e reduções são fórmulas. */
function criarAbasWave() {
	const { wave } = resultados;

	if (!wave) {
		return;
	}

	const tabelas = gerarTabelas(resultados);
	const obter = (id) => tabelas.find((tabela) => tabela.id === id);
	const ultimoDetalhe = wave.detalhes.length + 1;
	const aba = "'WAVE - detalhamento'!";
	const faixa = (coluna) => `${aba}$${coluna}$2:$${coluna}$${ultimoDetalhe}`;

	criarAba(
		"WAVE - detalhamento",
		[["Página / versão", 42], ["Categoria", 22], ["Tipo de item", 44], ["Quantidade", 12], ["Critérios associados", 30], ["Conjunto", 34]],
		obter("wave-detalhes").linhas.map((linha, i) => {
			const { pagina } = wave.detalhes[i];
			const conjunto = CONJUNTOS_WAVE.find(({ filtro }) => filtro(paginas.find((item) => item.id === pagina)));
			return [...linha, conjunto.nome];
		})
	);

	// Compara o total do resumo com a soma dos subtipos de cada categoria.
	criarAba(
		"WAVE - conferência",
		[["Página / versão", 42], ["Categoria", 22], ["Total no resumo", 14], ["Soma dos subtipos", 14], ["Diferença", 12], ["Conferência", 14]],
		paginas.flatMap((pagina) => CATEGORIAS_WAVE.map((categoria) => ({ pagina, categoria }))).map(({ pagina, categoria }, i) => {
			const n = i + 2;
			const total = pagina.wave[categoria.id];
			return [
				pagina.nome, categoria.nome,
				{ formula: `WAVE!${COLUNAS_WAVE[categoria.id]}${linhaDaPagina(pagina.id)}`, result: total },
				{ formula: `SUMIFS(${faixa("D")},${faixa("A")},A${n},${faixa("B")},B${n})`, result: total },
				{ formula: `C${n}-D${n}`, result: 0 },
				{ formula: `IF(E${n}=0,"Confere","Divergente")`, result: "Confere" }
			];
		})
	);

	const conjuntos = criarAba(
		"WAVE - conjuntos",
		[["Conjunto", 36], ["Páginas", 10], ...CATEGORIAS_WAVE.map((item) => [item.nome, 14]), ["AIM Score (média)", 14]],
		wave.conjuntos.map((item, i) => {
			const linhas = paginas.filter(CONJUNTOS_WAVE[i].filtro).map((pagina) => linhaDaPagina(pagina.id));
			const listar = (coluna) => linhas.map((linha) => `WAVE!${coluna}${linha}`).join(",");
			return [
				item.nome,
				{ formula: `COUNT(${listar("E")})`, result: item.paginas },
				...CATEGORIAS_WAVE.map(({ id }) => ({ formula: `SUM(${listar(COLUNAS_WAVE[id])})`, result: item[id] })),
				{ formula: `AVERAGE(${listar("P")})`, result: item.aimMedio }
			];
		})
	);
	conjuntos.getColumn(9).numFmt = "0.000";

	const comparacao = criarAba(
		"WAVE - antes e depois",
		[["Conjunto", 40], ["Medida", 28], ["Não acessível", 14], ["Acessível", 14], ["Diferença (depois − antes)", 18], ["Redução percentual", 18]],
		wave.comparacoes.map((item, i) => {
			const n = i + 2;
			const somar = (id) => {
				const linha = wave.conjuntos.findIndex((conjunto) => conjunto.id === id) + 2;
				return item.campos.map((campo) => `'WAVE - conjuntos'!${COLUNAS_CONJUNTOS[campo]}${linha}`).join("+");
			};
			return [
				item.conjunto, item.medida,
				{ formula: somar(item.idAntes), result: item.antes },
				{ formula: somar(item.idDepois), result: item.depois },
				{ formula: `D${n}-C${n}`, result: item.variacao },
				item.aplicaReducao
					? { formula: `IF(C${n}=0,"Não aplicável",(C${n}-D${n})/C${n})`, result: item.reducao === null ? "Não aplicável" : item.reducao / 100 }
					: "Não se aplica"
			];
		})
	);
	comparacao.getColumn(6).numFmt = "0.0%";
	wave.comparacoes.forEach((item, i) => {
		if (item.campos[0] === "aimMedio") {
			["C", "D", "E"].forEach((coluna) => {
				comparacao.getCell(`${coluna}${i + 2}`).numFmt = "0.000";
			});
		}
	});

	criarAba(
		"WAVE - alertas",
		[
			["Alerta", 32], ["Protótipo não acessível", 14], ["Protótipo acessível", 14], ["W3C não acessível", 14], ["W3C acessível", 14],
			["Total", 10], ["Critérios associados", 22], ["Falha relacionada", 12], ["Natureza", 30]
		],
		obter("wave-alertas").linhas.map((linha, i) => {
			const n = i + 2;
			return [
				linha[0],
				...CONJUNTOS_WAVE.slice(0, 4).map((conjunto, j) => ({
					formula: `SUMIFS(${faixa("D")},${faixa("B")},"Alerts",${faixa("C")},A${n},${faixa("F")},"${conjunto.nome}")`,
					result: linha[j + 1]
				})),
				{ formula: `SUM(B${n}:E${n})`, result: linha[5] },
				...linha.slice(6)
			];
		})
	);

	criarAba(
		"WAVE - matriz",
		[
			["Falha", 8], ["Nome", 44], ["Situação no WAVE", 30], ["Elementos apontados como erro", 16],
			["Elementos catalogados", 14], ["Percentual", 12], ["Alertas relacionados", 34], ["Quantidade de alertas", 12],
			["Estado na matriz", 24], ["Justificativa", 70]
		],
		wave.falhas.map((item, i) => [
			item.falha, item.nome, item.situacao, item.apontados, item.total,
			{ formula: `D${i + 2}/E${i + 2}`, result: item.percentual / 100 },
			item.alertas.join("; ") || "Nenhum", item.quantidadeAlertas,
			{ formula: `'Matriz de detecção'!${COLUNAS_MATRIZ.wave}${i + 2}`, result: item.estado },
			item.justificativa
		])
	).getColumn(6).numFmt = "0.0%";
}

/** Comparação geral. As linhas têm unidades diferentes e não são somadas. */
function criarComparacaoFerramentas() {
	const listar = (versao, criar) => paginas.filter((pagina) => pagina.versao === versao).map(criar).join(",");
	const formulas = {
		lighthouse: (versao) => `SUM(${listar(versao, (pagina) => `Lighthouse!K${linhaDaPagina(pagina.id)}`)})`,
		axe: (versao) => `SUM(${listar(versao, (pagina) => `SUMIFS('Axe-core'!I:I,'Axe-core'!A:A,"${pagina.nome}",'Axe-core'!D:D,"Violação")`)})`,
		"axe-devtools": (versao) => `SUM(${listar(versao, (pagina) => `'Axe DevTools'!E${linhaDaPagina(pagina.id)}`)})`,
		wave: (versao) => `SUM(${listar(versao, (pagina) => `WAVE!E${linhaDaPagina(pagina.id)}:F${linhaDaPagina(pagina.id)}`)})`
	};
	const { colunas, linhas } = gerarTabelas(resultados).find((tabela) => tabela.id === "comparacao-ferramentas");
	const aba = criarAba(
		"Comparação das ferramentas",
		colunas.map((titulo, i) => [titulo, [18, 38][i] ?? 20]),
		resultados.comparacaoFerramentas.map((item, i) => {
			const n = i + 2;
			const indicador = FERRAMENTAS.findIndex(({ id }) => id === item.ferramenta) + 2;
			const valor = (versao, numero) => (numero === null ? AUSENTE : { formula: formulas[item.ferramenta](versao), result: numero });
			const cobertura = (coluna, percentual) => ({
				formula: `'Indicadores consolidados'!${coluna}${indicador}`,
				result: percentual === null ? AUSENTE : percentual / 100
			});
			return [
				item.nome, item.unidade, valor("nao-acessivel", item.antes), valor("acessivel", item.depois),
				{
					formula: `IF(OR(NOT(ISNUMBER(C${n})),NOT(ISNUMBER(D${n}))),"${AUSENTE}",IF(C${n}=0,"Não aplicável",(C${n}-D${n})/C${n}))`,
					result: item.reducao === null ? AUSENTE : item.reducao / 100
				},
				cobertura("H", item.cobertura.percentual), cobertura("I", item.cobertura.percentualComParciais),
				...linhas[i].slice(7)
			];
		})
	);
	[5, 6, 7].forEach((coluna) => {
		aba.getColumn(coluna).numFmt = "0.0%";
	});
}

function criarAxeCore() {
	const linhas = resultados.ocorrencias.filter((item) => item.ferramenta === "axe-core").map((item) => [
		item.paginaNome, item.regra, item.descricao, item.tipo === "violacao" ? "Violação" : "Inconclusivo",
		item.impacto, item.criterios.join("; "), item.principio, item.nivel, item.elementos,
		item.seletores.join("\n").slice(0, 2000), item.ajuda,
		paginas.find((pagina) => pagina.id === item.pagina).axe.versaoFerramenta,
		formatarDataHora(item.dataHora), item.evidencia
	]);

	criarAba(
		"Axe-core",
		[
			["Página / versão", 42], ["Regra", 22], ["Descrição", 44], ["Tipo", 18], ["Impacto", 14], ["Critério WCAG", 16],
			["Princípio", 16], ["Nível", 8], ["Elementos", 12], ["Seletores", 60], ["Documentação da regra", 40],
			["Versão do axe-core", 14], ["Data", 18], ["Evidência", 60]
		],
		linhas
	);
}

function criarAxeDevtools() {
	const campos = ["totalIssues", "critical", "serious", "moderate", "minor", "needsReview"];
	criarAba(
		"Axe DevTools",
		[
			["Página / versão", 42], ["Versão da extensão", 14], ["Navegador", 22], ["Data", 14], ["Total Issues", 12],
			["Critical", 12], ["Serious", 12], ["Moderate", 12], ["Minor", 12], ["Needs Review", 12],
			["Falhas detectadas", 18], ["Critérios WCAG", 20], ["Detalhes", 50], ["Evidência", 40], ["Situação", 14],
			["Regras violadas", 12], ["Issues convencionais", 14], ["Issues avançadas (IA)", 14],
			["Falhas detectadas em parte", 16], ["axe-core da extensão", 14], ["Área analisada (px)", 16], ["Captura visual", 14]
		],
		paginas.map((pagina, i) => {
			const registro = pagina["axe-devtools"];
			return [
				pagina.nome, registro?.versaoFerramenta, registro?.navegador, descreverData(registro),
				...campos.map((campo) => valorOuVazio(registro?.[campo])),
				registro?.falhasDetectadas, registro?.criterios, registro?.detalhes, registro?.evidencia,
				{
					formula: `IF(COUNT(E${i + 2}:J${i + 2})=6,"Coletado","${AUSENTE}")`,
					result: registro ? "Coletado" : AUSENTE
				},
				valorOuVazio(registro?.resumo.regrasVioladas),
				valorOuVazio(registro?.tiposDeRegra.convencionais.ocorrencias),
				valorOuVazio(registro?.tiposDeRegra.avancadas.ocorrencias),
				registro?.falhasParciais, registro?.versaoMotor,
				registro && descreverDimensoes(registro), registro && descreverCaptura(registro)
			];
		})
	);
}

/** Totais por conjunto de páginas, com fórmulas sobre a aba Axe DevTools, e lista de regras. */
function criarResumoAxeDevtools() {
	if (!resultados.axeDevtools) {
		return;
	}

	const tabelas = gerarTabelas(resultados);
	const obter = (id) => tabelas.find((tabela) => tabela.id === id);
	const resumo = obter("axe-devtools-resumo");
	const regras = obter("axe-devtools-regras");
	const filtros = [
		["prototipo", "nao-acessivel"], ["prototipo", "acessivel"], ["w3c-bad", "nao-acessivel"], ["w3c-bad", "acessivel"]
	];
	// Coluna da tabela de resumo → coluna da aba Axe DevTools.
	const somas = { 2: "E", 3: "F", 4: "G", 5: "H", 6: "I", 7: "J", 10: "Q", 12: "R" };

	criarAba(
		"Axe DevTools - resumo",
		resumo.colunas.map((titulo, i) => [titulo, i === 0 ? 36 : 14]),
		resumo.linhas.map((linha, i) => {
			const doConjunto = paginas.filter((pagina) => !filtros[i]
				|| (pagina.origem === filtros[i][0] && pagina.versao === filtros[i][1]));
			return linha.map((valor, j) => (somas[j]
				? {
					formula: `SUM(${doConjunto.map((pagina) => `'Axe DevTools'!${somas[j]}${linhaDaPagina(pagina.id)}`).join(",")})`,
					result: valor
				}
				: valor));
		})
	);
	criarAba(
		"Axe DevTools - regras",
		regras.colunas.map((titulo, i) => [titulo, i === 0 ? 28 : 18]),
		regras.linhas
	);
}

/** Reteste complementar: o cenário é calculado por substituição, e nunca por soma. */
function criarReteste() {
	const cenario = resultados.axeDevtoolsComplementar;

	if (!cenario) {
		return;
	}

	const tabelas = gerarTabelas(resultados);
	const criar = (id, nome, converter = (linhas) => linhas) => {
		const { colunas, linhas } = tabelas.find((tabela) => tabela.id === id);
		criarAba(nome, colunas.map((titulo, i) => [titulo, i === 0 ? 50 : 34]), converter(linhas));
	};
	// Colunas da aba de resumo, na ordem das medidas que podem ser recalculadas.
	const origem = { "Ocorrências": "C", "Críticas": "D", "Sérias": "E", "Ocorrências convencionais": "K", "Ocorrências avançadas (IA)": "M" };
	const linhaTotal = resultados.axeDevtools.grupos.length + 1;
	const nomes = MEDIDAS_AXE_DEVTOOLS.map(([nome]) => nome);

	criar("axe-devtools-reteste", "Axe DevTools - reteste");
	criar("axe-devtools-cenarios", "Axe DevTools - cenários", (linhas) => linhas.map(([nome, original, complementar], i) => {
		if (!origem[nome]) {
			return [nome, original, complementar];
		}
		const filtro = (coluna) => `SUMIFS('Axe DevTools - reteste'!${coluna}:${coluna},'Axe DevTools - reteste'!A:A,"${nomes[i]}")`;
		return [
			nome,
			{ formula: `'Axe DevTools - resumo'!${origem[nome]}${linhaTotal}`, result: original },
			{ formula: `B${i + 2}-${filtro("C")}+${filtro("D")}`, result: complementar }
		];
	}));
	criar("axe-devtools-apontamentos", "Axe DevTools - títulos");
}

function criarContraste() {
	const nomes = new Map(paginas.map((pagina) => [pagina.id, pagina.nome]));
	const linhas = resultados.contraste.flatMap((pagina) => pagina.textos.map((item) => [
		nomes.get(pagina.pagina), item.seletor, item.exemplo, item.cor, item.fundo, item.tamanhoPx, item.peso,
		item.textoGrande ? "Sim" : "Não", item.razao, item.limite, null, item.criterio, item.falhaF3 ? "F3" : ""
	]));

	linhas.forEach((linha, i) => {
		const numero = i + 2;
		linha[10] = {
			formula: `IF(ISNUMBER(I${numero}),IF(I${numero}>=J${numero},"Aprovado","Reprovado"),"Não calculável")`,
			result: resultados.contraste.flatMap((pagina) => pagina.textos)[i].resultado
		};
	});

	const aba = criarAba(
		"Contraste calculado",
		[
			["Página / versão", 42], ["Elemento", 40], ["Exemplo de texto", 44], ["Cor do texto", 12], ["Cor do fundo", 12],
			["Tamanho (px)", 12], ["Peso", 8], ["Texto grande", 10], ["Razão calculada", 12], ["Limite", 9],
			["Resultado", 16], ["Critério WCAG", 12], ["Falha", 8]
		],
		linhas
	);
	aba.getColumn(9).numFmt = "0.00";
}

function criarCatalogo() {
	criarAba(
		"Catálogo de falhas",
		[
			["Falha", 8], ["Nome", 34], ["Descrição", 46], ["Páginas", 22], ["Seletores", 34], ["Critério principal", 12],
			["Critérios secundários", 14], ["Princípio", 16], ["Nível", 8], ["Justificativa normativa", 60],
			["Impacto potencial", 44], ["Detecção automática esperada", 40], ["Conferência da implementação por testes do projeto", 50], ["Código não acessível", 50], ["Código corrigido", 50]
		],
		catalogo.falhas.map((falha) => {
			const criterio = criterios.get(falha.criterioPrincipal);
			return [
				falha.id, falha.nome, falha.descricao,
				[...new Set(falha.elementos.map((item) => item.pagina))].join(", "),
				[...new Set(falha.elementos.map((item) => item.seletor))].join("\n"),
				falha.criterioPrincipal, falha.criteriosSecundarios.join("; "), criterio.principio, criterio.nivel,
				falha.justificativaNormativa, falha.impactoPotencial,
				falha.deteccaoAutomatica, falha.conferenciaAutomatizada, falha.codigoAntes, falha.codigoDepois
			];
		})
	);
}

function criarMatriz() {
	criarAba(
		"Matriz de detecção",
		[["Falha", 8], ["Nome", 44], ["Critério", 10], ...FERRAMENTAS.map(({ nome }) => [nome, 24])],
		resultados.matriz.map((linha) => [
			linha.falha, linha.nome, linha.criterioPrincipal,
			...FERRAMENTAS.map(({ id }) => linha.ferramentas[id].estado)
		])
	);
}

/** Coberturas estrita e ampliada, calculadas sobre a aba Matriz de detecção. */
function criarIndicadores() {
	const ultima = resultados.matriz.length + 1;
	const aba = criarAba(
		"Indicadores consolidados",
		[
			["Ferramenta", 30], ["Detecções completas", 14], ["Detecções parciais", 14], ["Só alerta ou inconclusivas", 16],
			["Não sinalizadas", 14], ["Pendentes", 14], ["Total de falhas", 14], ["Cobertura estrita (principal)", 18],
			["Cobertura ampliada (complementar)", 18]
		],
		resultados.coberturas.map((item, i) => {
			const n = i + 2;
			const coluna = COLUNAS_MATRIZ[item.ferramenta];
			const contar = (estado, resultado) => ({
				formula: `COUNTIF('Matriz de detecção'!${coluna}2:${coluna}${ultima},"${estado}")`,
				result: resultado
			});
			const cobertura = (parte, percentual) => ({
				formula: `IF(OR(F${n}>0,G${n}=0),"${AUSENTE}",${parte}/G${n})`,
				result: percentual === null ? AUSENTE : percentual / 100
			});
			return [
				item.nome,
				contar(ESTADOS.detectada, item.detectadas),
				contar(ESTADOS.parcial, item.parciais),
				contar(ESTADOS.inconclusiva, item.inconclusivas),
				contar(ESTADOS.naoSinalizada, item.naoSinalizadas),
				contar(ESTADOS.pendente, item.pendentes),
				{ formula: `COUNTA('Matriz de detecção'!A2:A${ultima})`, result: item.denominador },
				cobertura(`B${n}`, item.percentual),
				cobertura(`(B${n}+C${n})`, item.percentualComParciais)
			];
		})
	);
	aba.getColumn(8).numFmt = "0.0%";
	aba.getColumn(9).numFmt = "0.0%";
}

/* Colunas de origem de cada métrica da comparação final. */
const ORIGENS = {
	"Lighthouse|Auditorias reprovadas": ["Lighthouse", "J"],
	"Lighthouse|Auditorias reprovadas (WCAG 2.1 A/AA)": ["Lighthouse", "K"],
	"Lighthouse|Elementos afetados": ["Lighthouse", "L"],
	"WAVE|Errors": ["WAVE", "E"],
	"WAVE|Contrast Errors": ["WAVE", "F"],
	"WAVE|Alerts": ["WAVE", "G"],
	"axe DevTools|Total Issues": ["Axe DevTools", "E"],
	"axe DevTools|Regras violadas": ["Axe DevTools", "P"],
	"axe DevTools|Issues de regras convencionais": ["Axe DevTools", "Q"],
	"axe DevTools|Issues de regras avançadas (IA)": ["Axe DevTools", "R"]
};

function criarValorAxe(metrica, pagina, valor) {
	if (valor === null) {
		return AUSENTE;
	}

	const tipo = metrica.nome.startsWith("Regras inconclusivas") ? "Inconclusivo" : "Violação";
	const filtro = `'Axe-core'!A:A,"${pagina.nome}",'Axe-core'!D:D,"${tipo}"`;
	const formula = metrica.nome === "Elementos afetados"
		? `SUMIFS('Axe-core'!I:I,${filtro})`
		: `COUNTIFS(${filtro})`;

	return { formula, result: valor };
}

function criarValor(metrica, idPagina, valor) {
	if (metrica.ferramenta === "axe-core") {
		return criarValorAxe(metrica, paginas.find((pagina) => pagina.id === idPagina), valor);
	}

	const [aba, coluna] = ORIGENS[`${metrica.ferramenta}|${metrica.nome}`];
	const celula = `'${aba}'!${coluna}${linhaDaPagina(idPagina)}`;
	return { formula: `IF(${celula}="","${AUSENTE}",${celula})`, result: valor ?? AUSENTE };
}

function criarComparacao() {
	const linhas = resultados.comparacoes.flatMap((par) => [
		{ par, metrica: null },
		...par.metricas.map((metrica) => ({ par, metrica }))
	]).map(({ par, metrica }, i) => {
		const n = i + 2;
		const ausente = `OR(NOT(ISNUMBER(E${n})),NOT(ISNUMBER(F${n})))`;

		if (!metrica) {
			const mediana = (id, valor) => ({ formula: `Lighthouse!I${linhaDaPagina(id)}`, result: valor ?? AUSENTE });
			return [
				par.nome, par.grupo, "Lighthouse", "Pontuação (mediana)",
				mediana(par.antes, par.pontuacao.antes), mediana(par.depois, par.pontuacao.depois),
				{ formula: `IF(${ausente},"${AUSENTE}",F${n}-E${n})`, result: par.pontuacao.variacao ?? AUSENTE },
				"Não se usa percentual"
			];
		}

		const semDados = metrica.antes === null || metrica.depois === null;
		const reducao = metrica.reducao === null ? "Não aplicável" : metrica.reducao / 100;
		return [
			par.nome, par.grupo, metrica.ferramenta, metrica.nome,
			criarValor(metrica, par.antes, metrica.antes), criarValor(metrica, par.depois, metrica.depois),
			{ formula: `IF(${ausente},"${AUSENTE}",F${n}-E${n})`, result: semDados ? AUSENTE : metrica.depois - metrica.antes },
			{
				formula: `IF(${ausente},"${AUSENTE}",IF(E${n}=0,"Não aplicável",(E${n}-F${n})/E${n}))`,
				result: semDados ? AUSENTE : reducao
			}
		];
	});

	const aba = criarAba(
		"Comparação antes e depois",
		[
			["Par de páginas", 28], ["Grupo", 16], ["Ferramenta", 16], ["Métrica", 40], ["Não acessível", 16],
			["Acessível", 16], ["Diferença (depois − antes)", 18], ["Redução percentual", 18]
		],
		linhas
	);
	aba.getColumn(8).numFmt = "0.0%";
}

function criarEvidencias() {
	const linhas = paginas.flatMap((pagina) => [
		...pagina.lighthouse.execucoes.flatMap((item) => [
			["Lighthouse", `Execução ${item.execucao}`, pagina.nome, formatarDataHora(item.dataHora), item.evidencias?.json ?? item.motivo],
			["Lighthouse", `Execução ${item.execucao} (HTML)`, pagina.nome, formatarDataHora(item.dataHora), item.evidencias?.html]
		]),
		...(pagina.axe ? Object.entries(pagina.axe.evidencias).map(
			([tipo, arquivo]) => ["axe-core", tipo, pagina.nome, formatarDataHora(pagina.axe.dataHora), arquivo]
		) : []),
		...(pagina.wave?.capturas ?? []).map(
			(item) => ["WAVE", `Captura: ${item.conteudo}`, pagina.nome, descreverData(pagina.wave), item.arquivo]
		),
		[
			"axe DevTools", "Relatório JSON, cópia sem dados pessoais",
			pagina.nome, descreverData(pagina["axe-devtools"]), pagina["axe-devtools"]?.evidencia ?? AUSENTE
		]
	]);

	for (const { paginaNome, reteste } of resultados.axeDevtoolsComplementar?.retestes ?? []) {
		linhas.push([
			"axe DevTools", "Reteste complementar, cópia sem dados pessoais", paginaNome, descreverData(reteste), reteste.evidencia
		]);
	}

	criarAba(
		"Registro de evidências",
		[["Ferramenta", 18], ["Tipo", 24], ["Página / versão", 42], ["Data", 18], ["Caminho no projeto", 90]],
		linhas
	);
}

function criarReferenciaBad() {
	const descrever = (valor) => (valor === null ? AUSENTE : valor ? "Apontou" : "Não apontou");

	criarAba(
		"Referência W3C BAD",
		[
			["Página", 36], ["Critério", 10], ["Nome", 42], ["Nível", 8], ["Relatório oficial (WCAG 2.0)", 24],
			["Lighthouse", 14], ["WAVE", 14], ["axe-core", 14], ["axe DevTools", 14], ["Observações do relatório oficial", 90]
		],
		resultados.relatoriosBad.flatMap((relatorio) => relatorio.linhas.map((item) => [
			relatorio.paginaNome, item.id, item.nome, item.nivel,
			{ Pass: "Aprovado", Fail: "Reprovado" }[item.resultadoOficial] ?? "Sem referência",
			...["lighthouse", "wave", "axe", "axe-devtools"].map((id) => descrever(item.ferramentas[id])),
			item.observacoes.join("\n")
		]))
	);
}

criarInstrucoes();
criarCadastro();
criarAbaDaTabela("registro-coleta", "Resultados por execução", [42, 14, 14, 18, 10, 12, 14, 14, 12, 18, 20, 20, 70]);
criarLighthouse();
criarWave();
criarAbasWave();
criarAxeCore();
criarAxeDevtools();
criarResumoAxeDevtools();
criarReteste();
criarCatalogo();
criarMatriz();
criarIndicadores();
criarComparacao();
criarComparacaoFerramentas();
criarAbaDaTabela("sinalizacao-conjunta", "Resultado conjunto", [52, 14, 40]);
criarAbaDaTabela("criterios-ferramentas", "Critérios WCAG", [12, 14, 14, 14, 14, 30]);
criarReferenciaBad();
criarContraste();
criarEvidencias();
criarAbaDaTabela("limitacoes", "Limitações", [26, 110]);

const PASTA = caminho("reports/comparison");
const HISTORICO = caminho("reports/comparison/historico");
const arquivo = caminho("reports/comparison", `planilha-tcc-${criarIdSessao()}.xlsx`);

await mkdir(HISTORICO, { recursive: true });
const anteriores = (await readdir(PASTA)).filter((nome) => /^planilha-tcc-.*\.xlsx$/.test(nome));
await planilha.xlsx.writeFile(arquivo);

for (const nome of anteriores) {
	await rename(caminho("reports/comparison", nome), caminho("reports/comparison/historico", nome));
}

console.log(relativo(arquivo));
