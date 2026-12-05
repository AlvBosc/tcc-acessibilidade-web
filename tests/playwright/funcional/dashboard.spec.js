/* Funcionamento do dashboard, que só consulta os resultados das quatro ferramentas. */

import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { monitorarErros } from "../apoio.js";

const raiz = new URL("../../../", import.meta.url);
const ler = (arquivo) => JSON.parse(readFileSync(new URL(arquivo, raiz), "utf8"));
const resultados = ler("data/processed/resultados.json");
const ENDERECO = "/dashboard/index.html";

async function abrir(page, secao) {
	await page.goto(`${ENDERECO}#${secao}`);
	await expect(page.locator("h1")).not.toHaveText(/Não foi possível/);
	await expect(page.locator("main h1")).toBeVisible();
}

test("todas as seções abrem sem erros", async ({ page }) => {
	const erros = monitorarErros(page);
	await abrir(page, "visao-geral");
	const links = page.locator("#menu a");
	const total = await links.count();
	expect(total).toBe(11);

	for (let i = 0; i < total; i += 1) {
		const nome = (await links.nth(i).textContent()).trim();
		await links.nth(i).click();
		await expect(page.locator("main h1")).toHaveText(nome);
		await expect(links.nth(i)).toHaveAttribute("aria-current", "page");
	}
	expect(erros).toEqual([]);
});

test("a mediana exibida confere com os relatórios originais", async ({ page }) => {
	await abrir(page, "comparacao");

	for (const pagina of resultados.paginas.filter((item) => item.grupo === "principal")) {
		const pontos = pagina.lighthouse.execucoes.map(
			(item) => Math.round(ler(item.evidencias.json).categories.accessibility.score * 100)
		);
		const mediana = [...pontos].sort((a, b) => a - b)[1];
		const linha = page.locator("table").first().locator("tr", { hasText: pagina.nome });

		await expect(linha.locator("td").nth(0)).toHaveText(pontos.join(" / "));
		await expect(linha.locator("td").nth(1)).toHaveText(String(mediana));
	}
});

test("a contagem do axe-core confere com os relatórios originais", () => {
	for (const pagina of resultados.paginas) {
		const original = ler(pagina.axe.evidencias.json);
		const elementos = original.violations.reduce((total, regra) => total + regra.nodes.length, 0);
		expect(pagina.axe.resumo.regrasVioladas).toBe(original.violations.length);
		expect(pagina.axe.resumo.elementosAfetados).toBe(elementos);
	}
});

test("os filtros reduzem a lista de regras", async ({ page }) => {
	await abrir(page, "comparacao");
	await page.getByLabel("Ferramenta", { exact: true }).selectOption("axe-core");
	await page.getByLabel("Critério WCAG").selectOption("1.4.3");
	const esperadas = resultados.ocorrencias.filter(
		(item) => item.ferramenta === "axe-core" && item.criterios.includes("1.4.3")
	);
	await expect(page.locator("main [role=status]")).toHaveText(
		`${esperadas.length} de ${resultados.ocorrencias.length} registros`
	);
});

test("não há formulário de registro, importação nem dados guardados no navegador", async ({ page }) => {
	await abrir(page, "visao-geral");
	for (const link of await page.locator("#menu a").all()) {
		await link.click();
		await expect(page.locator("main h1")).toHaveText((await link.textContent()).trim());
		await expect(page.locator("main form, main input, main textarea")).toHaveCount(0);
		await expect(page.locator("main")).not.toContainText(/NVDA|fichas?\b|verificaç(ão|ões) manua|undefined|NaN/i);
		await expect(page.locator("main")).not.toContainText("Pendente");
	}
	expect(await page.evaluate(() => localStorage.length)).toBe(0);

	// Endereços de seções removidas levam à visão geral.
	await abrir(page, "registro");
	await expect(page.locator("main h1")).toHaveText("Visão geral");
});

