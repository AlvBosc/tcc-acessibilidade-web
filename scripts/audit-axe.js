/*
 * Auditoria com axe-core integrado ao Playwright: npm run audit:axe
 * Não equivale ao uso da extensão axe DevTools, que tem registro próprio.
 */

import { AxeBuilder } from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { caminho, carregarCatalogos, gravarBruto, relativo } from "../lib/arquivos.js";
import { marcarElementos } from "../lib/marcacao.js";
import { gerarRelatorioAxe } from "../lib/relatorio-axe.js";
import { VIEWPORT, descreverAmbiente, obterIdSessao, obterUrl, prepararEnderecoBase } from "../lib/sessao.js";

/* Critérios A e AA da WCAG 2.1, incluindo os que vieram da versão 2.0. */
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

function listarElementos(resultado) {
	return ["violations", "incomplete"].flatMap((tipo) => resultado[tipo].flatMap(
		(regra) => regra.nodes.map((no) => ({
			regra: regra.id,
			tipo,
			// Elementos em iframes têm mais de um alvo e são localizados pelo primeiro.
			seletor: [no.target[0]].flat()[0]
		}))
	));
}

async function auditarPagina({ navegador, sessao, base, falhas }, pagina) {
	const url = obterUrl(pagina, base);
	const registro = { pagina: pagina.id, execucao: 1, url, dataHora: new Date().toISOString() };
	const contexto = await navegador.newContext({ viewport: VIEWPORT, locale: "pt-BR" });

	try {
		const aba = await contexto.newPage();
		const resposta = await aba.goto(url, { waitUntil: "load" });

		if (!resposta.ok()) {
			throw new Error(`HTTP ${resposta.status()}`);
		}

		const arquivoCaptura = caminho("reports/screenshots", sessao, `${pagina.id}.png`);
		await aba.screenshot({ path: arquivoCaptura, fullPage: true });

		const resultado = await new AxeBuilder({ page: aba }).withTags(ETIQUETAS).analyze();
		const arquivoJson = caminho("data/raw/axe", sessao, `${pagina.id}.json`);
		const arquivoHtml = caminho("reports/axe", sessao, `${pagina.id}.html`);

		await gravarBruto(arquivoJson, resultado);
		await gravarBruto(arquivoHtml, gerarRelatorioAxe(pagina, resultado));

		return {
			...registro,
			navegador: `Chrome/${navegador.version()}`,
			versaoFerramenta: resultado.testEngine.version,
			arquivoJson: relativo(arquivoJson),
			arquivoHtml: relativo(arquivoHtml),
			arquivoCaptura: relativo(arquivoCaptura),
			valida: true,
			motivo: null,
			marcacao: await marcarElementos(aba, pagina, falhas, listarElementos(resultado))
		};
	} catch (erro) {
		return { ...registro, valida: false, motivo: erro.message };
	} finally {
		await contexto.close();
	}
}

const { paginas, falhas } = await carregarCatalogos();
const sessao = obterIdSessao();
const { base, encerrar } = await prepararEnderecoBase();
const navegador = await chromium.launch({ channel: "chrome" });
const execucoes = [];

for (const pagina of paginas.paginas) {
	const registro = await auditarPagina({ navegador, sessao, base, falhas: falhas.falhas }, pagina);
	execucoes.push(registro);
	console.log(`${registro.valida ? "válida  " : "INVÁLIDA"} ${pagina.id} ${registro.motivo ?? ""}`);
}

await navegador.close();
await encerrar();

const arquivo = caminho("data/raw/axe", sessao, "sessao.json");
await gravarBruto(arquivo, {
	sessao,
	ferramenta: "axe-core",
	modo: "axe-core via @axe-core/playwright, contexto novo por página",
	configuracao: { etiquetas: ETIQUETAS, regrasExperimentais: false },
	ambiente: await descreverAmbiente(),
	execucoes
});

console.log(`\nRegistro: ${relativo(arquivo)}`);
process.exitCode = execucoes.every((item) => item.valida) ? 0 : 1;
