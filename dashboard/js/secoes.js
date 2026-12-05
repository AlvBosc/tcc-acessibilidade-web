/* Seções de consulta do dashboard. Cada função devolve uma lista de elementos. */

import { FERRAMENTAS } from "../../lib/consolidacao.js";
import {
	VERSOES, formatarDataHora, formatarNumero, formatarPercentual, formatarRazao, obterDataLocal
} from "../../lib/formato.js";
import { criarGraficos } from "../../lib/graficos.js";
import { LIMITACOES } from "../../lib/limitacoes.js";
import { gerarTabelas } from "../../lib/tabelas.js";
import { criar, criarEstado, criarEvidencia, criarFiguraGrafico, criarPainel, criarSelecao, criarTabela } from "./dom.js";

const NOMES_PAGINAS = { index: "Início", sobre: "Sobre", dados: "Dados", contato: "Contato" };

function pendenteSeNulo(valor) {
	return valor === null || valor === undefined ? criarEstado("Pendente") : valor;
}

function listarIds(ids) {
	return ids.length > 0 ? ids.join(", ") : "Nenhuma";
}

export function obterGraficos(resultados, ...ids) {
	const graficos = criarGraficos(resultados);
	return ids.map((id) => criarFiguraGrafico(graficos.find((grafico) => grafico.id === id)));
}

/** Painel com uma das tabelas comuns a todas as saídas. */
function criarPainelTabela(resultados, id, titulo, converter = (linha) => linha) {
	const tabela = gerarTabelas(resultados).find((item) => item.id === id);
	return criarPainel(
		titulo,
		tabela.nota && criar("p", {}, tabela.nota),
		criarTabela(tabela.titulo, tabela.colunas, tabela.linhas.map(converter))
	);
}

/* ---------- Visão geral ---------- */

export function criarIndicador(nome, valor, apoio) {
	return criar(
		"div",
		{ class: "indicador" },
		criar("dt", {}, nome),
		criar("dd", { class: "indicador__valor" }, valor),
		criar("dd", {}, apoio)
	);
}

function criarIndicadores({ indicadores, coberturas, sinalizacao }) {
	const criarCobertura = (id) => {
		const { nome, detectadas, parciais, denominador, percentual, percentualComParciais } = coberturas.find((item) => item.ferramenta === id);
		const ampliada = parciais > 0
			? `. Ampliada: ${formatarPercentual(percentualComParciais)}, com ${parciais} detecção parcial`
			: "";
		return criarIndicador(
			`Cobertura estrita do ${nome}`,
			percentual === null ? "Pendente" : formatarPercentual(percentual),
			`${detectadas} de ${denominador} falhas, por completo${ampliada}`
		);
	};
	const semSinal = sinalizacao.naoSinalizadas;

	return criar(
		"dl",
		{ class: "indicadores" },
		criarIndicador("Páginas avaliadas", `${indicadores.paginasAvaliadas} de ${indicadores.paginasPrevistas}`, "2 do W3C e 8 do protótipo próprio"),
		criarIndicador("Avaliações válidas", formatarNumero(indicadores.avaliacoesValidas), `${indicadores.avaliacoesInvalidas} inválidas`),
		criarCobertura("lighthouse"),
		criarCobertura("axe"),
		criarCobertura("axe-devtools"),
		criarCobertura("wave"),
		criarIndicador("Falhas do catálogo", `${indicadores.falhasTotal}`, `F1 a F11, com a implementação de ${indicadores.falhasConferidas} conferida por testes do projeto`),
		criarIndicador("Sem sinalização", `${semSinal.length} de ${indicadores.falhasTotal}`, `${listarIds(semSinal)}, em nenhuma das quatro ferramentas`)
	);
}

function descreverAndamento({ concluidas, previstas }) {
	if (concluidas === 0) {
		return "Pendente";
	}
	return concluidas === previstas ? "Concluída" : "Parcial";
}

