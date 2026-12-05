/*
 * Tabelas do estudo em formato comum, usadas nos CSV, nos relatórios HTML e nas
 * exportações do dashboard. Valor ausente vira texto vazio, e nunca zero.
 */

import { EXECUCOES_LIGHTHOUSE, FERRAMENTAS } from "./consolidacao.js";
import { formatarDataHora, formatarPercentual, formatarRazao } from "./formato.js";
import { ESTADOS } from "./indicadores.js";
import { LIMITACOES } from "./limitacoes.js";
import { gerarTabelasWave } from "./tabelas-wave.js";

const PENDENTE = "Pendente";

function listarUnicos(ocorrencias, campo) {
	return [...new Set(ocorrencias.flatMap((item) => item[campo] ?? []))].join("; ");
}

/** Linhas com os campos do quadro da seção 7.6.1 do TCC. */
function criarLinhasRegistro(pagina) {
	const doEscopo = (avaliacao) => avaliacao.ocorrencias.filter((item) => item.tipo === "violacao");
	const linhaAutomatica = (nome, avaliacao, resumo) => {
		const violacoes = doEscopo(avaliacao);
		return [
			pagina.nome, nome, avaliacao.versaoFerramenta, formatarDataHora(avaliacao.dataHora),
			avaliacao.execucao, avaliacao.pontuacao ?? "", resumo.regrasVioladas, resumo.elementosAfetados,
			resumo.regrasRevisao, listarUnicos(violacoes, "impacto"), listarUnicos(violacoes, "criterios"),
			listarUnicos(violacoes, "principio"), avaliacao.evidencias.json
		];
	};
	const linhas = [];

	for (const execucao of pagina.lighthouse.execucoes) {
		if (execucao.valida) {
			linhas.push(linhaAutomatica("Lighthouse", execucao, resumir(execucao)));
		} else {
			linhas.push([
				pagina.nome, "Lighthouse", execucao.versaoFerramenta ?? "", formatarDataHora(execucao.dataHora),
				execucao.execucao, "Execução inválida", "", "", "", "", "", "", execucao.motivo
			]);
		}
	}

	if (pagina.axe) {
		linhas.push(linhaAutomatica("axe-core", pagina.axe, pagina.axe.resumo));
	}
	if (pagina.wave) {
		const { errors, contrastErrors, alerts, versaoFerramenta, dataHora, execucao, criterios, evidencia } = pagina.wave;
		linhas.push([
			pagina.nome, "WAVE", versaoFerramenta ?? "Não informada", formatarDataHora(dataHora), execucao, "",
			errors + contrastErrors, "", alerts, "", criterios, "", evidencia
		]);
	}
	if (pagina["axe-devtools"]) {
		linhas.push(linhaAutomatica("axe DevTools", pagina["axe-devtools"], pagina["axe-devtools"].resumo));
	}

	return linhas;
}

function resumir(execucao) {
	const violacoes = execucao.ocorrencias.filter((item) => item.tipo === "violacao");
	return {
		regrasVioladas: violacoes.length,
		elementosAfetados: violacoes.reduce((total, item) => total + item.elementos, 0),
		regrasRevisao: execucao.ocorrencias.length - violacoes.length
	};
}

function criarTabelaLighthouse(resultados) {
	const numeros = Array.from({ length: EXECUCOES_LIGHTHOUSE }, (_, i) => i + 1);

	return {
		id: "lighthouse",
		titulo: "Pontuação de acessibilidade no Lighthouse (0 a 100)",
		colunas: ["Página", "Grupo", ...numeros.map((n) => `Execução ${n}`), "Mediana", "Versão", "Navegador"],
		linhas: resultados.paginas.map((pagina) => [
			pagina.nome,
			pagina.grupo,
			...numeros.map((n) => {
				const execucao = pagina.lighthouse.execucoes.find((item) => item.execucao === n);
				if (!execucao) {
					return PENDENTE;
				}
				return execucao.valida ? execucao.pontuacao : "Inválida";
			}),
			pagina.lighthouse.mediana ?? PENDENTE,
			pagina.lighthouse.execucoes[0]?.versaoFerramenta ?? "",
			pagina.lighthouse.execucoes[0]?.navegador ?? ""
		])
	};
}

