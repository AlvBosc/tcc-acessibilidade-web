/*
 * Calcula os resultados do estudo a partir dos diagnósticos das quatro ferramentas.
 * É uma função pura, usada pelos scripts e pelo dashboard, para que ambos
 * apresentem os mesmos números.
 */

import {
	ESTADOS,
	calcularCobertura,
	calcularConcordancia,
	calcularMediana,
	calcularPercentual,
	calcularReducao,
	calcularVariacao,
	classificarDeteccao,
	contarPor
} from "./indicadores.js";
import { separarLista } from "./formato.js";
import { DENTRO_DO_ESCOPO, resumirOcorrencias, separarPorTipoDeRegra } from "./normalizacao.js";
import { resumirWave } from "./wave.js";

export const EXECUCOES_LIGHTHOUSE = 3;

/* Ordem das colunas da matriz. */
export const FERRAMENTAS = [
	{ id: "lighthouse", nome: "Lighthouse" },
	{ id: "wave", nome: "WAVE" },
	{ id: "axe", nome: "axe-core" },
	{ id: "axe-devtools", nome: "axe DevTools" }
];

/* ---------- Avaliações por página ---------- */

function resumirLighthouse(avaliacoes) {
	const execucoes = [...avaliacoes].sort((a, b) => a.execucao - b.execucao);
	const validas = execucoes.filter((item) => item.valida);
	const mediana = calcularMediana(validas.map((item) => item.pontuacao), EXECUCOES_LIGHTHOUSE);

	// Os detalhes vêm da primeira execução cuja pontuação é igual à mediana.
	const representativa = validas.find((item) => item.pontuacao === mediana) ?? null;

	return {
		execucoes,
		validas: validas.length,
		mediana,
		representativa,
		resumo: representativa ? resumirOcorrencias(representativa.ocorrencias) : null
	};
}

function acrescentarResumos(avaliacao) {
	return {
		...avaliacao,
		resumo: resumirOcorrencias(avaliacao.ocorrencias),
		tiposDeRegra: separarPorTipoDeRegra(avaliacao.ocorrencias)
	};
}

function montarPagina(pagina, coleta) {
	const daFerramenta = (ferramenta) => coleta.avaliacoes.filter(
		(item) => item.pagina === pagina.id && item.ferramenta === ferramenta
	);
	const obterValida = (ferramenta) => daFerramenta(ferramenta).find((item) => item.valida) ?? null;
	const [axe, axeDevtools] = ["axe", "axe-devtools"].map(obterValida);

	return {
		...pagina,
		lighthouse: resumirLighthouse(daFerramenta("lighthouse")),
		axe: axe && { ...axe, resumo: resumirOcorrencias(axe.ocorrencias) },
		wave: obterValida("wave"),
		"axe-devtools": axeDevtools && acrescentarResumos(axeDevtools)
	};
}

/* ---------- Comparação antes e depois ---------- */

/* Métricas de mesma natureza, sempre dentro da mesma ferramenta. */
const METRICAS = [
	["Lighthouse", "Auditorias reprovadas", (p) => p.lighthouse.resumo?.regrasVioladas],
	["Lighthouse", "Auditorias reprovadas (WCAG 2.1 A/AA)", (p) => p.lighthouse.resumo?.regrasVioladasWcag],
	["Lighthouse", "Elementos afetados", (p) => p.lighthouse.resumo?.elementosAfetados],
	["axe-core", "Regras violadas", (p) => p.axe?.resumo.regrasVioladas],
	["axe-core", "Elementos afetados", (p) => p.axe?.resumo.elementosAfetados],
	["axe-core", "Regras inconclusivas (incomplete)", (p) => p.axe?.resumo.regrasRevisao],
	["WAVE", "Errors", (p) => p.wave?.errors],
	["WAVE", "Contrast Errors", (p) => p.wave?.contrastErrors],
	["WAVE", "Alerts", (p) => p.wave?.alerts],
	["axe DevTools", "Total Issues", (p) => p["axe-devtools"]?.totalIssues],
	["axe DevTools", "Regras violadas", (p) => p["axe-devtools"]?.resumo.regrasVioladas],
	["axe DevTools", "Issues de regras convencionais", (p) => p["axe-devtools"]?.tiposDeRegra.convencionais.ocorrencias],
	["axe DevTools", "Issues de regras avançadas (IA)", (p) => p["axe-devtools"]?.tiposDeRegra.avancadas.ocorrencias]
];

