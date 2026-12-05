/*
 * Confere, no código, que cada falha prevista F1 a F11 existe na versão não acessível
 * e foi corrigida na acessível. É um teste da implementação, e não uma ferramenta do
 * estudo nem uma comprovação independente.
 */

import { expect, test } from "@playwright/test";
import { PAGINAS, endereco, obterFalha, preencherFormulario } from "../apoio.js";
import { calcularContraste } from "../../../lib/contraste.js";

/** Árvore de acessibilidade calculada pelo Chrome para um elemento. */
async function obterNomeAcessivel(page, seletor) {
	const sessao = await page.context().newCDPSession(page);
	const { root } = await sessao.send("DOM.getDocument");
	const { nodeId } = await sessao.send("DOM.querySelector", { nodeId: root.nodeId, selector: seletor });
	const { nodes } = await sessao.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
	return nodes[0].name?.value ?? "";
}

/** Percorre a página com Tab e devolve os elementos focados e seu contorno. */
async function percorrerComTab(page) {
	const paradas = [];

	for (let passo = 0; passo < 40; passo += 1) {
		await page.keyboard.press("Tab");
		const parada = await page.evaluate(() => {
			const elemento = document.activeElement;
			if (!elemento || elemento === document.body) {
				return null;
			}
			const estilo = getComputedStyle(elemento);
			return {
				texto: elemento.textContent.trim().replace(/\s+/g, " "),
				id: elemento.id,
				etiqueta: elemento.tagName,
				contorno: estilo.outlineStyle === "none" ? 0 : parseFloat(estilo.outlineWidth)
			};
		});

		if (!parada) {
			break;
		}
		paradas.push(parada);
	}

	return paradas;
}

for (const { pagina, seletor } of obterFalha("F1").elementos) {
	test(`F1 em ${pagina}: texto alternativo`, async ({ page }) => {
		await page.goto(endereco("naoAcessivel", pagina));
		const antes = await page.locator(seletor).evaluateAll((lista) => lista.map((i) => i.getAttribute("alt")));
		expect(antes).toEqual([null, null]);

		await page.goto(endereco("acessivel", pagina));
		const depois = await page.locator(seletor).evaluateAll((lista) => lista.map((i) => i.getAttribute("alt")));
		expect(depois).toHaveLength(2);
		depois.forEach((texto) => expect(texto.length).toBeGreaterThan(20));
	});
}

for (const pagina of PAGINAS) {
	test(`F2 em ${pagina}: idioma`, async ({ page }) => {
		await page.goto(endereco("naoAcessivel", pagina));
		expect(await page.locator("html").getAttribute("lang")).toBeNull();
		await page.goto(endereco("acessivel", pagina));
		await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
	});

	test(`F3 em ${pagina}: contraste`, async ({ page }) => {
		const { seletor } = obterFalha("F3").elementos.find((item) => item.pagina === pagina);
		const medir = async (versao) => {
			await page.goto(endereco(versao, pagina));
			const cores = await page.locator(seletor).evaluateAll((lista) => lista.map((elemento) => {
				let fundo = elemento;
				while (getComputedStyle(fundo).backgroundColor === "rgba(0, 0, 0, 0)") {
					fundo = fundo.parentElement;
				}
				return [getComputedStyle(elemento).color, getComputedStyle(fundo).backgroundColor];
			}));
			return cores.map(([texto, fundo]) => calcularContraste(texto, fundo));
		};

		const antes = await medir("naoAcessivel");
		const depois = await medir("acessivel");
		expect(antes).toHaveLength(3);
		antes.forEach((razao) => expect(razao).toBeLessThan(4.5));
		depois.forEach((razao) => expect(razao).toBeGreaterThanOrEqual(4.5));
	});

	test(`F5 e F6 em ${pagina}: teclado e foco visível`, async ({ page }) => {
		await page.goto(endereco("naoAcessivel", pagina));
		const antes = await percorrerComTab(page);
		expect(antes.some((parada) => parada.texto === "Contato")).toBe(false);
		expect(antes.some((parada) => parada.id === "botao-enviar")).toBe(false);
		antes.forEach((parada) => expect(parada.contorno).toBe(0));

		await page.goto(endereco("acessivel", pagina));
		const depois = await percorrerComTab(page);
		expect(depois.some((parada) => parada.texto === "Contato")).toBe(true);
		depois.forEach((parada) => expect(parada.contorno).toBeGreaterThanOrEqual(2));
	});

	test(`F7 em ${pagina}: títulos`, async ({ page }) => {
		await page.goto(endereco("naoAcessivel", pagina));
		const visuais = await page.locator(".titulo-1, .titulo-2, .titulo-3").count();
		expect(visuais).toBeGreaterThan(0);
		await expect(page.locator("h1, h2, h3, h4, h5, h6, [role=heading]")).toHaveCount(0);

		await page.goto(endereco("acessivel", pagina));
		const niveis = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll(
			(lista) => lista.map((titulo) => Number(titulo.tagName[1]))
		);
		expect(niveis).toHaveLength(visuais);
		expect(niveis.filter((nivel) => nivel === 1)).toHaveLength(1);
		niveis.forEach((nivel, i) => expect(nivel - (niveis[i - 1] ?? 0)).toBeLessThanOrEqual(1));
	});

	test(`F9 em ${pagina}: ignorar blocos`, async ({ page }) => {
		await page.goto(endereco("naoAcessivel", pagina));
		await expect(page.locator("main, nav, header, footer, [role], a[href^='#']")).toHaveCount(0);

		await page.goto(endereco("acessivel", pagina));
		await page.keyboard.press("Tab");
		await expect(page.locator(".pular")).toBeFocused();
		await expect(page.locator(".pular")).toBeInViewport();
		await page.keyboard.press("Enter");
		await expect(page.locator("#conteudo")).toBeFocused();
	});
}

