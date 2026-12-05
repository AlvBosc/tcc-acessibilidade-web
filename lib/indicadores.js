/*
 * Fórmulas dos indicadores do TCC. São funções puras, usadas pelos scripts e pelo
 * dashboard. "null" significa ausente ou não aplicável e nunca é tratado como zero.
 */

/*
 * Situação de uma falha em uma ferramenta. "Pendente" indica falta de coleta e só
 * aparece se o relatório de alguma página não existir.
 */
export const ESTADOS = {
	detectada: "Detecção completa",
	parcial: "Detecção parcial",
	inconclusiva: "Alerta ou apontamento inconclusivo",
	naoSinalizada: "Não sinalizada",
	pendente: "Pendente"
};

export function ehNumero(valor) {
	return typeof valor === "number" && Number.isFinite(valor);
}

/** Mediana das execuções válidas. Exige a quantidade mínima prevista (três). */
export function calcularMediana(valores, minimo = 3) {
	const validos = valores.filter(ehNumero).sort((a, b) => a - b);

	if (validos.length < minimo) {
		return null;
	}

	const meio = Math.floor(validos.length / 2);
	return validos.length % 2 === 1 ? validos[meio] : (validos[meio - 1] + validos[meio]) / 2;
}

/** Diferença em pontos (depois − antes). Não é variação percentual. */
export function calcularVariacao(antes, depois) {
	return ehNumero(antes) && ehNumero(depois) ? depois - antes : null;
}

/** ((antes − depois) / antes) × 100. Não aplicável quando "antes" é zero. */
export function calcularReducao(antes, depois) {
	if (!ehNumero(antes) || !ehNumero(depois) || antes === 0) {
		return null;
	}
	return ((antes - depois) / antes) * 100;
}

export function calcularPercentual(parte, total) {
	return total > 0 ? (parte / total) * 100 : null;
}

/**
 * Estado de uma falha a partir dos elementos apontados pela ferramenta.
 * "Parcial" significa que só parte dos elementos catalogados foi apontada. Alertas
 * só definem o estado quando não há nenhum apontamento como violação.
 */
export function classificarDeteccao(apontados, total, inconclusivos = 0) {
	if (apontados === 0) {
		return inconclusivos > 0 ? ESTADOS.inconclusiva : ESTADOS.naoSinalizada;
	}
	return apontados >= total ? ESTADOS.detectada : ESTADOS.parcial;
}

/**
 * Coberturas estrita e ampliada de uma ferramenta.
 *
 * Estrita: falhas com detecção completa ÷ total de falhas do catálogo.
 * Ampliada: falhas com detecção completa ou parcial ÷ total de falhas do catálogo.
 *
 * O denominador é sempre o catálogo inteiro. Alertas não entram no numerador. Se
 * faltar a coleta de alguma falha, os percentuais ficam ausentes, e não menores.
 *
 * @param estados situação de cada falha do catálogo na ferramenta
 */
export function calcularCobertura(estados) {
	const contar = (estado) => estados.filter((item) => item === estado).length;
	const [detectadas, parciais, pendentes] = [ESTADOS.detectada, ESTADOS.parcial, ESTADOS.pendente].map(contar);
	const calcular = (parte) => (pendentes > 0 ? null : calcularPercentual(parte, estados.length));

	return {
		detectadas,
		parciais,
		inconclusivas: contar(ESTADOS.inconclusiva),
		naoSinalizadas: contar(ESTADOS.naoSinalizada),
		pendentes,
		denominador: estados.length,
		percentual: calcular(detectadas),
		percentualComParciais: calcular(detectadas + parciais)
	};
}

/** Proporção de falhas com o mesmo estado em duas ferramentas, entre as avaliadas por ambas. */
export function calcularConcordancia(estadosA, estadosB) {
	const pares = estadosA
		.map((estado, i) => [estado, estadosB[i]])
		.filter((par) => !par.includes(ESTADOS.pendente));
	const iguais = pares.filter(([a, b]) => a === b).length;

	return { iguais, total: pares.length, percentual: calcularPercentual(iguais, pares.length) };
}

/** Conta itens por categoria. Cada item entra uma única vez. */
export function contarPor(itens, obterChave) {
	const contagem = {};

	for (const item of itens) {
		const chave = obterChave(item) ?? "Não classificado";
		contagem[chave] = (contagem[chave] ?? 0) + 1;
	}

	return contagem;
}
