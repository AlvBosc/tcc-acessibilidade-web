/*
 * Resultados da extensão WAVE, transcritos das capturas do painel Details.
 * São funções puras, usadas pelos scripts e pelo dashboard.
 *
 * Errors e Contrast Errors são erros detectados. Alerts não são conclusivos. Features,
 * Structural Elements e ARIA descrevem a página e nunca são somados aos erros.
 */

import { calcularPercentual, calcularReducao, calcularVariacao, ehNumero } from "./indicadores.js";

export const CATEGORIAS_WAVE = [
	{ id: "errors", nome: "Errors", grupo: "erro" },
	{ id: "contrastErrors", nome: "Contrast Errors", grupo: "erro" },
	{ id: "alerts", nome: "Alerts", grupo: "alerta" },
	{ id: "features", nome: "Features", grupo: "recurso" },
	{ id: "structuralElements", nome: "Structural Elements", grupo: "recurso" },
	{ id: "aria", nome: "ARIA", grupo: "recurso" }
];

const somar = (lista, ler) => lista.reduce((total, item) => total + ler(item), 0);

/* Evita resíduos de ponto flutuante, como 5,9399999. */
const arredondar = (valor) => Math.round(valor * 1000) / 1000;

function calcularMedia(valores) {
	return valores.length > 0 && valores.every(ehNumero)
		? arredondar(somar(valores, (valor) => valor) / valores.length)
		: null;
}

/* ---------- Importação ---------- */

/**
 * Confere uma página transcrita. Detalhes com valor null significam que a evidência
 * não mostra os subtipos: o total é preservado e a ausência é informada à parte.
 */
export function conferirPaginaWave({ resumo, aimScore, detalhes, capturas }, tipos) {
	const erros = [];

	for (const { id, nome } of CATEGORIAS_WAVE) {
		const total = resumo[id];
		const itens = detalhes[id];

		if (!Number.isInteger(total) || total < 0) {
			erros.push(`${nome}: total inválido (${total})`);
			continue;
		}
		if (itens === undefined) {
			erros.push(`${nome}: informe os subtipos ou null`);
			continue;
		}
		if (itens === null) {
			continue;
		}
		for (const { tipo, quantidade } of itens) {
			if (tipos[tipo]?.categoria !== id) {
				erros.push(`${nome}: o tipo "${tipo}" não está no catálogo desta categoria`);
			}
			if (!Number.isInteger(quantidade) || quantidade < 1) {
				erros.push(`${nome}: quantidade inválida em "${tipo}" (${quantidade})`);
			}
		}

		const subtotal = somar(itens, (item) => item.quantidade);
		if (subtotal !== total) {
			erros.push(`${nome}: o resumo informa ${total} e os subtipos somam ${subtotal}`);
		}
	}

	if (!ehNumero(aimScore) || aimScore < 1 || aimScore > 10) {
		erros.push(`AIM Score inválido (${aimScore})`);
	}
	if (!capturas?.length) {
		erros.push("nenhuma captura informada");
	}

	return erros;
}

export function listarSemDetalhamento(detalhes) {
	return CATEGORIAS_WAVE.filter(({ id }) => detalhes[id] === null).map(({ nome }) => nome);
}

/* ---------- Ligação com as falhas ---------- */

/**
 * Elementos apontados por falha. As capturas não têm seletores, então a ligação usa
 * o tipo de item e a quantidade na página. Só erros contam como apontamento; alertas
 * ficam em "inconclusivos", como prevê o protocolo.
 */
export function calcularDeteccoesWave(detalhes, elementosPorFalha, falhas) {
	const contar = (itens, tipos) => somar(
		(itens ?? []).filter((item) => tipos.includes(item.tipo)), (item) => item.quantidade
	);
	const erros = [...(detalhes.errors ?? []), ...(detalhes.contrastErrors ?? [])];

	return Object.fromEntries(Object.entries(elementosPorFalha).map(([id, total]) => {
		const falha = falhas.find((item) => item.falha === id);
		const apontados = contar(erros, falha.erros);
		const inconclusivos = contar(detalhes.alerts, falha.alertas);

		if (apontados > total) {
			throw new Error(`${id}: ${apontados} erros para ${total} elementos catalogados. A ligação por quantidade não é segura.`);
		}

		return [id, {
			total,
			apontados,
			inconclusivos,
			regras: apontados > 0 ? falha.erros : falha.alertas.filter(() => inconclusivos > 0),
			alertas: inconclusivos > 0 ? falha.alertas : []
		}];
	}));
}

/** Critérios associados aos tipos, segundo a documentação da ferramenta. */
export function listarCriteriosWave(detalhes, categorias, tipos) {
	return [...new Set(categorias.flatMap(
		(id) => (detalhes[id] ?? []).flatMap((item) => tipos[item.tipo].criterios)
	))].sort().join(";");
}

/* ---------- Resultados por conjunto de páginas ---------- */

const daOrigem = (origem, versao) => (pagina) => pagina.origem === origem && pagina.versao === versao;

/* Os filtros também definem as fórmulas da planilha. */
export const CONJUNTOS_WAVE = [
	{ id: "prototipo-antes", nome: "Protótipo não acessível", filtro: daOrigem("prototipo", "nao-acessivel") },
	{ id: "prototipo-depois", nome: "Protótipo acessível", filtro: daOrigem("prototipo", "acessivel") },
	{ id: "w3c-antes", nome: "Demonstração W3C não acessível", filtro: daOrigem("w3c-bad", "nao-acessivel") },
	{ id: "w3c-depois", nome: "Demonstração W3C acessível", filtro: daOrigem("w3c-bad", "acessivel") },
	{ id: "todas-antes", nome: "Cinco páginas não acessíveis", filtro: (pagina) => pagina.versao === "nao-acessivel" },
	{ id: "todas-depois", nome: "Cinco páginas acessíveis", filtro: (pagina) => pagina.versao === "acessivel" },
	{ id: "total", nome: "Total das dez páginas", filtro: () => true }
];

