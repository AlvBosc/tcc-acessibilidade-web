/* Tabelas da extensão WAVE, no mesmo formato de lib/tabelas.js. */

import { formatarDataHora, formatarNumero, formatarPercentual } from "./formato.js";
import { CATEGORIAS_WAVE } from "./wave.js";

const PENDENTE = "Pendente";
const NAO_INFORMADO = "Não informado";
const NOMES_CATEGORIAS = CATEGORIAS_WAVE.map((item) => item.nome);

/** AIM Score com vírgula. Nas médias, até três casas, como 6,625. */
function formatarAim(valor) {
	if (!Number.isFinite(valor)) {
		return PENDENTE;
	}
	const casas = Math.max(1, String(valor).split(".")[1]?.length ?? 0);
	return formatarNumero(valor, Math.min(3, casas));
}

function criarPaginas({ paginas }) {
	return {
		id: "wave-paginas",
		titulo: "Extensão WAVE: resultados por página",
		nota: "Errors e Contrast Errors são erros detectados. Alerts são apontamentos não conclusivos. Features, Structural Elements e ARIA descrevem a página e não são violações. As capturas não informam o horário da análise nem a versão da extensão.",
		colunas: ["Página", "Data", "Extensão", ...NOMES_CATEGORIAS, "AIM Score (1 a 10)", "Falhas detectadas", "Falhas detectadas em parte", "Falhas só com alerta"],
		linhas: paginas.map(({ nome, wave }) => (wave
			? [
				nome, formatarDataHora(wave.dataHora), wave.versaoFerramenta ?? NAO_INFORMADO,
				...CATEGORIAS_WAVE.map(({ id }) => wave[id]),
				formatarAim(wave.aimScore), wave.falhasDetectadas, wave.falhasParciais, wave.falhasInconclusivas
			]
			: [nome, ...Array(CATEGORIAS_WAVE.length + 6).fill(PENDENTE)]))
	};
}

function criarConjuntos({ wave }) {
	return {
		id: "wave-conjuntos",
		titulo: "Extensão WAVE: totais por conjunto de páginas",
		nota: "Cada categoria é somada separadamente. O AIM Score é a média simples das páginas, calculada neste estudo.",
		colunas: ["Conjunto", "Páginas", ...NOMES_CATEGORIAS, "AIM Score (média)"],
		linhas: (wave?.conjuntos ?? []).map((item) => [
			item.nome, item.paginas, ...CATEGORIAS_WAVE.map(({ id }) => item[id]), formatarAim(item.aimMedio)
		])
	};
}

function criarAntesDepois({ wave }) {
	const formatar = (item, valor) => (item.campos[0] === "aimMedio" ? formatarAim(valor) : valor);

	return {
		id: "wave-antes-depois",
		titulo: "Extensão WAVE: comparação entre as versões",
		nota: "A redução percentual só se aplica a erros e alertas. O aumento de recursos, estrutura ou ARIA mostra que o WAVE reconheceu mais elementos, e não garante maior acessibilidade. O AIM Score não equivale à pontuação do Lighthouse.",
		colunas: ["Conjunto", "Medida", "Não acessível", "Acessível", "Diferença", "Redução"],
		linhas: (wave?.comparacoes ?? []).map((item) => [
			item.conjunto, item.medida, formatar(item, item.antes), formatar(item, item.depois),
			formatar(item, item.variacao), item.aplicaReducao ? formatarPercentual(item.reducao) : "Não se aplica"
		])
	};
}

function criarDetalhes({ wave }) {
	return {
		id: "wave-detalhes",
		titulo: "Extensão WAVE: tipos de item por página e categoria",
		nota: "Os critérios vêm da documentação pública da ferramenta, pois não aparecem nas capturas.",
		colunas: ["Página", "Categoria", "Tipo de item", "Quantidade", "Critérios associados"],
		linhas: (wave?.detalhes ?? []).map((item) => [
			item.paginaNome, item.categoriaNome, item.tipo ?? "Subtipo não documentado na evidência", item.quantidade,
			item.criterios.join("; ") || "Nenhum"
		])
	};
}

