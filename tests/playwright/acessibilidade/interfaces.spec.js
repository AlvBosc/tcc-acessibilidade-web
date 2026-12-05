/*
 * O dashboard, a apresentação e a versão acessível não podem ter violações da WCAG
 * 2.1 A/AA detectáveis pelo axe-core. Passar neste teste não comprova conformidade.
 */

import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PAGINAS, endereco } from "../apoio.js";

const SECOES = [
	"visao-geral", "comparacao", "axe-devtools", "wave", "matriz", "ferramentas", "distribuicao", "prototipos", "bad", "limitacoes", "exportacao"
];
const ENDERECOS = [
	"/site/index.html",
	...PAGINAS.map((pagina) => endereco("acessivel", pagina)),
	...SECOES.map((secao) => `/dashboard/index.html#${secao}`)
];

for (const url of ENDERECOS) {
	test(`sem violações detectáveis em ${url}`, async ({ page }) => {
		await page.goto(url);
		await expect(page.locator("h1")).toBeVisible();

		const { violations } = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
			.analyze();

		expect(violations.map((regra) => `${regra.id}: ${regra.nodes[0].target}`)).toEqual([]);
	});
}