function criarTabelaFerramentas(resultados) {
	return {
		id: "ferramentas-por-pagina",
		titulo: "Resultados de cada ferramenta por página",
		nota: "As colunas não devem ser somadas: cada ferramenta tem regras e unidades próprias.",
		colunas: [
			"Página", "Grupo", "Lighthouse: mediana", "Lighthouse: reprovadas", "Lighthouse: reprovadas WCAG 2.1 A/AA",
			"axe-core: regras", "axe-core: elementos", "axe-core: inconclusivas", "WAVE: errors", "WAVE: contrast errors",
			"WAVE: alerts", "axe DevTools: issues", "axe DevTools: regras"
		],
		linhas: resultados.paginas.map((pagina) => [
			pagina.nome,
			pagina.grupo,
			pagina.lighthouse.mediana ?? PENDENTE,
			pagina.lighthouse.resumo?.regrasVioladas ?? PENDENTE,
			pagina.lighthouse.resumo?.regrasVioladasWcag ?? PENDENTE,
			pagina.axe?.resumo.regrasVioladas ?? PENDENTE,
			pagina.axe?.resumo.elementosAfetados ?? PENDENTE,
			pagina.axe?.resumo.regrasRevisao ?? PENDENTE,
			pagina.wave?.errors ?? PENDENTE,
			pagina.wave?.contrastErrors ?? PENDENTE,
			pagina.wave?.alerts ?? PENDENTE,
			pagina["axe-devtools"]?.totalIssues ?? PENDENTE,
			pagina["axe-devtools"]?.resumo.regrasVioladas ?? PENDENTE
		])
	};
}

/* ---------- Extensão axe DevTools ---------- */

export function descreverDimensoes(avaliacao) {
	return avaliacao?.dimensoes
		? `${avaliacao.dimensoes.largura} × ${avaliacao.dimensoes.altura}`
		: "Não informada";
}

export function descreverCaptura(avaliacao) {
	return { true: "Sim", false: "Não" }[avaliacao?.captura] ?? "Não informada";
}

function criarTabelaAxeDevtoolsPaginas(resultados) {
	return {
		id: "axe-devtools-paginas",
		titulo: "Extensão axe DevTools: resultados por página",
		nota: "Data e hora de Brasília; os relatórios originais usam UTC. Zero ocorrências não significa conformidade com a WCAG. A área analisada, em pixels, só consta nos relatórios que têm ocorrências.",
		colunas: [
			"Página", "Data e hora", "Extensão", "axe-core da extensão", "Ocorrências", "Críticas", "Sérias", "Moderadas",
			"Menores", "Needs Review", "Regras distintas", "Ocorrências convencionais", "Ocorrências avançadas (IA)",
			"Falhas detectadas", "Falhas detectadas em parte", "Área analisada", "Captura visual"
		],
		linhas: resultados.paginas.map((pagina) => {
			const registro = pagina["axe-devtools"];

			if (!registro) {
				return [pagina.nome, ...Array(16).fill(PENDENTE)];
			}
			return [
				pagina.nome, formatarDataHora(registro.dataHora), registro.versaoFerramenta, registro.versaoMotor,
				registro.totalIssues, registro.critical, registro.serious, registro.moderate, registro.minor,
				registro.needsReview, registro.resumo.regrasVioladas,
				registro.tiposDeRegra.convencionais.ocorrencias, registro.tiposDeRegra.avancadas.ocorrencias,
				registro.falhasDetectadas, registro.falhasParciais,
				descreverDimensoes(registro), descreverCaptura(registro)
			];
		})
	};
}

function criarTabelaAxeDevtoolsResumo({ axeDevtools }) {
	return {
		id: "axe-devtools-resumo",
		titulo: "Extensão axe DevTools: ocorrências e regras distintas por conjunto de páginas",
		nota: "Uma ocorrência é um elemento apontado por uma regra. Uma regra presente em várias páginas conta uma vez em cada conjunto, por isso a coluna de regras não pode ser somada.",
		colunas: [
			"Conjunto", "Páginas", "Ocorrências", "Críticas", "Sérias", "Moderadas", "Menores", "Needs Review",
			"Regras distintas", "Regras convencionais", "Ocorrências convencionais", "Regras avançadas (IA)",
			"Ocorrências avançadas (IA)"
		],
		linhas: (axeDevtools?.grupos ?? []).map((item) => [
			item.nome, item.paginas, item.totalIssues, item.critical, item.serious, item.moderate, item.minor,
			item.needsReview, item.regrasDistintas, item.convencionais.regras.length, item.convencionais.ocorrencias,
			item.avancadas.regras.length, item.avancadas.ocorrencias
		])
	};
}