function formarPares(paginas) {
	const chave = (pagina) => `${pagina.origem}|${pagina.pagina ?? "home"}`;

	return paginas
		.filter((pagina) => pagina.versao === "nao-acessivel")
		.map((antes) => ({
			antes,
			depois: paginas.find((item) => item.versao === "acessivel" && chave(item) === chave(antes))
		}));
}

function compararPar({ antes, depois }) {
	return {
		antes: antes.id,
		depois: depois.id,
		grupo: antes.grupo,
		nome: antes.origem === "w3c-bad" ? "Demonstração W3C" : antes.nome.replace(" não acessível", ""),
		pontuacao: {
			antes: antes.lighthouse.mediana,
			depois: depois.lighthouse.mediana,
			variacao: calcularVariacao(antes.lighthouse.mediana, depois.lighthouse.mediana)
		},
		metricas: METRICAS.map(([ferramenta, nome, ler]) => {
			const valorAntes = ler(antes) ?? null;
			const valorDepois = ler(depois) ?? null;
			return {
				ferramenta,
				nome,
				antes: valorAntes,
				depois: valorDepois,
				reducao: calcularReducao(valorAntes, valorDepois)
			};
		})
	};
}

/* ---------- Matriz de detecção ---------- */

function obterPaginasDaFalha(falha, paginas) {
	const nomes = new Set(falha.elementos.map((item) => item.pagina));
	return paginas.filter(
		(pagina) => pagina.origem === "prototipo" && pagina.versao === "nao-acessivel" && nomes.has(pagina.pagina)
	);
}

/** Soma os elementos apontados em todas as páginas da falha. */
function avaliarPorElementos(falha, avaliacoes) {
	if (avaliacoes.some((item) => !item)) {
		return { estado: ESTADOS.pendente };
	}

	const deteccoes = avaliacoes.map((item) => item.deteccoes[falha.id]);
	const somar = (campo) => deteccoes.reduce((total, item) => total + item[campo], 0);
	const apontados = somar("apontados");
	const total = somar("total");

	return {
		estado: classificarDeteccao(apontados, total, somar("inconclusivos")),
		apontados,
		total,
		regras: [...new Set(deteccoes.flatMap((item) => item.regras))],
		evidencias: avaliacoes.map((item) => item.evidencias.json)
	};
}

/** WAVE: soma os erros por tipo. Os alertas são contados à parte. */
function avaliarWave(falha, avaliacoes) {
	const resultado = avaliarPorElementos(falha, avaliacoes);

	return resultado.estado === ESTADOS.pendente ? resultado : {
		...resultado,
		alertas: avaliacoes.reduce((total, item) => total + item.deteccoes[falha.id].inconclusivos, 0),
		evidencias: avaliacoes.flatMap((item) => item.capturas.map((captura) => captura.arquivo))
	};
}

function montarLinhaMatriz(falha, paginas, controle) {
	const paginasDaFalha = obterPaginasDaFalha(falha, paginas);

	return {
		falha: falha.id,
		nome: falha.nome,
		criterioPrincipal: falha.criterioPrincipal,
		ferramentas: {
			lighthouse: avaliarPorElementos(falha, paginasDaFalha.map((p) => p.lighthouse.representativa)),
			wave: avaliarWave(falha, paginasDaFalha.map((p) => p.wave)),
			axe: avaliarPorElementos(falha, paginasDaFalha.map((p) => p.axe)),
			"axe-devtools": avaliarPorElementos(falha, paginasDaFalha.map((p) => p["axe-devtools"]))
		},
		// Testes do próprio projeto sobre o código das duas versões. Conferem a implementação
		// prevista no catálogo, não são uma ferramenta do estudo e não entram na cobertura.
		implementacaoConferida: controle ? controle.falhas[falha.id] === "confirmada" : null
	};
}

function calcularCoberturas(matriz) {
	return FERRAMENTAS.map(({ id, nome }) => ({
		ferramenta: id,
		nome,
		...calcularCobertura(matriz.map((linha) => linha.ferramentas[id].estado))
	}));
}

