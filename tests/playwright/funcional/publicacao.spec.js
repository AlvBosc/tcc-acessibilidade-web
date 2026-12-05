/* Confere a pasta dist em um subcaminho, como no GitHub Pages. */

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { iniciarServidorLivre } from "../../../lib/servidor.js";
import { monitorarErros } from "../apoio.js";

const RAIZ = fileURLToPath(new URL("../../../", import.meta.url));

test("o site publicado funciona em um subcaminho", async ({ page }) => {
	const build = spawnSync(process.execPath, ["scripts/build.js"], { cwd: RAIZ, encoding: "utf8" });
	expect(build.status, build.stderr).toBe(0);

	const servidor = await iniciarServidorLivre({ raiz: path.join(RAIZ, "dist"), prefixo: "/repositorio/" });
	const erros = monitorarErros(page);

	await page.goto(servidor.base);
	await expect(page).toHaveURL(/\/repositorio\/site\/$/);

	for (const [link, titulo] of [
		["Abrir a versão não acessível", "Início | Central Cidadã Vale Claro"],
		["Abrir a versão acessível", "Início | Central Cidadã Vale Claro"],
		["Abrir o dashboard de resultados", "Visão geral | Avaliação de Acessibilidade Web"]
	]) {
		await page.goto(`${servidor.base}site/`);
		await page.getByRole("link", { name: link }).click();
		await expect(page).toHaveTitle(titulo);
	}

	expect(erros).toEqual([]);
	await servidor.encerrar();
});