function criarTabelaAxeDevtoolsRegras({ ocorrencias, matriz }) {
	const apontadas = ocorrencias.filter((item) => item.ferramenta === "axe DevTools" && item.tipo === "violacao");
	const somar = (lista) => lista.reduce((total, item) => total + item.elementos, 0);
	const daOrigem = (lista, prefixo) => somar(lista.filter((item) => item.pagina.startsWith(prefixo)));

	return {
		id: "axe-devtools-regras",
		titulo: "Extensão axe DevTools: regras convencionais e avançadas",
		nota: "As regras avançadas usam IA sobre a imagem da página e são identificadas pela própria ferramenta como não determinísticas. A coluna de falhas se refere só ao protótipo.",
		colunas: [
			"Regra", "Tipo de regra", "Impacto", "Critérios", "Ocorrências no protótipo", "Ocorrências no W3C",
			"Páginas com a regra", "Falhas experimentais sinalizadas"
		],
		linhas: [...new Set(apontadas.map((item) => item.regra))].map((regra) => {
			const lista = apontadas.filter((item) => item.regra === regra);
			return [
				regra, lista[0].avancada ? "Avançada (IA)" : "Convencional", lista[0].impacto, lista[0].criterios.join("; "),
				daOrigem(lista, "prot-"), daOrigem(lista, "bad-"), lista.length,
				matriz.filter((linha) => linha.ferramentas["axe-devtools"].regras?.includes(regra))
					.map((linha) => linha.falha).join("; ") || "Nenhuma"
			];
		})
	};
}

function criarTabelaComparacao(resultados) {
	return {
		id: "antes-depois",
		titulo: "Comparação entre as versões não acessível e acessível",
		nota: "A pontuação é comparada em pontos. A redução percentual não se aplica quando o valor inicial é zero.",
		colunas: ["Par", "Grupo", "Ferramenta", "Métrica", "Não acessível", "Acessível", "Variação ou redução"],
		linhas: resultados.comparacoes.flatMap((par) => [
			[
				par.nome, par.grupo, "Lighthouse", "Pontuação (mediana)",
				par.pontuacao.antes ?? PENDENTE, par.pontuacao.depois ?? PENDENTE,
				par.pontuacao.variacao === null ? PENDENTE : `${par.pontuacao.variacao} pontos`
			],
			...par.metricas.map((metrica) => {
				const ausente = metrica.antes === null || metrica.depois === null;
				return [
					par.nome, par.grupo, metrica.ferramenta, metrica.nome,
					metrica.antes ?? PENDENTE, metrica.depois ?? PENDENTE,
					ausente ? PENDENTE : formatarPercentual(metrica.reducao)
				];
			})
		])
	};
}

/* Valores dos quadros de comparação do reteste. A planilha usa as mesmas linhas. */
export const MEDIDAS_AXE_DEVTOOLS = [
	["Ocorrências", (item) => item.totalIssues],
	["Críticas", (item) => item.critical],
	["Sérias", (item) => item.serious],
	["Ocorrências convencionais", (item) => (item.tiposDeRegra ?? item).convencionais.ocorrencias],
	["Ocorrências avançadas (IA)", (item) => (item.tiposDeRegra ?? item).avancadas.ocorrencias],
	["Regras distintas", (item) => item.resumo?.regrasVioladas ?? item.regrasDistintas]
];

const descreverFracao = (parte, total, percentual) => `${parte}/${total} (${formatarPercentual(percentual)})`;

function criarTabelaReteste({ axeDevtoolsComplementar: cenario }) {
	return {
		id: "axe-devtools-reteste",
		titulo: "Extensão axe DevTools: relatório original e reteste da mesma página",
		nota: "O reteste é complementar e não altera o resultado principal. As condições não foram controladas isoladamente, então a diferença não pode ser atribuída só à largura da janela.",
		colunas: ["Medida", "Página", "Original", "Reteste"],
		linhas: (cenario?.retestes ?? []).flatMap(({ paginaNome, original, reteste, convencionaisIguais }) => {
			const comparar = (nome, ler) => [nome, paginaNome, ler(original), ler(reteste)];
			return [
				...MEDIDAS_AXE_DEVTOOLS.map(([nome, ler]) => comparar(nome, ler)),
				...cenario.falhasParciais.filter((item) => original.deteccoes[item.falha]).map(
					({ falha }) => comparar(`Elementos da ${falha} apontados na página`, (item) => {
						const { apontados, total } = item.deteccoes[falha];
						return `${apontados} de ${total}`;
					})
				),
				comparar("Data e hora (Brasília)", (item) => formatarDataHora(item.dataHora)),
				comparar("Área analisada (pixels)", descreverDimensoes),
				comparar("Captura visual", descreverCaptura),
				["Ocorrências convencionais idênticas", paginaNome, "Referência", convencionaisIguais ? "Sim" : "Não"]
			];
		})
	};
}