/* ---------- Comparação entre ferramentas ---------- */

/** Separa as falhas pelo melhor resultado obtido nas quatro ferramentas. Cada falha entra em um só grupo. */
function compararSinalizacao(matriz) {
	const listarEstados = (linha) => FERRAMENTAS.map(({ id }) => linha.ferramentas[id].estado);
	const ordem = [ESTADOS.detectada, ESTADOS.parcial, ESTADOS.inconclusiva];
	const listarMelhor = (estado) => matriz
		.filter((linha) => ordem.find((item) => listarEstados(linha).includes(item)) === estado)
		.map((linha) => linha.falha);

	return {
		completas: listarMelhor(ESTADOS.detectada),
		soParciais: listarMelhor(ESTADOS.parcial),
		soInconclusivas: listarMelhor(ESTADOS.inconclusiva),
		naoSinalizadas: matriz
			.filter((linha) => listarEstados(linha).every((estado) => estado === ESTADOS.naoSinalizada))
			.map((linha) => linha.falha),
		divergencias: matriz
			.filter((linha) => new Set(listarEstados(linha).filter((estado) => estado !== ESTADOS.pendente)).size > 1)
			.map((linha) => linha.falha),
		concordanciaLighthouseAxe: calcularConcordancia(
			matriz.map((linha) => linha.ferramentas.lighthouse.estado),
			matriz.map((linha) => linha.ferramentas.axe.estado)
		)
	};
}

/* Cada ferramenta conta uma unidade própria, por isso as linhas não são somadas. */
const UNIDADES = [
	["lighthouse", "Auditorias reprovadas (WCAG 2.1 A/AA)", (p) => p.lighthouse.resumo?.regrasVioladasWcag],
	["axe", "Elementos afetados", (p) => p.axe?.resumo.elementosAfetados],
	["axe-devtools", "Ocorrências (Total Issues)", (p) => p["axe-devtools"]?.totalIssues],
	["wave", "Errors + Contrast Errors", (p) => p.wave && p.wave.errors + p.wave.contrastErrors]
];

/** Comparação geral: o que cada ferramenta contou e quais falhas sinalizou. */
function compararFerramentas(paginas, matriz) {
	const coberturas = calcularCoberturas(matriz);

	return UNIDADES.map(([id, unidade, ler]) => {
		const somar = (versao) => {
			const valores = paginas.filter((pagina) => pagina.versao === versao).map(ler);
			return valores.every(Number.isFinite) ? valores.reduce((total, valor) => total + valor, 0) : null;
		};
		const listar = (filtro) => matriz.filter((linha) => filtro(linha.ferramentas[id])).map((linha) => linha.falha);
		const [antes, depois] = [somar("nao-acessivel"), somar("acessivel")];

		return {
			ferramenta: id,
			nome: FERRAMENTAS.find((item) => item.id === id).nome,
			unidade,
			antes,
			depois,
			reducao: calcularReducao(antes, depois),
			cobertura: coberturas.find((item) => item.ferramenta === id),
			detectadas: listar((item) => item.estado === ESTADOS.detectada),
			parciais: listar((item) => item.estado === ESTADOS.parcial),
			// Alertas não contam como detecção.
			soAlerta: listar((item) => item.estado === ESTADOS.inconclusiva)
		};
	});
}

/* ---------- Relatórios oficiais da BAD ---------- */

function listarCriteriosApontados(avaliacao) {
	if (!avaliacao) {
		return null;
	}
	return new Set(avaliacao.ocorrencias
		.filter((item) => item.tipo === "violacao")
		.flatMap((item) => item.criterios));
}

