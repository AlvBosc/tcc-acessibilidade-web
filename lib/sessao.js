/*
 * Configuração comum das auditorias.
 *
 * Uma "sessão" reúne as auditorias feitas em sequência, no mesmo ambiente. Cada
 * ferramenta grava em data/raw/<ferramenta>/<sessão>/ e nunca altera sessões
 * anteriores.
 */

import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { RAIZ, caminho, criarIdSessao } from "./arquivos.js";
import { iniciarServidorLivre } from "./servidor.js";

export const VIEWPORT = { width: 1350, height: 940 };

/* Porta preferida. Se estiver ocupada, o servidor usa outra. */
const PORTA_AUDITORIA = 4173;

export function obterIdSessao() {
	return process.env.TCC_SESSAO ?? criarIdSessao();
}

/**
 * Endereço do protótipo auditado. Por padrão, inicia um servidor local.
 * Defina TCC_BASE_URL para auditar a versão publicada no GitHub Pages.
 */
export async function prepararEnderecoBase() {
	if (process.env.TCC_BASE_URL) {
		const base = process.env.TCC_BASE_URL.replace(/\/?$/, "/");
		return { base, encerrar: () => {} };
	}

	return iniciarServidorLivre({ raiz: RAIZ, porta: PORTA_AUDITORIA });
}

export function obterUrl(pagina, base) {
	return pagina.url ?? new URL(pagina.caminho, base).href;
}

/** Resumo SHA-256 do código dos protótipos, para ligar o resultado ao código avaliado. */
export async function calcularHashPrototipos() {
	const raiz = caminho("prototypes");
	const entradas = await readdir(raiz, { recursive: true, withFileTypes: true });
	const arquivos = entradas
		.filter((entrada) => entrada.isFile())
		.map((entrada) => path.join(entrada.parentPath, entrada.name))
		.map((arquivo) => path.relative(raiz, arquivo).split(path.sep).join("/"))
		.sort();
	const resumo = createHash("sha256");

	for (const arquivo of arquivos) {
		const texto = await readFile(path.join(raiz, arquivo), "utf8");
		resumo.update(`${arquivo}\n${texto.replaceAll("\r\n", "\n")}\n`);
	}

	return resumo.digest("hex");
}

export async function descreverAmbiente() {
	return {
		sistema: `${os.type()} ${os.release()}`,
		node: process.version,
		viewport: VIEWPORT,
		hashPrototipos: await calcularHashPrototipos()
	};
}