export function montarVisaoGeral({ resultados }) {
	const { avisos, sessoes, estadoColeta, disponibilidade } = resultados;
	const pendentes = estadoColeta.filter((item) => item.concluidas < item.previstas);

	return [
		avisos.length > 0 && criar(
			"div",
			{ class: "aviso" },
			criar("p", {}, criar("strong", {}, "Avisos do processamento")),
			criar("ul", {}, avisos.map((aviso) => criar("li", {}, aviso)))
		),
		pendentes.length > 0 && criar(
			"div",
			{ class: "aviso" },
			criar("p", {}, criar("strong", {}, "Coleta incompleta. "), `Faltam relatórios de: ${pendentes.map((item) => item.nome).join(", ")}.`)
		),
		criarIndicadores(resultados),
		criarPainel("Pontuação das páginas principais", ...obterGraficos(resultados, "lighthouse-principal")),
		criarPainel("Cobertura das 11 falhas", ...obterGraficos(resultados, "cobertura")),
		criarPainel(
			"Estado da coleta",
			criarTabela(
				"Páginas avaliadas por ferramenta",
				["Ferramenta", "Concluídas", "Previstas", "Situação"],
				estadoColeta.map((item) => [
					item.nome, item.concluidas, item.previstas, criarEstado(descreverAndamento(item))
				])
			)
		),
		criarPainel(
			"Ambiente de execução",
			criarTabela(
				"Versões registradas nas coletas, com início no horário de Brasília",
				["Coleta", "Início", "Versão", "Navegador", "Registro"],
				Object.entries(sessoes).filter(([, sessao]) => sessao).map(([nome, sessao]) => [
					nome,
					formatarDataHora(sessao.inicio),
					sessao.versoesFerramenta.join(", ") || "—",
					sessao.navegadores.join(", ") || "—",
					criarEvidencia(sessao.arquivo)
				])
			)
		),
		criarPainel(
			"Disponibilidade das páginas externas",
			criar("p", {}, "As páginas do gov.br previstas no TCC estavam indisponíveis. Elas foram substituídas pela demonstração do W3C e não têm pontuação."),
			criarTabela(
				"Verificação dos endereços externos",
				["Página", "Situação", "Resposta", "Data", "Endereço"],
				disponibilidade.map((item) => [
					item.nome,
					criarEstado(item.disponivel ? "Disponível" : "Indisponível"),
					item.statusHttp ? `HTTP ${item.statusHttp}` : item.erro,
					formatarDataHora(item.dataHora),
					criar("a", { class: "codigo", href: item.url }, item.url)
				])
			)
		)
	].filter(Boolean);
}

/* ---------- Comparação das páginas ---------- */

function criarTabelaPaginas(paginas, legenda) {
	return criarTabela(
		legenda,
		[
			"Página", "Lighthouse (execuções)", "Lighthouse (mediana)", "Reprovadas no Lighthouse",
			"Regras no axe-core", "Elementos no axe-core", "Inconclusivas no axe-core",
			"Errors no WAVE", "Contraste no WAVE", "Alerts no WAVE", "Issues no axe DevTools"
		],
		paginas.map((pagina) => [
			pagina.nome,
			pagina.lighthouse.execucoes.map((item) => (item.valida ? item.pontuacao : "inválida")).join(" / ") || criarEstado("Pendente"),
			pendenteSeNulo(pagina.lighthouse.mediana),
			pagina.lighthouse.resumo
				? `${pagina.lighthouse.resumo.regrasVioladas} (${pagina.lighthouse.resumo.regrasVioladasWcag} da WCAG 2.1 A/AA)`
				: criarEstado("Pendente"),
			pendenteSeNulo(pagina.axe?.resumo.regrasVioladas),
			pendenteSeNulo(pagina.axe?.resumo.elementosAfetados),
			pendenteSeNulo(pagina.axe?.resumo.regrasRevisao),
			pendenteSeNulo(pagina.wave?.errors),
			pendenteSeNulo(pagina.wave?.contrastErrors),
			pendenteSeNulo(pagina.wave?.alerts),
			pendenteSeNulo(pagina["axe-devtools"]?.totalIssues)
		])
	);
}