function criarTabelaCenarios({ axeDevtools, axeDevtoolsComplementar: cenario }) {
	const linhas = [];

	if (cenario) {
		const { original, complementar } = cenario.coberturas;
		const cobertura = (item) => descreverFracao(item.falhas, item.total, item.percentual);

		linhas.push(
			...MEDIDAS_AXE_DEVTOOLS.map(
				([nome, ler]) => [nome, ler(axeDevtools.grupos.at(-1)), ler(cenario.grupos.at(-1))]
			),
			["Ocorrências no protótipo não acessível", axeDevtools.grupos[0].totalIssues, cenario.grupos[0].totalIssues],
			...cenario.falhasParciais.map((item) => [
				`${item.falha}: elementos apontados (${item.complementar.estado.toLowerCase()})`,
				...[item.original, item.complementar].map(
					(valor) => descreverFracao(valor.apontados, valor.total, valor.percentual)
				)
			]),
			["Cobertura estrita (principal)", cobertura(original.estrita), cobertura(complementar.estrita)],
			["Cobertura ampliada (complementar)", cobertura(original.ampliada), cobertura(complementar.ampliada)]
		);
	}

	return {
		id: "axe-devtools-cenarios",
		titulo: "Extensão axe DevTools: coleta original e cenário complementar",
		nota: "A coleta original é o resultado principal. No cenário complementar, o reteste substitui só o relatório original da mesma página. Os dois relatórios não são somados.",
		colunas: ["Medida", "Coleta original (principal)", "Cenário complementar"],
		linhas
	};
}

function criarTabelaApontamentos({ axeDevtoolsComplementar: cenario }) {
	return {
		id: "axe-devtools-apontamentos",
		titulo: "Extensão axe DevTools: textos apontados pela regra avançada no reteste",
		nota: "A confiança é informada pela ferramenta e não mede o acerto neste estudo.",
		colunas: ["Texto", "Página", "Regra", "Confiança informada"],
		linhas: (cenario?.retestes ?? []).flatMap(({ paginaNome, reteste }) => reteste.apontamentosAvancados.map(
			(item) => [item.texto, paginaNome, item.regra, item.confianca === null ? "Não informada" : `${item.confianca}%`]
		))
	};
}

export function descreverDeteccao(resultado) {
	const detalhes = [
		resultado.total && `${resultado.apontados}/${resultado.total} elementos`,
		// O alerta que acompanha uma detecção não aparece no nome do estado.
		resultado.alertas > 0 && resultado.estado !== ESTADOS.inconclusiva && `${resultado.alertas} em alerta`
	].filter(Boolean);
	return `${resultado.estado}${detalhes.length > 0 ? ` (${detalhes.join(", ")})` : ""}`;
}

function descreverConferencia({ implementacaoConferida }) {
	return implementacaoConferida === null ? PENDENTE : implementacaoConferida ? "Sim" : "Não";
}

function criarTabelaMatriz(resultados) {
	return {
		id: "matriz-deteccao",
		titulo: "Matriz de detecção das falhas F1 a F11 do protótipo",
		nota: "Sinalização das falhas previstas no catálogo, em cada ferramenta. Os números indicam quantos elementos catalogados foram apontados como violação. Não sinalizada descreve só a ausência de apontamento nesta coleta, e não um falso negativo confirmado.",
		colunas: ["Falha", "Nome", "Critério", ...FERRAMENTAS.map((item) => item.nome)],
		linhas: resultados.matriz.map((linha) => [
			linha.falha,
			linha.nome,
			linha.criterioPrincipal,
			...FERRAMENTAS.map(({ id }) => descreverDeteccao(linha.ferramentas[id]))
		])
	};
}