test("F4: nome acessível dos campos", async ({ page }) => {
	const esperados = { nome: "Nome", email: "E-mail", assunto: "Assunto", mensagem: "Mensagem" };

	for (const [id, rotulo] of Object.entries(esperados)) {
		await page.goto(endereco("naoAcessivel", "contato"));
		expect(await obterNomeAcessivel(page, `#${id}`)).toBe("");
		await page.goto(endereco("acessivel", "contato"));
		expect(await obterNomeAcessivel(page, `#${id}`)).toBe(rotulo);
	}
});

test("F5: Enter em um campo não envia o formulário da versão não acessível", async ({ page }) => {
	await page.goto(endereco("naoAcessivel", "contato"));
	await preencherFormulario(page);
	await page.locator("#email").press("Enter");
	await expect(page.locator("#mensagem-status")).toBeEmpty();
});

for (const tecla of ["Enter", "Space"]) {
	test(`F5: a versão acessível envia o formulário com ${tecla}`, async ({ page }) => {
		await page.goto(endereco("acessivel", "contato"));
		await preencherFormulario(page);
		await page.locator("#mensagem").focus();
		await page.keyboard.press("Tab");
		await expect(page.locator("#botao-enviar")).toBeFocused();
		await page.keyboard.press(tecla);
		await expect(page.locator("#mensagem-status")).toContainText("Nenhum dado foi enviado");
	});
}

for (const { pagina, seletor } of obterFalha("F8").elementos) {
	test(`F8 em ${pagina}: propósito dos links`, async ({ page }) => {
		await page.goto(endereco("naoAcessivel", pagina));
		for (const link of await page.locator(seletor).all()) {
			await expect(link).toHaveText("Clique aqui");
			// O link não pode estar em um contexto determinável por software.
			expect(await link.evaluate((elemento) => elemento.closest("p, li, td, th"))).toBeNull();
		}

		await page.goto(endereco("acessivel", pagina));
		for (const link of await page.locator(seletor).all()) {
			await expect(link).not.toHaveText(/clique aqui|saiba mais/i);
		}
	});
}

test("F10: cabeçalhos da tabela", async ({ page }) => {
	await page.goto(endereco("naoAcessivel", "dados"));
	await expect(page.locator("th, caption, thead, [scope], [headers]")).toHaveCount(0);

	await page.goto(endereco("acessivel", "dados"));
	await expect(page.locator("caption")).toHaveCount(1);
	await expect(page.locator("th[scope=col]")).toHaveCount(5);
	await expect(page.locator("th[scope=row]")).toHaveCount(5);
});

test("F11: mensagens de status", async ({ page }) => {
	const situacao = (seletor) => page.locator(seletor).evaluate((elemento) => {
		const regiao = elemento.closest("[role=status], [role=alert], [aria-live], output");
		return { viva: Boolean(regiao), visivel: getComputedStyle(elemento).display !== "none" };
	});

	await page.goto(endereco("naoAcessivel", "contato"));
	expect((await situacao("#mensagem-status")).viva).toBe(false);

	await page.goto(endereco("acessivel", "contato"));
	// A região precisa existir na árvore de acessibilidade antes da mudança.
	expect(await situacao("#mensagem-status")).toEqual({ viva: true, visivel: true });

	await page.locator("#botao-enviar").click();
	await expect(page.locator("#nome")).toBeFocused();
	await expect(page.locator("#nome")).toHaveAttribute("aria-invalid", "true");
	await expect(page.locator("#nome")).toHaveAccessibleDescription("Informe o seu nome.");
});