function criarTabelaPares(comparacoes, grupo) {
	const linhas = comparacoes.filter((par) => par.grupo === grupo).flatMap((par) => [
		[
			par.nome, "Lighthouse", "Pontuação (mediana)",
			pendenteSeNulo(par.pontuacao.antes), pendenteSeNulo(par.pontuacao.depois),
			par.pontuacao.variacao === null
				? criarEstado("Pendente")
				: `${par.pontuacao.variacao > 0 ? "+" : ""}${par.pontuacao.variacao} pontos`
		],
		...par.metricas.map((metrica) => [
			par.nome, metrica.ferramenta, metrica.nome,
			pendenteSeNulo(metrica.antes), pendenteSeNulo(metrica.depois),
			metrica.antes === null || metrica.depois === null
				? criarEstado("Pendente")
				: formatarPercentual(metrica.reducao)
		])
	]);

	return criarTabela(
		`Páginas ${grupo === "principal" ? "principais" : "complementares"}: variação em pontos para a pontuação e redução percentual para as demais métricas`,
		["Par", "Ferramenta", "Métrica", "Não acessível", "Acessível", "Variação ou redução"],
		linhas
	);
}

function criarTabelaRegioes(paginas) {
	const linhas = paginas.filter((pagina) => pagina.origem === "w3c-bad").flatMap((pagina) => [
		["Lighthouse", pagina.lighthouse.representativa],
		["axe-core", pagina.axe],
		["axe DevTools", pagina["axe-devtools"]]
	].map(([ferramenta, avaliacao]) => [
		pagina.nome, ferramenta,
		...["demonstracao", "moldura", "pagina"].map(
			(regiao) => (avaliacao ? avaliacao.regioes?.[regiao] ?? 0 : criarEstado("Pendente"))
		)
	]));

	return criarTabela(
		"Elementos afetados por região da página",
		["Página", "Ferramenta", "Site demonstrativo", "Moldura do W3C", "Página inteira (html)"],
		linhas
	);
}

const FILTROS = [
	["paginaNome", "Página"],
	["versao", "Versão", (valor) => VERSOES[valor]],
	["ferramenta", "Ferramenta"],
	["criterios", "Critério WCAG"],
	["principio", "Princípio"],
	["nivel", "Nível"],
	["impacto", "Impacto"],
	["data", "Data de execução"]
];

function criarOcorrenciasFiltraveis(resultados) {
	const ocorrencias = resultados.ocorrencias.map((item) => ({ ...item, data: obterDataLocal(item.dataHora) }));
	const area = criar("div");
	const contagem = criar("p", { role: "status" });

	const campos = FILTROS.map(([campo, rotulo, traduzir = (valor) => valor]) => {
		const valores = [...new Set(ocorrencias.flatMap((item) => item[campo] ?? []))].sort(
			(a, b) => a.localeCompare(b, "pt-BR", { numeric: true })
		);
		return criarSelecao(
			`filtro-${campo}`,
			rotulo,
			[["", "Todos"], ...valores.map((valor) => [valor, traduzir(valor)])],
			{ aoChange: atualizar, "data-campo": campo }
		);
	});

	function atualizar() {
		const ativos = campos.map((campo) => campo.querySelector("select")).filter((campo) => campo.value);
		const filtradas = ocorrencias.filter((item) => ativos.every(
			(campo) => [item[campo.dataset.campo]].flat().includes(campo.value)
		));

		contagem.textContent = `${filtradas.length} de ${ocorrencias.length} registros`;
		area.replaceChildren(criarTabela(
			"Regras apontadas, uma linha por página, ferramenta e regra",
			["Regra", "Descrição", "Página", "Ferramenta", "Tipo", "Critérios", "Princípio", "Nível", "Impacto", "Elementos", "Evidência"],
			filtradas.map((item) => [
				item.ajuda ? criar("a", { href: item.ajuda }, item.regra) : item.regra,
				item.descricao,
				item.paginaNome,
				item.ferramenta,
				item.tipo === "violacao" ? "Violação" : "Inconclusivo",
				item.criterios.join(", ") || item.natureza,
				item.principio,
				item.nivel,
				item.impacto,
				item.elementos,
				criarEvidencia(item.evidencia, "JSON")
			])
		));
	}

	const filtros = criar("div", { class: "filtros", role: "group", "aria-label": "Filtros das regras apontadas" }, campos);
	atualizar();
	return [filtros, contagem, area];
}