function compararComRelatorioOficial(relatorio, paginas, criterios) {
	const pagina = paginas.find((item) => item.id === relatorio.pagina);
	const apontados = {
		lighthouse: listarCriteriosApontados(pagina.lighthouse.representativa),
		wave: pagina.wave && new Set(separarLista(pagina.wave.criterios)),
		axe: listarCriteriosApontados(pagina.axe),
		"axe-devtools": pagina["axe-devtools"] && new Set(separarLista(pagina["axe-devtools"].criterios))
	};

	const linhas = criterios.criterios.map((criterio) => {
		const oficial = relatorio.criterios.find((item) => item.id === criterio.id);
		return {
			...criterio,
			resultadoOficial: oficial?.resultado ?? null,
			observacoes: oficial?.observacoes ?? [],
			ferramentas: Object.fromEntries(Object.entries(apontados).map(
				([id, conjunto]) => [id, conjunto ? conjunto.has(criterio.id) : null]
			))
		};
	});
	const reprovados = linhas.filter((item) => item.resultadoOficial === "Fail");

	return {
		pagina: relatorio.pagina,
		paginaNome: pagina.nome,
		url: relatorio.url,
		acessadoEm: relatorio.acessadoEm,
		norma: relatorio.norma,
		// Critérios A e AA da WCAG 2.0. Os AAA ficam fora do escopo do trabalho.
		totalComReferencia: linhas.filter((item) => item.resultadoOficial !== null).length,
		totalReprovados: reprovados.length,
		totalReprovadosAAA: relatorio.criterios.filter(
			(item) => item.resultado === "Fail" && item.nivel === "AAA"
		).length,
		semReferencia: linhas.filter((item) => item.resultadoOficial === null).length,
		linhas,
		resumo: Object.fromEntries(Object.entries(apontados).map(([id, conjunto]) => [id, conjunto && {
			apontadosEntreReprovados: reprovados.filter((item) => item.ferramentas[id]).length,
			apontadosForaDosReprovados: linhas
				.filter((item) => item.ferramentas[id] && item.resultadoOficial !== "Fail")
				.map((item) => item.id)
		}]))
	};
}

/* ---------- Distribuições ---------- */

function distribuirFalhas(falhas, criterios) {
	const obter = (falha) => criterios.criterios.find((item) => item.id === falha.criterioPrincipal);

	return {
		// Cada falha é contada uma vez, pelo critério principal.
		porPrincipio: contarPor(falhas, (falha) => obter(falha).principio),
		porNivel: contarPor(falhas, (falha) => obter(falha).nivel),
		porCriterio: contarPor(falhas, (falha) => falha.criterioPrincipal),
		// Uma falha pode estar em várias páginas, então esta soma passa de 11.
		porPagina: contarPor(
			falhas.flatMap((falha) => [...new Set(falha.elementos.map((item) => item.pagina))]),
			(pagina) => pagina
		)
	};
}

/** Uma linha por regra, página e ferramenta. */
function listarOcorrencias(paginas) {
	const converter = (pagina, ferramenta, avaliacao) => (avaliacao?.ocorrencias ?? []).map((item) => ({
		...item,
		ferramenta,
		pagina: pagina.id,
		paginaNome: pagina.nome,
		grupo: pagina.grupo,
		versao: pagina.versao,
		dataHora: avaliacao.dataHora,
		evidencia: avaliacao.evidencias.json
	}));

	return paginas.flatMap((pagina) => [
		...converter(pagina, "Lighthouse", pagina.lighthouse.representativa),
		...converter(pagina, "axe-core", pagina.axe),
		...converter(pagina, "axe DevTools", pagina["axe-devtools"])
	]);
}

/** Distribui as regras violadas das quatro páginas principais, por ferramenta. */
function distribuirOcorrencias(ocorrencias, paginas) {
	const violacoes = ocorrencias.filter((item) => item.tipo === "violacao"
		&& item.natureza === DENTRO_DO_ESCOPO
		&& item.grupo === "principal");

	// Sem relatórios, a ferramenta fica de fora, e não com zero regras.
	const ferramentas = [
		["Lighthouse", (pagina) => pagina.lighthouse.representativa],
		["axe-core", (pagina) => pagina.axe],
		["axe DevTools", (pagina) => pagina["axe-devtools"]]
	].filter(([, ler]) => paginas.some(ler));

	return Object.fromEntries(ferramentas.map(([ferramenta]) => {
		const lista = violacoes.filter((item) => item.ferramenta === ferramenta);
		return [ferramenta, {
			total: lista.length,
			porPrincipio: contarPor(lista, (item) => item.principio),
			porNivel: contarPor(lista, (item) => item.nivel),
			porImpacto: contarPor(lista, (item) => item.impacto)
		}];
	}));
}

/* ---------- Extensão axe DevTools ---------- */