function criarTabelaCobertura(resultados) {
	const formatar = (valor) => (valor === null ? PENDENTE : formatarPercentual(valor));

	return {
		id: "cobertura",
		titulo: "Cobertura das falhas F1 a F11 por ferramenta",
		nota: "Estrita: detecções completas ÷ 11 falhas. Ampliada: detecções completas ou parciais ÷ 11 falhas. Alertas não contam. São resultados observados neste experimento, e não medidas validadas de sensibilidade ou de eficácia universal.",
		colunas: [
			"Ferramenta", "Detecções completas", "Detecções parciais", "Só alerta ou inconclusivas", "Não sinalizadas",
			"Total de falhas", "Cobertura estrita (principal)", "Cobertura ampliada (complementar)"
		],
		linhas: resultados.coberturas.map((item) => [
			item.nome, item.detectadas, item.parciais, item.inconclusivas, item.naoSinalizadas, item.denominador,
			formatar(item.percentual), formatar(item.percentualComParciais)
		])
	};
}

function criarTabelaSinalizacao({ sinalizacao }) {
	return {
		id: "sinalizacao-conjunta",
		titulo: "Falhas F1 a F11 pelo melhor resultado entre as quatro ferramentas",
		nota: "Cada falha aparece em um só dos quatro primeiros grupos. O último mostra em quais falhas as ferramentas tiveram resultados diferentes.",
		colunas: ["Grupo", "Quantidade", "Falhas"],
		linhas: [
			["Detecção completa em ao menos uma ferramenta", sinalizacao.completas],
			["Só detecção parcial", sinalizacao.soParciais],
			["Só alerta ou apontamento inconclusivo", sinalizacao.soInconclusivas],
			["Não sinalizada por nenhuma ferramenta", sinalizacao.naoSinalizadas],
			["Com resultados diferentes entre as ferramentas", sinalizacao.divergencias]
		].map(([nome, ids]) => [nome, ids.length, ids.join("; ") || "Nenhuma"])
	};
}

function criarTabelaConferencia(resultados) {
	return {
		id: "conferencia-prototipos",
		titulo: "Conferência automatizada da implementação das falhas F1 a F11",
		nota: "Testes escritos para este projeto verificam, no código, se cada falha prevista existe na versão não acessível e se a correção existe na acessível. Eles apoiam o desenvolvimento, não são uma comprovação independente e não entram na cobertura.",
		colunas: ["Falha", "Nome", "Critério", "Implementação conferida"],
		linhas: resultados.matriz.map((linha) => [
			linha.falha, linha.nome, linha.criterioPrincipal, descreverConferencia(linha)
		])
	};
}

function criarTabelaOcorrencias(resultados) {
	return {
		id: "ocorrencias",
		titulo: "Regras apontadas por página e ferramenta",
		colunas: [
			"Página", "Ferramenta", "Regra", "Descrição", "Tipo", "Natureza", "Impacto", "Critérios",
			"Princípio", "Nível", "Elementos", "Seletores", "Ajuda", "Evidência"
		],
		linhas: resultados.ocorrencias.map((item) => [
			item.paginaNome, item.ferramenta, item.regra, item.descricao,
			item.tipo === "violacao" ? "Violação" : "Inconclusivo", item.natureza, item.impacto,
			item.criterios.join("; "), item.principio ?? "", item.nivel ?? "", item.elementos,
			item.seletores.join(" | "), item.ajuda ?? "", item.evidencia
		])
	};
}

function criarTabelaContraste(resultados) {
	const nomes = new Map(resultados.paginas.map((pagina) => [pagina.id, pagina.nome]));

	return {
		id: "contraste",
		titulo: "Contraste dos textos dos protótipos, calculado pela fórmula da WCAG",
		nota: "Cálculo automático de um script do projeto, para conferir as cores implementadas. Não é uma das quatro ferramentas e não entra na cobertura.",
		colunas: [
			"Página", "Elemento", "Exemplo", "Cor do texto", "Cor do fundo", "Razão", "Tamanho (px)", "Peso",
			"Texto grande", "Limite", "Resultado", "Critério", "Falha F3", "Elementos"
		],
		linhas: resultados.contraste.flatMap((pagina) => pagina.textos.map((item) => [
			nomes.get(pagina.pagina), item.seletor, item.exemplo, item.cor, item.fundo ?? "", formatarRazao(item.razao),
			item.tamanhoPx, item.peso, item.textoGrande ? "Sim" : "Não", item.limite ?? "", item.resultado,
			item.criterio ?? "1.4.3", item.falhaF3 ? "Sim" : "Não", item.elementos
		]))
	};
}

