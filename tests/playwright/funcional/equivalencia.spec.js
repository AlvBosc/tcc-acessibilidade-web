/*
 * Controle experimental: as duas versões devem ter o mesmo conteúdo, as mesmas
 * imagens e o mesmo layout. Só são aceitas as diferenças do catálogo.
 */

import { expect, test } from "@playwright/test";
import { PAGINAS, endereco, obterFalha } from "../apoio.js";

const SELETOR_LINKS_F8 = obterFalha("F8").elementos[0].seletor;

async function extrairConteudo(page, versao, nome) {
	await page.goto(endereco(versao, nome));

	return page.evaluate((seletorLinks) => {
		// Diferença D4: link de pular, exclusivo da versão acessível.
		document.querySelector(".pular")?.remove();

		// Diferença D5: o texto dos links da falha F8 muda; o destino, não.
		document.querySelectorAll(seletorLinks).forEach((link) => {
			link.textContent = "[link F8]";
		});

		const limpar = (texto) => texto.replace(/\s+/g, " ").trim();

		return {
			titulo: document.title,
			texto: limpar(document.body.textContent),
			imagens: [...document.images].map((imagem) => imagem.getAttribute("src")),
			destinos: [...document.querySelectorAll("a[href], [data-destino]")].map(
				(elemento) => elemento.getAttribute("href") ?? elemento.dataset.destino
			),
			campos: [...document.querySelectorAll("input, select, textarea")].map(
				(campo) => [campo.name, campo.type, campo.required, campo.autocomplete]
			),
			celulas: [...document.querySelectorAll("td, th")].map((celula) => limpar(celula.textContent))
		};
	}, SELETOR_LINKS_F8);
}

async function medirBlocos(page, versao, nome) {
	await page.goto(endereco(versao, nome));

	return page.locator(
		".cabecalho, .titulo-1, .titulo-2, .titulo-3, .paragrafo, .ilustracao, .card, .botao, .tabela__legenda, .tabela__celula, .campo, .rodape"
	).evaluateAll((elementos) => elementos.map((elemento) => {
		const area = elemento.getBoundingClientRect();
		const estilo = getComputedStyle(elemento);
		return [
			elemento.classList[0],
			Math.round(area.x),
			Math.round(area.y),
			Math.round(area.height),
			estilo.fontSize,
			estilo.fontWeight
		];
	}));
}

for (const nome of PAGINAS) {
	test(`${nome}: conteúdo equivalente nas duas versões`, async ({ page }) => {
		const naoAcessivel = await extrairConteudo(page, "naoAcessivel", nome);
		const acessivel = await extrairConteudo(page, "acessivel", nome);

		expect(acessivel).toEqual(naoAcessivel);
	});

	test(`${nome}: mesmo layout nas duas versões`, async ({ page }) => {
		const naoAcessivel = await medirBlocos(page, "naoAcessivel", nome);
		const acessivel = await medirBlocos(page, "acessivel", nome);

		expect(acessivel).toEqual(naoAcessivel);
	});
}
