/* Seção de exportação. */

import { gerarCsv } from "../../lib/csv.js";
import { criarGraficos, desenharGrafico } from "../../lib/graficos.js";
import { gerarRelatorioComparativo } from "../../lib/relatorio.js";
import { gerarTabelas } from "../../lib/tabelas.js";
import { criar, criarPainel, criarTabela } from "./dom.js";

function baixar(nome, conteudo, tipo) {
	const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo });
	const endereco = URL.createObjectURL(blob);
	const link = criar("a", { href: endereco, download: nome });

	link.click();
	setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}

/** Converte o SVG em PNG com o dobro do tamanho, para uso no artigo. */
async function baixarPng(grafico) {
	const imagem = new Image();
	imagem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(desenharGrafico(grafico))}`;
	await imagem.decode();

	const tela = criar("canvas", { width: imagem.width * 2, height: imagem.height * 2 });
	tela.getContext("2d").drawImage(imagem, 0, 0, tela.width, tela.height);
	tela.toBlob((blob) => baixar(`${grafico.id}.png`, blob));
}

function criarBotao(texto, descricao, aoClick) {
	return criar(
		"button",
		{ type: "button", aoClick },
		texto,
		criar("span", { class: "oculto-visualmente" }, ` de ${descricao}`)
	);
}

function exportarTabela(tabela) {
	baixar(`${tabela.id}.csv`, gerarCsv(tabela.colunas, tabela.linhas), "text/csv;charset=utf-8");
}

export function montarExportacao({ resultados }) {
	const json = () => baixar(
		"resultados.json",
		JSON.stringify(resultados, null, "\t"),
		"application/json"
	);
	const html = () => baixar(
		"relatorio-comparativo.html",
		gerarRelatorioComparativo(resultados),
		"text/html;charset=utf-8"
	);

	return [
		criarPainel(
			"Dados completos",
			criar("p", {}, "Resultados das quatro ferramentas, com a matriz, as coberturas e as comparações."),
			criar(
				"div",
				{ class: "acoes" },
				criar("button", { type: "button", aoClick: json }, "Baixar JSON consolidado"),
				criar("button", { type: "button", aoClick: html }, "Baixar relatório HTML")
			),
			criar("p", {}, "A planilha XLSX é gerada pelo comando npm run spreadsheet:generate.")
		),
		criarPainel(
			"Tabelas",
			criarTabela(
				"Arquivos CSV separados por ponto e vírgula, compatíveis com o Excel em português",
				["Tabela", "Linhas", "Arquivo"],
				gerarTabelas(resultados).map((tabela) => [
					tabela.titulo,
					tabela.linhas.length,
					criarBotao("Baixar CSV", tabela.titulo, () => exportarTabela(tabela))
				])
			)
		),
		criarPainel(
			"Gráficos",
			criarTabela(
				"Gráficos em SVG (vetorial) e PNG",
				["Gráfico", "SVG", "PNG"],
				criarGraficos(resultados).map((grafico) => [
					grafico.titulo,
					criarBotao("Baixar SVG", grafico.titulo, () => baixar(
						`${grafico.id}.svg`, desenharGrafico(grafico), "image/svg+xml"
					)),
					criarBotao("Baixar PNG", grafico.titulo, () => baixarPng(grafico))
				])
			)
		)
	];
}
