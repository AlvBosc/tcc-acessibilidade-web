/*
 * Coleta os relatórios oficiais da Before and After Demonstration (W3C/WAI):
 * npm run audit:bad-reports
 *
 * Os relatórios avaliam a WCAG 2.0 e servem como referência complementar. O
 * arquivo guarda apenas os dados extraídos, o endereço e o resumo do original.
 */

import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";
import { caminho, carregarCatalogos, gravarBruto, relativo } from "../lib/arquivos.js";
import { obterIdSessao } from "../lib/sessao.js";

const TOTAL_CRITERIOS_WCAG20 = 61;

function extrairCriterios(aba) {
	return aba.locator("tr.criterion").evaluateAll((linhas) => linhas.map((linha) => {
		const celulas = [...linha.children].map((celula) => celula.textContent.trim().replace(/\s+/g, " "));
		const avaliacao = linha.nextElementSibling;
		const temAvaliacao = avaliacao?.classList.contains("evaluation");

		return {
			id: celulas[1],
			nome: celulas[2],
			nivel: /\(Level (A{1,3})\)/.exec(celulas[3])?.[1] ?? null,
			resultado: celulas[4],
			observacoes: temAvaliacao
				? [...avaliacao.querySelectorAll("li")].map((item) => item.textContent.trim().replace(/\s+/g, " "))
				: []
		};
	}));
}

const { paginas } = await carregarCatalogos();
const sessao = obterIdSessao();
const navegador = await chromium.launch({ channel: "chrome" });
const relatorios = [];

for (const pagina of paginas.paginas.filter((item) => item.relatorioOficial)) {
	const aba = await navegador.newPage();
	const resposta = await aba.goto(pagina.relatorioOficial);

	if (!resposta.ok()) {
		throw new Error(`Relatório indisponível (HTTP ${resposta.status()}): ${pagina.relatorioOficial}`);
	}

	const criterios = await extrairCriterios(aba);
	const incompletos = criterios.filter((item) => !item.nivel || !/^(Pass|Fail)$/.test(item.resultado));

	if (criterios.length !== TOTAL_CRITERIOS_WCAG20 || incompletos.length > 0) {
		throw new Error(`Estrutura inesperada em ${pagina.relatorioOficial}: revise a extração.`);
	}

	relatorios.push({
		pagina: pagina.id,
		titulo: await aba.title(),
		url: pagina.relatorioOficial,
		acessadoEm: new Date().toISOString(),
		sha256: createHash("sha256").update(await resposta.body()).digest("hex"),
		norma: "WCAG 2.0",
		criterios
	});

	const reprovados = criterios.filter((item) => item.resultado === "Fail");
	console.log(`${pagina.id}: ${criterios.length} critérios, ${reprovados.length} reprovados no relatório oficial`);
	await aba.close();
}

await navegador.close();

const arquivo = caminho("data/raw/bad-relatorios", `${sessao}.json`);
await gravarBruto(arquivo, {
	sessao,
	fonte: "W3C Web Accessibility Initiative (WAI). Before and After Demonstration.",
	relatorios
});
console.log(`\nRegistro: ${relativo(arquivo)}`);