export function montarComparacao({ resultados }) {
	const { paginas, comparacoes } = resultados;
	const doGrupo = (grupo) => paginas.filter((pagina) => pagina.grupo === grupo);

	return [
		criarPainel(
			"Quatro páginas principais",
			criar("p", {}, "Cada ferramenta tem regras e unidades próprias. Os totais não devem ser somados."),
			criarTabelaPaginas(doGrupo("principal"), "Resultados por página e ferramenta")
		),
		criar(
			"div",
			{ class: "grade" },
			criarPainel("Lighthouse", ...obterGraficos(resultados, "lighthouse-principal")),
			criarPainel("axe-core: regras", ...obterGraficos(resultados, "axe-regras")),
			criarPainel("axe-core: elementos", ...obterGraficos(resultados, "axe-elementos")),
			criarPainel("axe DevTools", ...obterGraficos(resultados, "axe-devtools-principal")),
			criarPainel("WAVE", ...obterGraficos(resultados, "wave-erros"))
		),
		criarPainel("Antes e depois: páginas principais", criarTabelaPares(comparacoes, "principal")),
		criarPainel(
			"Moldura das páginas do W3C",
			criar("p", {}, "As páginas da demonstração têm cabeçalho e rodapé do W3C em torno do site demonstrativo. A contagem principal considera a página inteira; esta tabela mostra a origem dos elementos."),
			criarTabelaRegioes(paginas)
		),
		criarPainel("Regras apontadas", ...criarOcorrenciasFiltraveis(resultados)),
		criarPainel(
			"Páginas complementares do protótipo",
			criar("p", {}, "Sobre, Dados e Contato ficam fora da comparação principal. Elas são necessárias para avaliar as falhas F4, F10 e F11."),
			...obterGraficos(resultados, "lighthouse-complementar"),
			criarTabelaPaginas(doGrupo("complementar"), "Resultados das páginas complementares"),
			criarTabelaPares(comparacoes, "complementar")
		)
	];
}

/* ---------- Extensão axe DevTools ---------- */

function listarCuidados({ condicoes }, complementar) {
	const { versoesMotor, larguras, semCaptura, semInformacao } = condicoes;

	return [
		"Zero ocorrências significa que as regras executadas não apontaram violações. Não comprova conformidade com a WCAG.",
		"A ausência de apontamento não comprova a inexistência da barreira nem é um falso negativo confirmado.",
		"As regras avançadas usam IA sobre a imagem da página. O resultado pode variar com a janela e entre execuções.",
		larguras.length > 1 && `As páginas não foram capturadas com as mesmas dimensões: as larguras registradas são ${larguras.join(" e ")} pixels. Isso pode ter afetado as regras de análise visual.`,
		semCaptura.length > 0 && `Relatório sem captura visual nas ocorrências: ${semCaptura.join(", ")}. A falta de apontamentos avançados nesse caso é inconclusiva.`,
		...(complementar?.retestes ?? []).map(({ paginaNome, reteste }) => `Reteste complementar de ${paginaNome}: largura de ${reteste.dimensoes?.largura ?? "não informada"} pixels, ${reteste.captura ? "com" : "sem"} captura visual. Como as variáveis não foram controladas isoladamente, a diferença não pode ser atribuída só às dimensões da janela.`),
		semInformacao.length > 0 && `Sem ocorrências, o relatório não informa as dimensões nem a captura. É o caso de ${semInformacao.length} páginas.`,
		`A extensão usa o axe-core ${versoesMotor.join(", ")}, versão diferente da usada pelos scripts. As duas coletas são apresentadas separadamente.`
	].filter(Boolean);
}