const GRUPOS_AXE_DEVTOOLS = [
	["Protótipo não acessível", (pagina) => pagina.origem === "prototipo" && pagina.versao === "nao-acessivel"],
	["Protótipo acessível", (pagina) => pagina.origem === "prototipo" && pagina.versao === "acessivel"],
	["Demonstração W3C não acessível", (pagina) => pagina.origem === "w3c-bad" && pagina.versao === "nao-acessivel"],
	["Demonstração W3C acessível", (pagina) => pagina.origem === "w3c-bad" && pagina.versao === "acessivel"],
	["Total das dez páginas", () => true]
];

/** Ocorrências, regras distintas e falhas experimentais são três medidas diferentes. */
function resumirAxeDevtools(paginas, matriz) {
	if (!paginas.every((pagina) => pagina["axe-devtools"])) {
		return null;
	}

	const listarFalhas = (estado) => matriz
		.filter((linha) => linha.ferramentas["axe-devtools"].estado === estado)
		.map((linha) => linha.falha);

	return {
		grupos: GRUPOS_AXE_DEVTOOLS.map(([nome, filtro]) => {
			const avaliacoes = paginas.filter(filtro).map((pagina) => pagina["axe-devtools"]);
			const somar = (campo) => avaliacoes.reduce((total, item) => total + item[campo], 0);
			const tipos = separarPorTipoDeRegra(avaliacoes.flatMap((item) => item.ocorrencias));

			return {
				nome,
				paginas: avaliacoes.length,
				totalIssues: somar("totalIssues"),
				critical: somar("critical"),
				serious: somar("serious"),
				moderate: somar("moderate"),
				minor: somar("minor"),
				needsReview: somar("needsReview"),
				// Uma regra presente em várias páginas conta uma vez.
				regrasDistintas: tipos.convencionais.regras.length + tipos.avancadas.regras.length,
				...tipos
			};
		}),
		falhas: {
			detectadas: listarFalhas(ESTADOS.detectada),
			parciais: listarFalhas(ESTADOS.parcial),
			// A ausência de apontamento não é um falso negativo confirmado.
			semApontamento: listarFalhas(ESTADOS.naoSinalizada)
		},
		// As regras avançadas analisam a imagem da página, que varia com a janela.
		condicoes: {
			versoesMotor: [...new Set(paginas.map((pagina) => pagina["axe-devtools"].versaoMotor))],
			larguras: [...new Set(
				paginas.map((pagina) => pagina["axe-devtools"].dimensoes?.largura).filter(Boolean)
			)].sort((a, b) => a - b),
			semCaptura: paginas.filter((pagina) => pagina["axe-devtools"].captura === false).map((pagina) => pagina.nome),
			semInformacao: paginas.filter((pagina) => !pagina["axe-devtools"].dimensoes).map((pagina) => pagina.nome)
		}
	};
}

function descreverCobertura({ detectadas, parciais, denominador, percentual, percentualComParciais }) {
	return {
		// Estrita: indicador principal. Ampliada: inclui as detecções parciais.
		estrita: { falhas: detectadas, total: denominador, percentual },
		ampliada: { falhas: detectadas + parciais, total: denominador, percentual: percentualComParciais }
	};
}

/** Elementos apontados nas falhas com detecção parcial em algum dos cenários. */
function compararFalhasParciais(original, complementar) {
	const descrever = ({ estado, apontados, total }) => ({
		estado, apontados, total, percentual: calcularPercentual(apontados, total)
	});

	return original.map((linha, i) => ({
		falha: linha.falha,
		nome: linha.nome,
		original: descrever(linha.ferramentas["axe-devtools"]),
		complementar: descrever(complementar[i].ferramentas["axe-devtools"])
	})).filter((item) => [item.original.estado, item.complementar.estado].includes(ESTADOS.parcial));
}

function listarConvencionais(avaliacao) {
	return avaliacao.ocorrencias
		.filter((item) => item.tipo === "violacao" && !item.avancada)
		.flatMap((item) => item.seletores.map((seletor) => `${item.regra}|${item.impacto}|${seletor}`))
		.sort()
		.join("\n");
}

/**
 * Cenário complementar do axe DevTools: cada reteste SUBSTITUI o relatório original da
 * mesma página. Os dois nunca são somados, e o resultado principal não muda.
 */