/* Redução só se aplica a erros e alertas. Mais recursos, estrutura ou ARIA não é melhora garantida. */
export const MEDIDAS_WAVE = [
	{ nome: "Errors + Contrast Errors", campos: ["errors", "contrastErrors"], reducao: true },
	{ nome: "Errors", campos: ["errors"], reducao: true },
	{ nome: "Contrast Errors", campos: ["contrastErrors"], reducao: true },
	{ nome: "Alerts", campos: ["alerts"], reducao: true },
	{ nome: "Features", campos: ["features"], reducao: false },
	{ nome: "Structural Elements", campos: ["structuralElements"], reducao: false },
	{ nome: "ARIA", campos: ["aria"], reducao: false },
	{ nome: "AIM Score (média)", campos: ["aimMedio"], reducao: false }
];

const COMPARACOES = [
	["Protótipo (4 páginas por versão)", "prototipo-antes", "prototipo-depois"],
	["Demonstração W3C (1 página por versão)", "w3c-antes", "w3c-depois"],
	["Todas (5 páginas por versão)", "todas-antes", "todas-depois"]
];

function compararConjuntos(conjuntos) {
	const obter = (id) => conjuntos.find((item) => item.id === id);

	return COMPARACOES.flatMap(([nome, antes, depois]) => MEDIDAS_WAVE.map((medida) => {
		const ler = (conjunto) => somar(medida.campos, (campo) => conjunto[campo]);
		const valores = [ler(obter(antes)), ler(obter(depois))];
		return {
			conjunto: nome,
			idAntes: antes,
			idDepois: depois,
			medida: medida.nome,
			campos: medida.campos,
			antes: valores[0],
			depois: valores[1],
			variacao: arredondar(calcularVariacao(...valores)),
			aplicaReducao: medida.reducao,
			reducao: medida.reducao ? calcularReducao(...valores) : null
		};
	}));
}

function listarDetalhes(paginas, tipos) {
	return paginas.flatMap((pagina) => CATEGORIAS_WAVE.flatMap(({ id, nome }) => {
		const base = { pagina: pagina.id, paginaNome: pagina.nome, origem: pagina.origem, versao: pagina.versao, categoria: id, categoriaNome: nome };
		const itens = pagina.wave.detalhes[id];

		return itens === null
			? [{ ...base, tipo: null, quantidade: pagina.wave[id], criterios: [] }]
			: itens.map((item) => ({ ...base, ...item, criterios: tipos[item.tipo].criterios }));
	}));
}

/** Alertas por tipo, com a falha relacionada no catálogo. São mantidos como a ferramenta os registrou. */
function agruparAlertas(detalhes, falhas) {
	const alertas = detalhes.filter((item) => item.categoria === "alerts" && item.tipo);

	return [...new Set(alertas.map((item) => item.tipo))].map((tipo) => {
		const doTipo = alertas.filter((item) => item.tipo === tipo);
		const contar = (origem, versao) => somar(
			doTipo.filter((item) => item.origem === origem && item.versao === versao), (item) => item.quantidade
		);
		return {
			tipo,
			prototipoAntes: contar("prototipo", "nao-acessivel"),
			prototipoDepois: contar("prototipo", "acessivel"),
			w3cAntes: contar("w3c-bad", "nao-acessivel"),
			w3cDepois: contar("w3c-bad", "acessivel"),
			total: somar(doTipo, (item) => item.quantidade),
			criterios: doTipo[0].criterios,
			falha: falhas.find((item) => item.alertas.includes(tipo))?.falha ?? null
		};
	});
}

/** Consolidação do WAVE. Devolve null enquanto faltar alguma página importada. */
export function resumirWave(paginas, matriz, catalogo) {
	if (!catalogo || !paginas.every((pagina) => pagina.wave)) {
		return null;
	}

	const conjuntos = CONJUNTOS_WAVE.map(({ id, nome, filtro }) => {
		const avaliacoes = paginas.filter(filtro).map((pagina) => pagina.wave);
		return {
			id,
			nome,
			paginas: avaliacoes.length,
			...Object.fromEntries(CATEGORIAS_WAVE.map(
				(categoria) => [categoria.id, somar(avaliacoes, (item) => item[categoria.id])]
			)),
			aimMedio: calcularMedia(avaliacoes.map((item) => item.aimScore))
		};
	});
	const detalhes = listarDetalhes(paginas, catalogo.tipos);

	return {
		conjuntos,
		comparacoes: compararConjuntos(conjuntos),
		detalhes,
		alertas: agruparAlertas(detalhes, catalogo.falhas),
		falhas: catalogo.falhas.map((item) => {
			const linha = matriz.find((registro) => registro.falha === item.falha);
			const { estado, apontados, total, alertas } = linha.ferramentas.wave;
			return {
				...item, nome: linha.nome, estado, apontados, total, quantidadeAlertas: alertas,
				percentual: calcularPercentual(apontados, total)
			};
		}),
		semDetalhamento: paginas.flatMap((pagina) => pagina.wave.semDetalhamento.map((categoria) => `${pagina.nome}: ${categoria}`)),
		fonteCriterios: catalogo.fonte,
		capturas: paginas.flatMap((pagina) => pagina.wave.capturas.map(
			(captura) => ({ pagina: pagina.id, paginaNome: pagina.nome, ...captura })
		))
	};
}