const RESULTADO_OFICIAL = { Pass: "Aprovado", Fail: "Reprovado" };

function descreverApontamento(valor) {
	if (valor === null) {
		return PENDENTE;
	}
	return valor ? "Apontou" : "Não apontou";
}

function criarTabelaBad(resultados) {
	return {
		id: "bad-relatorio-oficial",
		titulo: "Relatórios oficiais da BAD (WCAG 2.0) e critérios apontados pelas ferramentas",
		nota: "Critérios criados na WCAG 2.1 não têm referência oficial. Critérios AAA estão fora do escopo.",
		colunas: ["Página", "Critério", "Nome", "Nível", "Relatório oficial", "Lighthouse", "WAVE", "axe-core", "axe DevTools"],
		linhas: resultados.relatoriosBad.flatMap((relatorio) => relatorio.linhas.map((item) => [
			relatorio.paginaNome, item.id, item.nome, item.nivel,
			RESULTADO_OFICIAL[item.resultadoOficial] ?? "Sem referência (WCAG 2.1)",
			...["lighthouse", "wave", "axe", "axe-devtools"].map((id) => descreverApontamento(item.ferramentas[id]))
		]))
	};
}

/** Páginas em que cada ferramenta apontou violação de um critério. Alertas não entram. */
function criarTabelaCriterios({ ocorrencias, wave, matriz }) {
	const apontamentos = [
		...ocorrencias.filter((item) => item.tipo === "violacao"),
		...(wave?.detalhes ?? [])
			.filter((item) => ["errors", "contrastErrors"].includes(item.categoria))
			.map((item) => ({ ...item, ferramenta: "WAVE" }))
	];
	const criterios = [...new Set([
		...apontamentos.flatMap((item) => item.criterios), ...matriz.map((linha) => linha.criterioPrincipal)
	])].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
	const contar = (criterio, ferramenta) => new Set(apontamentos
		.filter((item) => item.ferramenta === ferramenta && item.criterios.includes(criterio))
		.map((item) => item.pagina)).size;

	return {
		id: "criterios-ferramentas",
		titulo: "Critérios da WCAG 2.1 apontados por ferramenta",
		nota: "Quantidade de páginas, entre as dez, em que a ferramenta apontou violação do critério. Alertas não entram. Um mesmo problema pode ser associado a mais de um critério.",
		colunas: ["Critério", ...FERRAMENTAS.map((item) => item.nome), "Falhas do catálogo com este critério principal"],
		linhas: criterios.map((criterio) => [
			criterio,
			...FERRAMENTAS.map(({ nome }) => contar(criterio, nome)),
			matriz.filter((linha) => linha.criterioPrincipal === criterio).map((linha) => linha.falha).join("; ") || "Nenhuma"
		])
	};
}

function criarTabelaLimitacoes() {
	return {
		id: "limitacoes",
		titulo: "Limitações metodológicas",
		colunas: ["Tema", "Limite de interpretação"],
		linhas: LIMITACOES
	};
}

export function gerarTabelas(resultados) {
	return [
		{
			id: "registro-coleta",
			titulo: "Registro das avaliações (campos da seção 7.6.1 do TCC)",
			colunas: [
				"Página / versão", "Ferramenta", "Versão da ferramenta", "Data", "Execução", "Pontuação",
				"Nº de erros / violações", "Elementos afetados", "Nº de alertas", "Impacto", "Critério WCAG",
				"Princípio", "Evidência"
			],
			linhas: resultados.paginas.flatMap(criarLinhasRegistro)
		},
		criarTabelaLighthouse(resultados),
		criarTabelaFerramentas(resultados),
		criarTabelaAxeDevtoolsPaginas(resultados),
		criarTabelaAxeDevtoolsResumo(resultados),
		criarTabelaAxeDevtoolsRegras(resultados),
		criarTabelaCenarios(resultados),
		criarTabelaReteste(resultados),
		criarTabelaApontamentos(resultados),
		...gerarTabelasWave(resultados),
		criarTabelaComparacao(resultados),
		criarTabelaMatriz(resultados),
		criarTabelaCobertura(resultados),
		criarTabelaSinalizacao(resultados),
		criarTabelaCriterios(resultados),
		criarTabelaBad(resultados),
		criarTabelaConferencia(resultados),
		criarTabelaContraste(resultados),
		criarTabelaOcorrencias(resultados),
		criarTabelaLimitacoes()
	];
}
