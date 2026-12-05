/*
 * Auditoria de acessibilidade com Lighthouse: npm run audit:lighthouse
 * Faz três execuções por página, cada uma com um perfil novo do Chrome, sem
 * cache, cookies ou extensões.
 */

import { chromium } from "@playwright/test";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";
import { caminho, carregarCatalogos, gravarBruto, relativo } from "../lib/arquivos.js";
import { marcarElementos } from "../lib/marcacao.js";
import { VIEWPORT, descreverAmbiente, obterIdSessao, obterUrl, prepararEnderecoBase } from "../lib/sessao.js";

const EXECUCOES = 3;

const CONFIGURACAO = {
	extends: "lighthouse:default",
	settings: {
		onlyCategories: ["accessibility"],
		locale: "pt",
		formFactor: "desktop",
		screenEmulation: {
			mobile: false,
			width: VIEWPORT.width,
			height: VIEWPORT.height,
			deviceScaleFactor: 1,
			disabled: false
		},
		throttlingMethod: "provided"
	}
};

async function obterVersaoNavegador(porta) {
	const resposta = await fetch(`http://127.0.0.1:${porta}/json/version`);
	return (await resposta.json()).Browser;
}

async function executarLighthouse(url) {
	const chrome = await chromeLauncher.launch({
		chromeFlags: ["--headless=new", "--no-first-run", "--disable-extensions"]
	});

	try {
		const navegador = await obterVersaoNavegador(chrome.port);
		const resultado = await lighthouse(
			url,
			{ port: chrome.port, output: ["json", "html"], logLevel: "error" },
			CONFIGURACAO
		);
		return { navegador, lhr: resultado.lhr, json: resultado.report[0], html: resultado.report[1] };
	} finally {
		try {
			chrome.kill();
		} catch (erro) {
			console.warn(`  Aviso ao encerrar o Chrome: ${erro.message}`);
		}
	}
}

/** Motivo da invalidade, ou null quando a execução é válida. */
function obterMotivoInvalidade(lhr) {
	if (lhr.runtimeError) {
		return `${lhr.runtimeError.code}: ${lhr.runtimeError.message}`;
	}
	return typeof lhr.categories.accessibility?.score === "number" ? null : "Pontuação ausente no relatório";
}

function listarElementos(lhr) {
	return Object.values(lhr.audits).flatMap((auditoria) => (auditoria.details?.items ?? [])
		.filter((item) => item.node?.path)
		.map((item) => ({
			regra: auditoria.id,
			tipo: auditoria.score === 0 ? "reprovada" : auditoria.scoreDisplayMode,
			caminho: item.node.path,
			seletor: item.node.selector
		})));
}

async function auditarPagina(contexto, pagina, execucao) {
	const { sessao, base, falhas, navegadorMarcacao } = contexto;
	const url = obterUrl(pagina, base);
	const registro = { pagina: pagina.id, execucao, url, dataHora: new Date().toISOString() };
	const nome = `${pagina.id}/execucao-${execucao}`;

	try {
		const { navegador, lhr, json, html } = await executarLighthouse(url);
		const arquivoJson = caminho("data/raw/lighthouse", sessao, `${nome}.json`);
		const arquivoHtml = caminho("reports/lighthouse", sessao, `${nome}.html`);

		await gravarBruto(arquivoJson, json);
		await gravarBruto(arquivoHtml, html);

		const motivo = obterMotivoInvalidade(lhr);
		Object.assign(registro, {
			navegador,
			versaoFerramenta: lhr.lighthouseVersion,
			arquivoJson: relativo(arquivoJson),
			arquivoHtml: relativo(arquivoHtml)
		});

		if (motivo) {
			return { ...registro, valida: false, motivo };
		}

		const aba = await navegadorMarcacao.newPage({ viewport: VIEWPORT });
		await aba.goto(url, { waitUntil: "load" });
		const marcacao = await marcarElementos(aba, pagina, falhas, listarElementos(lhr));
		await aba.close();

		return { ...registro, valida: true, motivo: null, marcacao };
	} catch (erro) {
		// Uma execução que falhou fica inválida; nunca recebe pontuação zero.
		return { ...registro, valida: false, motivo: erro.message };
	}
}

const { paginas, falhas } = await carregarCatalogos();
const sessao = obterIdSessao();
const { base, encerrar } = await prepararEnderecoBase();
const navegadorMarcacao = await chromium.launch({ channel: "chrome" });
const contexto = { sessao, base, falhas: falhas.falhas, navegadorMarcacao };
const execucoes = [];

for (const pagina of paginas.paginas) {
	for (let execucao = 1; execucao <= EXECUCOES; execucao += 1) {
		const registro = await auditarPagina(contexto, pagina, execucao);
		execucoes.push(registro);
		console.log(`${registro.valida ? "válida  " : "INVÁLIDA"} ${pagina.id} (${execucao}/${EXECUCOES}) ${registro.motivo ?? ""}`);
	}
}

await navegadorMarcacao.close();
await encerrar();

const arquivo = caminho("data/raw/lighthouse", sessao, "sessao.json");
await gravarBruto(arquivo, {
	sessao,
	ferramenta: "lighthouse",
	modo: "Lighthouse via API Node.js, Chrome sem interface e perfil novo por execução",
	configuracao: CONFIGURACAO,
	ambiente: await descreverAmbiente(),
	execucoes
});

console.log(`\nRegistro: ${relativo(arquivo)}`);
process.exitCode = execucoes.every((item) => item.valida) ? 0 : 1;