function criarAlertas({ wave }) {
	return {
		id: "wave-alertas",
		titulo: "Extensão WAVE: alertas registrados",
		nota: "Um alerta não é uma violação confirmada. Os alertas são mantidos como a ferramenta os registrou e constituem um limite do estudo.",
		colunas: [
			"Alerta", "Protótipo não acessível", "Protótipo acessível", "W3C não acessível", "W3C acessível", "Total",
			"Critérios associados", "Falha relacionada", "Natureza"
		],
		linhas: (wave?.alertas ?? []).map((item) => [
			item.tipo, item.prototipoAntes, item.prototipoDepois, item.w3cAntes, item.w3cDepois, item.total,
			item.criterios.join("; ") || "Nenhum", item.falha ?? "Nenhuma", "Apontamento não conclusivo"
		])
	};
}

function criarFalhas({ wave }) {
	return {
		id: "wave-falhas",
		titulo: "Extensão WAVE: classificação das falhas F1 a F11",
		nota: "A classificação se refere só ao protótipo e é conservadora: só erros contam como detecção. As capturas não têm seletores, então a ligação usa o tipo de item e a quantidade por página.",
		colunas: ["Falha", "Nome", "Situação no WAVE", "Elementos apontados como erro", "Alertas relacionados", "Estado na matriz", "Justificativa"],
		linhas: (wave?.falhas ?? []).map((item) => [
			item.falha, item.nome, item.situacao, `${item.apontados} de ${item.total}`,
			item.quantidadeAlertas > 0 ? `${item.alertas.join("; ")}: ${item.quantidadeAlertas}` : "Nenhum",
			item.estado, item.justificativa
		])
	};
}

function criarEvidencias({ wave }) {
	return {
		id: "wave-evidencias",
		titulo: "Extensão WAVE: capturas usadas como evidência",
		nota: "O horário é o da gravação do arquivo no computador, em Brasília. As capturas não mostram a hora da análise.",
		colunas: ["Página", "Conteúdo", "Arquivo gravado em", "Captura"],
		linhas: (wave?.capturas ?? []).map((item) => [
			item.paginaNome, item.conteudo, formatarDataHora(item.gravadoEm), item.arquivo
		])
	};
}

function criarComparacaoFerramentas({ comparacaoFerramentas }) {
	const listar = (ids) => ids.join("; ") || "Nenhuma";

	return {
		id: "comparacao-ferramentas",
		titulo: "Comparação geral das quatro ferramentas",
		nota: "Somas das cinco páginas de cada versão. Cada ferramenta conta uma unidade diferente, por isso os valores de linhas distintas não devem ser somados nem comparados entre si. As coberturas se referem só às 11 falhas do protótipo.",
		colunas: [
			"Ferramenta", "Unidade contada", "Cinco páginas não acessíveis", "Cinco páginas acessíveis", "Redução",
			"Cobertura estrita (principal)", "Cobertura ampliada (complementar)", "Falhas detectadas", "Falhas em parte", "Falhas só com alerta"
		],
		linhas: comparacaoFerramentas.map((item) => {
			const { percentual, percentualComParciais } = item.cobertura;
			const pendente = item.antes === null || item.depois === null;
			const semCobertura = percentual === null;
			return [
				item.nome, item.unidade, item.antes ?? PENDENTE, item.depois ?? PENDENTE,
				pendente ? PENDENTE : formatarPercentual(item.reducao),
				semCobertura ? PENDENTE : formatarPercentual(percentual),
				semCobertura ? PENDENTE : formatarPercentual(percentualComParciais),
				...[item.detectadas, item.parciais, item.soAlerta].map((ids) => (semCobertura ? PENDENTE : listar(ids)))
			];
		})
	};
}

export function gerarTabelasWave(resultados) {
	return [
		criarPaginas, criarConjuntos, criarAntesDepois, criarDetalhes, criarAlertas, criarFalhas, criarEvidencias,
		criarComparacaoFerramentas
	].map((criar) => criar(resultados));
}