export function montarAxeDevtools({ resultados }) {
	const { axeDevtools } = resultados;

	if (!axeDevtools) {
		return [criar("div", { class: "aviso" }, criar("p", {}, "Faltam relatórios importados da extensão axe DevTools."))];
	}

	const total = axeDevtools.grupos.at(-1);
	const cobertura = resultados.coberturas.find((item) => item.ferramenta === "axe-devtools");
	const complementar = resultados.axeDevtoolsComplementar;
	const { detectadas, parciais, semApontamento } = axeDevtools.falhas;
	const totalFalhas = detectadas.length + parciais.length + semApontamento.length;
	const exibir = (id) => {
		const { titulo } = gerarTabelas(resultados).find((item) => item.id === id);
		return criarPainelTabela(resultados, id, titulo.replace(/^.*?: (.)/, (trecho, letra) => letra.toUpperCase()));
	};

	return [
		criar(
			"dl",
			{ class: "indicadores" },
			criarIndicador("Ocorrências (coleta original)", formatarNumero(total.totalIssues), `${total.critical} críticas e ${total.serious} sérias, em ${total.paginas} páginas`),
			criarIndicador("Regras distintas", formatarNumero(total.regrasDistintas), `${total.convencionais.regras.length} convencionais e ${total.avancadas.regras.length} avançada (IA)`),
			criarIndicador(
				"Cobertura estrita (principal)",
				formatarPercentual(cobertura.percentual),
				`${detectadas.length} de ${totalFalhas} falhas. Ampliada: ${detectadas.length + parciais.length} de ${totalFalhas} (${formatarPercentual(cobertura.percentualComParciais)})`
			)
		),
		criarPainel(
			"Falhas experimentais",
			criarTabela(
				"Situação das falhas F1 a F11 na extensão",
				["Situação", "Quantidade", "Falhas"],
				[
					["Apontadas em todos os elementos catalogados", detectadas.length, listarIds(detectadas)],
					["Apontadas em parte dos elementos", parciais.length, listarIds(parciais)],
					["Não sinalizadas nas condições avaliadas", semApontamento.length, listarIds(semApontamento)]
				]
			)
		),
		...["axe-devtools-resumo", "axe-devtools-regras", "axe-devtools-paginas"].map(exibir),
		...(complementar ? ["axe-devtools-cenarios", "axe-devtools-reteste", "axe-devtools-apontamentos"] : []).map(exibir),
		criarPainel("Páginas principais e complementares", ...obterGraficos(resultados, "axe-devtools-principal", "axe-devtools-complementar")),
		criarPainel("Cuidados na interpretação", criar("ul", {}, listarCuidados(axeDevtools, complementar).map((item) => criar("li", {}, item))))
	];
}

/* ---------- Matriz de detecção ---------- */

function criarCelulaMatriz(resultado) {
	const detalhes = [];

	if (resultado.total) {
		detalhes.push(`${resultado.apontados} de ${resultado.total} elementos`);
	}
	if (resultado.alertas > 0) {
		detalhes.push(`Alertas do WAVE: ${resultado.alertas}`);
	}
	if (resultado.regras?.length > 0) {
		detalhes.push(`Regra: ${resultado.regras.join(", ")}`);
	}

	return criar(
		"div",
		{},
		criarEstado(resultado.estado),
		detalhes.map((texto) => criar("span", { class: "complemento" }, texto))
	);
}

function criarEvidenciasMatriz(matriz) {
	return matriz.map((linha) => criar(
		"details",
		{},
		criar("summary", {}, `${linha.falha}: ${linha.nome}`),
		criar("ul", {}, FERRAMENTAS.map(({ id, nome }) => {
			const evidencias = linha.ferramentas[id].evidencias ?? [];
			return criar(
				"li",
				{},
				`${nome}: `,
				evidencias.length === 0
					? "sem evidência registrada"
					: evidencias.flatMap((item, i) => [i > 0 ? ", " : "", criarEvidencia(item)])
			);
		}))
	));
}

export function montarMatriz({ resultados }) {
	const { matriz } = resultados;

	return [
		criarPainel(
			"Falhas F1 a F11 por ferramenta",
			criar("p", {}, "A matriz representa só a capacidade de sinalização das ferramentas em relação às falhas previstas no catálogo do protótipo. As páginas do W3C não entram."),
			criar(
				"ul",
				{},
				[
					["Detecção completa", "a ferramenta apontou como violação todos os elementos catalogados."],
					["Detecção parcial", "apontou só parte dos elementos."],
					["Alerta ou apontamento inconclusivo", "não apontou violação, mas emitiu um aviso relacionado. Não conta como detecção."],
					["Não sinalizada", "nada foi apontado nesta coleta. Não comprova a inexistência da barreira nem é um falso negativo confirmado."]
				].map(([nome, texto]) => criar("li", {}, criar("strong", {}, `${nome}: `), texto))
			),
			criarTabela(
				"Matriz de detecção do protótipo não acessível",
				["Falha", "Critério", ...FERRAMENTAS.map((item) => item.nome)],
				matriz.map((linha) => [
					`${linha.falha}: ${linha.nome}`,
					linha.criterioPrincipal,
					...FERRAMENTAS.map(({ id }) => criarCelulaMatriz(linha.ferramentas[id]))
				])
			)
		),
		criarPainelTabela(resultados, "cobertura", "Coberturas estrita e ampliada"),
		criarPainel("Gráfico das coberturas", ...obterGraficos(resultados, "cobertura")),
		criarPainel("Evidências por falha", ...criarEvidenciasMatriz(matriz))
	];
}

