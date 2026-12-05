/*
 * Formatação em português. Valores ausentes nunca viram zero.
 * Os dados guardam data e hora em UTC; a exibição usa sempre o horário de Brasília.
 */

const FUSO = "America/Sao_Paulo";

export const VERSOES = { "nao-acessivel": "Não acessível", acessivel: "Acessível" };

/** Separa listas gravadas em texto, como "F1;F3". */
export function separarLista(valor) {
	return String(valor ?? "").split(/[;,\s]+/).filter(Boolean);
}

export function formatarDataHora(iso) {
	if (!iso) {
		return "—";
	}
	// Data sem hora, como a do WAVE: converter o fuso mudaria o dia.
	if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
		return iso.split("-").reverse().join("/");
	}
	return new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, dateStyle: "short", timeStyle: "short" });
}

/** Data local no formato AAAA-MM-DD, para filtros e agrupamentos. */
export function obterDataLocal(iso) {
	if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
		return iso;
	}
	return new Date(iso).toLocaleDateString("en-CA", { timeZone: FUSO });
}

export function formatarNumero(valor, casas = 0) {
	if (valor === null || valor === undefined) {
		return "—";
	}
	return valor.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

export function formatarPercentual(valor) {
	return valor === null || valor === undefined ? "Não aplicável" : `${formatarNumero(valor, 1)}%`;
}

/** A razão é truncada, e não arredondada, para não exibir 4,50 quando ela é 4,499. */
export function formatarRazao(razao) {
	return razao === null ? "—" : `${formatarNumero(Math.floor(razao * 100) / 100, 2)}:1`;
}
