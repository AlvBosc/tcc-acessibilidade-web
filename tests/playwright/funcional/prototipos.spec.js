/* Funcionamento das duas versões, usando o mouse. */

import { expect, test } from "@playwright/test";
import { PAGINAS, VERSOES, endereco, monitorarErros, preencherFormulario } from "../apoio.js";

for (const versao of Object.keys(VERSOES)) {
	test.describe(`Versão ${versao}`, () => {
		for (const nome of PAGINAS) {
			test(`${nome}: carrega sem erros e com todas as imagens`, async ({ page }) => {
				const erros = monitorarErros(page);
				await page.goto(endereco(versao, nome));

				const imagensQuebradas = await page.locator("img").evaluateAll(
					(imagens) => imagens.filter((imagem) => imagem.naturalWidth === 0).length
				);

				expect(imagensQuebradas).toBe(0);
				expect(erros).toEqual([]);
			});

			for (const largura of [320, 768, 1350]) {
				test(`${nome}: sem rolagem horizontal em ${largura} px`, async ({ page }) => {
					await page.setViewportSize({ width: largura, height: 800 });
					await page.goto(endereco(versao, nome));

					const excesso = await page.evaluate(
						() => document.documentElement.scrollWidth - window.innerWidth
					);

					expect(excesso).toBeLessThanOrEqual(0);
				});
			}
		}

		test("o menu leva a todas as páginas com o mouse", async ({ page }) => {
			await page.goto(endereco(versao, "index"));

			for (const [rotulo, nome] of [
				["Sobre", "sobre"],
				["Dados", "dados"],
				["Contato", "contato"],
				["Início", "index"]
			]) {
				await page.locator(".menu__link", { hasText: rotulo }).click();
				await expect(page).toHaveURL(new RegExp(`${nome}\\.html$`));
			}
		});

		test("as chamadas e os links internos funcionam com o mouse", async ({ page }) => {
			const destinos = [
				["index", ".botao", "contato"],
				["index", ".card:nth-child(1) .card__acao a", "sobre"],
				["index", ".card:nth-child(2) .card__acao a", "dados"],
				["sobre", ".card__acao a", "dados"]
			];

			for (const [origem, seletor, destino] of destinos) {
				await page.goto(endereco(versao, origem));
				await page.locator(seletor).click();
				await expect(page).toHaveURL(new RegExp(`${destino}\\.html$`));
			}
		});

		test("a tabela tem os totais corretos", async ({ page }) => {
			await page.goto(endereco(versao, "dados"));
			const linhas = await page.locator("tr").evaluateAll(
				(elementos) => elementos.slice(1).map(
					(linha) => [...linha.cells].slice(1).map(
						(celula) => Number(celula.textContent.trim().replace(".", ""))
					)
				)
			);

			expect(linhas).toHaveLength(5);

			for (const [janeiro, fevereiro, marco, total] of linhas) {
				expect(janeiro + fevereiro + marco).toBe(total);
			}
		});

		test("o formulário vazio mostra um erro por campo", async ({ page }) => {
			await page.goto(endereco(versao, "contato"));
			await page.locator("#botao-enviar").click();

			await expect(page.locator(".campo__erro:not(:empty)")).toHaveCount(4);
			await expect(page.locator("#mensagem-status")).toContainText("revise 4 campos");
		});

		test("o e-mail inválido é recusado", async ({ page }) => {
			await page.goto(endereco(versao, "contato"));
			await preencherFormulario(page);
			await page.locator("#email").fill("endereco-invalido");
			await page.locator("#botao-enviar").click();

			await expect(page.locator("#erro-email")).toContainText("nome@exemplo.com");
			await expect(page.locator("#mensagem-status")).toContainText("revise 1 campo.");
		});

		test("o envio é simulado, sem rede nem armazenamento", async ({ page }) => {
			await page.goto(endereco(versao, "contato"));
			// Espera o ícone da página, que o navegador carrega por último.
			await page.waitForLoadState("networkidle");
			const requisicoes = [];
			page.on("request", (requisicao) => requisicoes.push(requisicao.url()));

			await preencherFormulario(page);
			await page.locator("#botao-enviar").click();

			await expect(page.locator("#mensagem-status")).toContainText("Nenhum dado foi enviado");
			await expect(page.locator("#nome")).toHaveValue("");
			expect(requisicoes).toEqual([]);

			const armazenados = await page.evaluate(
				() => localStorage.length + sessionStorage.length + document.cookie.length
			);
			expect(armazenados).toBe(0);
		});
	});
}