/* ---------- Distribuição ---------- */

function criarTabelaContagem(legenda, coluna, contagem, traduzir = (valor) => valor) {
	return criarTabela(
		legenda,
		[coluna, "Quantidade"],
		Object.entries(contagem)
			.sort(([a], [b]) => a.localeCompare(b, "pt-BR", { numeric: true }))
			.map(([nome, total]) => [traduzir(nome), total])
	);
}

export function montarDistribuicao({ resultados, catalogos }) {
	const { distribuicaoFalhas: falhas, distribuicaoOcorrencias } = resultados;
	const nomesCriterios = new Map(catalogos.criterios.criterios.map((item) => [item.id, item.nome]));

	return [
		criarPainel(
			"Falhas por princípio",
			criar("p", {}, "Cada falha é contada uma vez, pelo critério principal do catálogo."),
			...obterGraficos(resultados, "falhas-por-principio")
		),
		criar(
			"div",
			{ class: "grade" },
			criarPainel("Falhas por nível", criarTabelaContagem("Nível do critério principal", "Nível", falhas.porNivel)),
			criarPainel("Falhas por página", criarTabelaContagem("Uma falha pode estar em várias páginas, por isso a soma passa de 11", "Página", falhas.porPagina, (id) => NOMES_PAGINAS[id])),
			criarPainel("Falhas por critério", criarTabelaContagem("Critério principal de cada falha", "Critério", falhas.porCriterio, (id) => `${id} ${nomesCriterios.get(id)}`))
		),
		criarPainelTabela(
			resultados,
			"criterios-ferramentas",
			"Critérios apontados por ferramenta",
			([criterio, ...resto]) => [`${criterio} ${nomesCriterios.get(criterio) ?? ""}`, ...resto]
		),
		...Object.entries(distribuicaoOcorrencias).map(([ferramenta, dados]) => criarPainel(
			`Regras violadas no ${ferramenta}: páginas principais`,
			criar("p", {}, `${dados.total} regras violadas da WCAG 2.1 A/AA, somadas nas quatro páginas. Cada regra conta uma vez por página, pelo primeiro critério associado.`),
			criar(
				"div",
				{ class: "grade" },
				criarTabelaContagem(`Por princípio, ${ferramenta}`, "Princípio", dados.porPrincipio),
				criarTabelaContagem(`Por nível, ${ferramenta}`, "Nível", dados.porNivel),
				criarTabelaContagem(`Por impacto, ${ferramenta}`, "Impacto", dados.porImpacto)
			)
		))
	];
}

/* ---------- Comparação das ferramentas ---------- */

export function montarFerramentas({ resultados }) {
	const { sinalizacao } = resultados;
	const concordancia = sinalizacao.concordanciaLighthouseAxe;

	return [
		criarPainelTabela(resultados, "comparacao-ferramentas", "Contagens e coberturas"),
		criarPainelTabela(resultados, "sinalizacao-conjunta", "Resultado conjunto"),
		criarPainel(
			"Limites da cobertura automatizada",
			criar("p", {}, `${listarIds(sinalizacao.naoSinalizadas)} não foram sinalizadas por nenhuma ferramenta nas condições avaliadas. Elas envolvem acesso por teclado, aparência do foco e mudança de conteúdo depois de uma ação, aspectos que uma análise estática da página alcança pouco.`)
		),
		criarPainel(
			"Concordância entre Lighthouse e axe-core",
			criar("p", {}, concordancia.total > 0
				? `As duas ferramentas tiveram o mesmo resultado em ${concordancia.iguais} de ${concordancia.total} falhas (${formatarPercentual(concordancia.percentual)}). Elas compartilham regras, então a concordância é esperada e não é uma confirmação independente.`
				: "Faltam resultados de uma das ferramentas.")
		)
	];
}

/* ---------- Limitações ---------- */

export function montarLimitacoes() {
	return [criarPainel(
		"Limitações metodológicas",
		criar("p", {}, "São condições do estudo, restrito aos diagnósticos automatizados. Não são etapas a concluir."),
		criar("ul", {}, LIMITACOES.map(([tema, texto]) => criar("li", {}, criar("strong", {}, `${tema}: `), texto)))
	)];
}