test("matriz: onze falhas, quatro ferramentas e coberturas", async ({ page }) => {
	await abrir(page, "matriz");
	const matriz = page.getByRole("table", { name: "Matriz de detecção do protótipo não acessível" });
	await expect(matriz.locator("thead th")).toHaveText(["Falha", "Critério", "Lighthouse", "WAVE", "axe-core", "axe DevTools"]);
	await expect(matriz.locator("tbody tr")).toHaveCount(11);
	await expect(matriz.locator("tbody tr").nth(8)).toContainText("Alerta ou apontamento inconclusivo");

	const cobertura = page.getByRole("table", { name: "Cobertura das falhas F1 a F11 por ferramenta" });
	for (const [nome, estrita, ampliada] of [
		["Lighthouse", "45,5%", "45,5%"], ["WAVE", "27,3%", "36,4%"], ["axe-core", "36,4%", "36,4%"], ["axe DevTools", "36,4%", "45,5%"]
	]) {
		const celulas = cobertura.locator("tbody tr", { has: page.getByRole("rowheader", { name: nome, exact: true }) }).locator("td");
		await expect(celulas.nth(4)).toHaveText("11");
		await expect(celulas.nth(5)).toHaveText(estrita);
		await expect(celulas.nth(6)).toHaveText(ampliada);
	}
});

test("comparação das ferramentas: falhas não sinalizadas e limites", async ({ page }) => {
	await abrir(page, "ferramentas");
	await expect(page.getByRole("row", { name: /Não sinalizada por nenhuma ferramenta/ })).toContainText("F5; F6; F11");
	await abrir(page, "limitacoes");
	await expect(page.locator("main li")).toHaveCount(12);
});

test("exportação em CSV, JSON, HTML, SVG e PNG", async ({ page }) => {
	await abrir(page, "exportacao");

	for (const [botao, extensao] of [
		["Baixar JSON consolidado", "json"], ["Baixar relatório HTML", "html"],
		[/^Baixar CSV de Matriz/, "csv"], [/^Baixar SVG de Cobertura/, "svg"], [/^Baixar PNG de Cobertura/, "png"]
	]) {
		const download = page.waitForEvent("download");
		await page.getByRole("button", { name: botao }).click();
		const arquivo = await download;
		expect(arquivo.suggestedFilename()).toMatch(new RegExp(`\\.${extensao}$`));
		expect(readFileSync(await arquivo.path()).length).toBeGreaterThan(200);
	}
});

test("WAVE: totais, categorias, matriz e evidências", async ({ page }) => {
	const erros = monitorarErros(page);
	await abrir(page, "wave");

	const indicadores = page.locator(".indicador");
	await expect(indicadores.nth(0)).toContainText("62 para 0");
	await expect(indicadores.nth(1)).toContainText("50 para 12");
	await expect(indicadores.nth(1)).toContainText("76,0%");
	await expect(indicadores.nth(2)).toContainText("5,94 para 9,96");
	await expect(indicadores.nth(3)).toContainText("27,3%");
	await expect(indicadores.nth(3)).toContainText("4 de 11 (36,4%)");

	const paginas = page.getByRole("table", { name: "Extensão WAVE: resultados por página" });
	for (const { nome, wave } of resultados.paginas) {
		const celulas = paginas.locator("tbody tr", { has: page.getByRole("rowheader", { name: nome, exact: true }) }).locator("td");
		const esperado = [wave.errors, wave.contrastErrors, wave.alerts, wave.features, wave.structuralElements, wave.aria];
		for (const [i, valor] of esperado.entries()) {
			await expect(celulas.nth(i + 2)).toHaveText(String(valor));
		}
	}

	const matriz = page.getByRole("table", { name: /classificação das falhas/ });
	await expect(matriz.locator("tbody tr")).toHaveCount(11);
	await expect(matriz.locator("tbody tr").nth(3)).toContainText("3 de 4");
	await expect(page.locator("main figure")).toHaveCount(5);

	const captura = page.locator("main a[href*='reports/wave/screenshots']");
	await expect(captura).toHaveCount(32);
	expect((await page.request.get(new URL(await captura.first().getAttribute("href"), page.url()).href)).status()).toBe(200);
	expect(erros).toEqual([]);
});
