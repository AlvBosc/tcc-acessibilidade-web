/*
 * Importa os resultados da extensão WAVE: npm run import:wave
 *
 * O WAVE não exporta relatório. A evidência primária são as capturas de
 * reports/wave/screenshots, transcritas em reports/wave/resultados-wave.json. O
 * script não executa análise: ele confere as capturas e os subtotais, conta os
 * elementos do catálogo nas páginas com falhas e grava os dados padronizados em
 * data/processed/wave.
 */

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { caminho, carregarCatalogos, gravarJson, lerJson, relativo } from "../lib/arquivos.js";
import { marcarElementos, obterSeletores } from "../lib/marcacao.js";
import { VIEWPORT, calcularHashPrototipos, obterUrl } from "../lib/sessao.js";
import { iniciarServidorLivre } from "../lib/servidor.js";
import { conferirPaginaWave, listarSemDetalhamento } from "../lib/wave.js";

const ORIGEM = "reports/wave/resultados-wave.json";
const PASTA_CAPTURAS = "reports/wave/screenshots";
const DESTINO = caminho("data/processed/wave");

const { paginas, falhas } = await carregarCatalogos();
const { tipos } = await lerJson(caminho("data/catalog/wave.json"));
const transcricao = await lerJson(caminho(ORIGEM));

/* ---------- Conferência ---------- */

async function conferirCaptura({ arquivo, sha256 }) {
	if (!existsSync(caminho(arquivo))) {
		return [`captura ausente: ${arquivo}`];
	}
	const atual = createHash("sha256").update(await readFile(caminho(arquivo))).digest("hex");
	return atual === sha256 ? [] : [`captura alterada depois da transcrição: ${arquivo}`];
}

const problemas = [];
const transcritas = transcricao.paginas.map((item) => item.pagina);

for (const { id } of paginas.paginas) {
	const vezes = transcritas.filter((item) => item === id).length;
	if (vezes !== 1) {
		problemas.push(`${id}: esperada uma transcrição, encontradas ${vezes}`);
	}
}

for (const item of transcricao.paginas) {
	if (!paginas.paginas.some((pagina) => pagina.id === item.pagina)) {
		problemas.push(`${item.pagina}: página fora do catálogo`);
	}
	const erros = conferirPaginaWave(item, tipos);
	for (const captura of item.capturas ?? []) {
		erros.push(...await conferirCaptura(captura));
	}
	problemas.push(...erros.map((erro) => `${item.pagina}: ${erro}`));
}

const citadas = transcricao.paginas.flatMap((item) => item.capturas.map((captura) => captura.arquivo));

for (const nome of (await readdir(caminho(PASTA_CAPTURAS))).filter((arquivo) => /\.png$/i.test(arquivo))) {
	if (citadas.filter((arquivo) => arquivo === `${PASTA_CAPTURAS}/${nome}`).length !== 1) {
		problemas.push(`a captura ${nome} deve estar ligada a uma única página`);
	}
}

if (problemas.length > 0) {
	throw new Error(`A transcrição do WAVE tem problemas:\n${problemas.join("\n")}`);
}

/* ---------- Gravação ---------- */

const servidor = await iniciarServidorLivre({ raiz: caminho(".") });
const navegador = await chromium.launch({ channel: "chrome" });
const execucoes = [];

for (const pagina of paginas.paginas) {
	const { capturas, ...dados } = transcricao.paginas.find((item) => item.pagina === pagina.id);
	let elementosPorFalha = {};

	// Só as páginas com falhas são abertas, para contar os elementos catalogados.
	if (obterSeletores(pagina, falhas.falhas).length > 0) {
		const aba = await navegador.newPage({ viewport: VIEWPORT, locale: "pt-BR" });
		const resposta = await aba.goto(obterUrl(pagina, servidor.base), { waitUntil: "load" });
		if (!resposta.ok()) {
			throw new Error(`${pagina.id}: HTTP ${resposta.status()}`);
		}
		({ elementosPorFalha } = await marcarElementos(aba, pagina, falhas.falhas, []));
		await aba.close();
	}

	const arquivo = caminho("data/processed/wave", `${pagina.id}.json`);
	await gravarJson(arquivo, {
		...dados,
		data: transcricao.coleta.data,
		semDetalhamento: listarSemDetalhamento(dados.detalhes),
		capturas
	});
	execucoes.push({
		pagina: pagina.id,
		execucao: 1,
		// Só a data é conhecida. O horário da análise não aparece nas capturas.
		dataHora: transcricao.coleta.data,
		versaoFerramenta: null,
		arquivoJson: relativo(arquivo),
		valida: true,
		motivo: null,
		elementosPorFalha
	});

	const { errors, contrastErrors, alerts } = dados.resumo;
	console.log(`${pagina.id}: ${errors} erros, ${contrastErrors} de contraste e ${alerts} alertas`);
}

await navegador.close();
await servidor.encerrar();

await gravarJson(`${DESTINO}/sessao.json`, {
	sessao: transcricao.coleta.data,
	ferramenta: "WAVE",
	modo: "Extensão do navegador operada pelo pesquisador. Valores transcritos das capturas, sem nova análise.",
	coleta: transcricao.coleta,
	naoInformado: transcricao.naoInformado,
	origem: {
		arquivo: ORIGEM,
		sha256: createHash("sha256").update(await readFile(caminho(ORIGEM))).digest("hex")
	},
	importadoEm: new Date().toISOString(),
	// Código dos protótipos no momento da importação.
	ambiente: { hashPrototipos: await calcularHashPrototipos() },
	execucoes
});

console.log(`\n${execucoes.length} páginas e ${citadas.length} capturas conferidas em ${relativo(DESTINO)}.`);
