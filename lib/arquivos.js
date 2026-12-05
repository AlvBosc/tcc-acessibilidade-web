/* Funções de leitura e gravação usadas pelos scripts. */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function caminho(...partes) {
	return path.join(RAIZ, ...partes);
}

/** Caminho relativo à raiz, com barras normais, para registro nos dados. */
export function relativo(caminhoAbsoluto) {
	return path.relative(RAIZ, caminhoAbsoluto).split(path.sep).join("/");
}

export async function lerJson(caminhoArquivo) {
	const texto = await readFile(caminhoArquivo, "utf8");
	return JSON.parse(texto.replace(/^﻿/, ""));
}

export async function gravarTexto(caminhoArquivo, texto, opcoes = {}) {
	await mkdir(path.dirname(caminhoArquivo), { recursive: true });
	await writeFile(caminhoArquivo, texto, opcoes);
}

export async function gravarJson(caminhoArquivo, dados, opcoes = {}) {
	await gravarTexto(caminhoArquivo, `${JSON.stringify(dados, null, "\t")}\n`, opcoes);
}

/** Grava um dado bruto. Falha se o arquivo já existir, para nunca sobrescrever. */
export async function gravarBruto(caminhoArquivo, conteudo) {
	const texto = typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo, null, "\t");
	await gravarTexto(caminhoArquivo, texto, { flag: "wx" });
}

/** Identificador de sessão no formato 2026-12-02T14-30-00 (horário local). */
export function criarIdSessao(data = new Date()) {
	const local = new Date(data.getTime() - data.getTimezoneOffset() * 60000);
	return local.toISOString().slice(0, 19).replaceAll(":", "-");
}

export async function carregarCatalogos() {
	const [paginas, falhas, criterios] = await Promise.all([
		lerJson(caminho("data/catalog/paginas.json")),
		lerJson(caminho("data/catalog/falhas.json")),
		lerJson(caminho("data/catalog/criterios.json"))
	]);

	return { paginas, falhas, criterios };
}