function montarCenarioComplementar({ paginas, matriz, retestes, falhas, controle }) {
	const originais = resumirAxeDevtools(paginas, matriz);

	if (!originais || retestes.length === 0) {
		return null;
	}

	const completos = retestes.map(acrescentarResumos);
	const paginasDoCenario = paginas.map((pagina) => {
		const reteste = completos.find((item) => item.pagina === pagina.id);
		return reteste ? { ...pagina, "axe-devtools": reteste } : pagina;
	});
	const matrizDoCenario = falhas.map((falha) => montarLinhaMatriz(falha, paginasDoCenario, controle));
	const obterCobertura = (linhas) => descreverCobertura(
		calcularCoberturas(linhas).find((item) => item.ferramenta === "axe-devtools")
	);

	return {
		...resumirAxeDevtools(paginasDoCenario, matrizDoCenario),
		coberturas: { original: obterCobertura(matriz), complementar: obterCobertura(matrizDoCenario) },
		falhasParciais: compararFalhasParciais(matriz, matrizDoCenario),
		retestes: completos.map((reteste) => {
			const pagina = paginas.find((item) => item.id === reteste.pagina);
			const original = pagina["axe-devtools"];
			return {
				pagina: pagina.id,
				paginaNome: pagina.nome,
				original,
				reteste,
				convencionaisIguais: listarConvencionais(original) === listarConvencionais(reteste)
			};
		})
	};
}

/* ---------- Resultado final ---------- */

function resumirColeta(paginas) {
	const criar = (id, nome, filtro) => ({
		id,
		nome,
		concluidas: paginas.filter(filtro).length,
		previstas: paginas.length
	});

	return [
		criar("lighthouse", "Lighthouse (3 execuções)", (pagina) => pagina.lighthouse.mediana !== null),
		criar("axe", "axe-core", (pagina) => pagina.axe),
		criar("axe-devtools", "axe DevTools", (pagina) => pagina["axe-devtools"]),
		criar("wave", "WAVE", (pagina) => pagina.wave)
	];
}

function resumirIndicadores({ paginas, coleta, matriz }) {
	return {
		paginasAvaliadas: paginas.filter((pagina) => pagina.lighthouse.validas > 0 || pagina.axe).length,
		paginasPrevistas: paginas.length,
		avaliacoesValidas: coleta.avaliacoes.filter((item) => item.valida).length,
		avaliacoesInvalidas: coleta.avaliacoes.filter((item) => !item.valida).length,
		falhasTotal: matriz.length,
		falhasConferidas: matriz.filter((item) => item.implementacaoConferida).length
	};
}

export function consolidar({ catalogos, coleta }) {
	const { falhas, criterios } = catalogos;
	const paginas = catalogos.paginas.paginas.map((pagina) => montarPagina(pagina, coleta));
	const matriz = falhas.falhas.map((falha) => montarLinhaMatriz(falha, paginas, coleta.controle));
	const ocorrencias = listarOcorrencias(paginas);

	return {
		geradoEm: coleta.geradoEm,
		avisos: coleta.avisos,
		sessoes: coleta.sessoes,
		disponibilidade: coleta.disponibilidade,
		indicadores: resumirIndicadores({ paginas, coleta, matriz }),
		estadoColeta: resumirColeta(paginas),
		paginas,
		comparacoes: formarPares(paginas).map(compararPar),
		matriz,
		coberturas: calcularCoberturas(matriz),
		sinalizacao: compararSinalizacao(matriz),
		wave: resumirWave(paginas, matriz, coleta.catalogoWave),
		comparacaoFerramentas: compararFerramentas(paginas, matriz),
		axeDevtools: resumirAxeDevtools(paginas, matriz),
		axeDevtoolsComplementar: montarCenarioComplementar({
			paginas, matriz, retestes: coleta.retestesAxeDevtools ?? [], falhas: falhas.falhas, controle: coleta.controle
		}),
		distribuicaoFalhas: distribuirFalhas(falhas.falhas, criterios),
		distribuicaoOcorrencias: distribuirOcorrencias(ocorrencias, paginas),
		relatoriosBad: coleta.relatoriosBad.map(
			(relatorio) => compararComRelatorioOficial(relatorio, paginas, criterios)
		),
		contraste: coleta.contraste,
		ocorrencias
	};
}