/* ---------- Relatórios oficiais da BAD ---------- */

function criarPainelRelatorio(relatorio) {
	const nomes = { lighthouse: "Lighthouse", wave: "WAVE", axe: "axe-core", "axe-devtools": "axe DevTools" };
	const traduzir = (item) => ({ Pass: "Aprovado", Fail: "Reprovado" })[item.resultadoOficial] ?? "Sem referência";
	const descrever = (valor) => (valor === null ? criarEstado("Pendente") : valor ? "Apontou" : "Não apontou");
	const reprovados = relatorio.linhas.filter((item) => item.resultadoOficial === "Fail");

	return criarPainel(
		relatorio.paginaNome,
		criar(
			"p",
			{},
			`O relatório oficial reprova ${relatorio.totalReprovados} dos ${relatorio.totalComReferencia} critérios A e AA da WCAG 2.0. `,
			criar("a", { href: relatorio.url }, `Relatório oficial: ${relatorio.paginaNome}`),
			`, acessado em ${formatarDataHora(relatorio.acessadoEm)}.`
		),
		criarTabela(
			`Critérios apontados por ferramenta: ${relatorio.paginaNome}`,
			["Ferramenta", "Entre os reprovados no relatório", "Fora dos reprovados no relatório"],
			Object.entries(relatorio.resumo).map(([id, item]) => [
				nomes[id],
				item ? `${item.apontadosEntreReprovados} de ${relatorio.totalReprovados}` : criarEstado("Pendente"),
				item ? listarIds(item.apontadosForaDosReprovados) : "—"
			])
		),
		reprovados.length > 0 && criarTabela(
			"Critérios A e AA reprovados no relatório oficial",
			["Critério", "Nível", "Relatório oficial", ...Object.values(nomes)],
			reprovados.map((item) => [
				`${item.id} ${item.nome}`, item.nivel, criarEstado(traduzir(item)),
				...Object.keys(nomes).map((id) => descrever(item.ferramentas[id]))
			])
		)
	);
}

export function montarRelatoriosBad({ resultados }) {
	return [
		criar(
			"div",
			{ class: "aviso" },
			criar("p", {}, "Os relatórios oficiais avaliam a WCAG 2.0 e servem só como referência complementar. Os 12 critérios A e AA criados na WCAG 2.1 não têm avaliação oficial.")
		),
		...resultados.relatoriosBad.map(criarPainelRelatorio)
	];
}

/* ---------- Protótipos ---------- */

export function montarPrototipos({ resultados }) {
	const nomes = new Map(resultados.paginas.map((pagina) => [pagina.id, pagina.nome]));
	const { nota } = gerarTabelas(resultados).find((item) => item.id === "contraste");

	return [
		criarPainel(
			"Versões avaliadas",
			criar("p", {}, "O mesmo site fictício foi implementado em duas versões, com as páginas Início, Sobre, Dados e Contato. A versão não acessível contém falhas intencionais."),
			criar(
				"ul",
				{},
				criar("li", {}, criar("a", { href: "../prototypes/non-accessible/index.html" }, "Versão não acessível")),
				criar("li", {}, criar("a", { href: "../prototypes/accessible/index.html" }, "Versão acessível"))
			)
		),
		criarPainelTabela(
			resultados,
			"conferencia-prototipos",
			"Conferência da implementação",
			(linha) => [...linha.slice(0, -1), criarEstado(linha.at(-1))]
		),
		criarPainel(
			"Contraste calculado",
			criar("p", {}, nota),
			criarTabela(
				"Combinações de cores dos textos do protótipo",
				["Página", "Elemento", "Texto", "Fundo", "Razão", "Tamanho e peso", "Limite", "Resultado"],
				resultados.contraste.flatMap((pagina) => pagina.textos.map((item) => [
					nomes.get(pagina.pagina),
					criar("span", { class: "codigo" }, item.seletor),
					item.cor,
					item.fundo,
					formatarRazao(item.razao),
					`${formatarNumero(item.tamanhoPx, 1)} px, ${item.peso}`,
					item.limite ? `${formatarNumero(item.limite, 1)}:1` : "—",
					criarEstado(item.resultado)
				]))
			)
		)
	];
}
