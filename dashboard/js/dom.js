/* Criação de elementos. O texto é sempre inserido como texto, e nunca como HTML. */

import { ESTADOS } from "../../lib/indicadores.js";
import { desenharGrafico } from "../../lib/graficos.js";

export function criar(etiqueta, atributos = {}, ...filhos) {
	const elemento = document.createElement(etiqueta);

	for (const [nome, valor] of Object.entries(atributos)) {
		if (nome.startsWith("ao")) {
			// aoClick, aoChange
			elemento.addEventListener(nome.slice(2).toLowerCase(), valor);
		} else if (valor !== false && valor !== null && valor !== undefined) {
			elemento.setAttribute(nome, valor === true ? "" : valor);
		}
	}

	elemento.append(...filhos.flat().filter((filho) => filho !== null && filho !== undefined && filho !== false));
	return elemento;
}

export function criarPainel(titulo, ...filhos) {
	return criar("section", { class: "painel" }, criar("h2", {}, titulo), ...filhos);
}

const APARENCIA = {
	[ESTADOS.detectada]: ["✓", "positivo"],
	[ESTADOS.parcial]: ["◐", "parcial"],
	[ESTADOS.inconclusiva]: ["?", "inconclusivo"],
	[ESTADOS.naoSinalizada]: ["✕", "negativo"],
	[ESTADOS.pendente]: ["…", "pendente"],
	Aprovado: ["✓", "positivo"],
	Reprovado: ["✕", "negativo"],
	Disponível: ["✓", "positivo"],
	Indisponível: ["✕", "negativo"],
	Concluída: ["✓", "positivo"],
	Parcial: ["◐", "parcial"],
	Sim: ["✓", "positivo"],
	Não: ["✕", "negativo"]
};

export function criarEstado(texto) {
	const [simbolo, tipo] = APARENCIA[texto] ?? ["", "neutro"];
	return criar(
		"span",
		{ class: `estado estado--${tipo}` },
		criar("span", { "aria-hidden": "true" }, simbolo),
		texto
	);
}

function criarCelula(valor, primeira) {
	const conteudo = valor ?? "—";
	const classe = typeof conteudo === "number" ? "numero" : null;

	return primeira
		? criar("th", { scope: "row" }, conteudo)
		: criar("td", { class: classe }, conteudo);
}

function ehNumerica(linhas, coluna) {
	return coluna > 0 && linhas.some((linha) => typeof linha[coluna] === "number");
}

/** Tabela com legenda. A primeira coluna é o cabeçalho da linha. */
export function criarTabela(legenda, colunas, linhas) {
	if (linhas.length === 0) {
		return criar("p", {}, "Nenhum registro para exibir.");
	}

	return criar(
		"div",
		{ class: "rolagem", role: "region", tabindex: "0", "aria-label": legenda },
		criar(
			"table",
			{},
			criar("caption", {}, legenda),
			criar("thead", {}, criar("tr", {}, colunas.map(
				(coluna, i) => criar("th", { scope: "col", class: ehNumerica(linhas, i) ? "numero" : null }, coluna)
			))),
			criar("tbody", {}, linhas.map(
				(linha) => criar("tr", {}, linha.map((celula, i) => criarCelula(celula, i === 0)))
			))
		)
	);
}

export function criarFiguraGrafico(grafico) {
	const documento = new DOMParser().parseFromString(desenharGrafico(grafico), "image/svg+xml");

	return criar(
		"figure",
		{ class: "grafico rolagem", role: "region", tabindex: "0", "aria-label": grafico.titulo },
		document.importNode(documento.documentElement, true)
	);
}

export function criarSelecao(id, rotulo, opcoes, atributos = {}) {
	return criar(
		"div",
		{ class: "campo" },
		criar("label", { for: id }, rotulo),
		criar("select", { id, ...atributos }, opcoes.map(
			([valor, texto]) => criar("option", { value: valor }, texto)
		))
	);
}

const EXECUCAO_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);

/** As evidências brutas só existem na cópia local do projeto. */
export function criarEvidencia(caminhoArquivo, texto = caminhoArquivo) {
	if (!caminhoArquivo) {
		return "—";
	}
	if (!EXECUCAO_LOCAL || !/^(data|reports)\//.test(caminhoArquivo)) {
		return criar("span", { class: "codigo" }, caminhoArquivo);
	}
	return criar("a", { class: "codigo", href: `../${caminhoArquivo}` }, texto);
}
