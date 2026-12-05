/* Servidor HTTP estático mínimo, sem dependências externas. */

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const TIPOS = {
	".html": "text/html; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".csv": "text/csv; charset=utf-8",
	".svg": "image/svg+xml",
	".png": "image/png",
	".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
};

async function localizarArquivo(raiz, caminhoUrl) {
	const arquivo = path.resolve(raiz, `.${caminhoUrl}`);

	// Impede acesso a arquivos fora da pasta servida.
	if (arquivo !== raiz && !arquivo.startsWith(raiz + path.sep)) {
		return null;
	}

	const informacoes = await stat(arquivo);
	return informacoes.isDirectory() ? path.join(arquivo, "index.html") : arquivo;
}

async function responder(requisicao, resposta, raiz, prefixo) {
	try {
		const { pathname } = new URL(requisicao.url, "http://localhost");
		const caminhoUrl = decodeURIComponent(pathname);

		if (!caminhoUrl.startsWith(prefixo)) {
			throw new Error("fora do prefixo");
		}

		const arquivo = await localizarArquivo(raiz, `/${caminhoUrl.slice(prefixo.length)}`);
		const conteudo = await readFile(arquivo);
		const tipo = TIPOS[path.extname(arquivo).toLowerCase()] ?? "application/octet-stream";

		resposta.writeHead(200, { "Content-Type": tipo, "Cache-Control": "no-store" });
		resposta.end(conteudo);
	} catch {
		resposta.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
		resposta.end("Arquivo não encontrado.");
	}
}

/**
 * Inicia o servidor somente na máquina local.
 * O prefixo permite simular o subcaminho usado pelo GitHub Pages.
 */
export function iniciarServidor({ raiz, porta, prefixo = "/" }) {
	const servidor = createServer((requisicao, resposta) => {
		responder(requisicao, resposta, path.resolve(raiz), prefixo);
	});

	return new Promise((resolver, rejeitar) => {
		servidor.once("error", rejeitar);
		servidor.listen(porta, "127.0.0.1", () => resolver(servidor));
	});
}

/**
 * Inicia o servidor na porta preferida ou, se ela estiver ocupada, em uma porta livre
 * escolhida pelo sistema. Assim, auditorias, importações e testes podem ser executados
 * com o npm run dev aberto ou ao mesmo tempo, sem usar o servidor de outro processo.
 */
export async function iniciarServidorLivre({ porta = 0, prefixo = "/", raiz }) {
	const servidor = await iniciarServidor({ raiz, porta, prefixo }).catch((erro) => {
		if (erro.code !== "EADDRINUSE") {
			throw erro;
		}
		return iniciarServidor({ raiz, porta: 0, prefixo });
	});

	return {
		base: `http://127.0.0.1:${servidor.address().port}${prefixo}`,
		porta: servidor.address().port,
		encerrar: () => new Promise((resolver) => {
			servidor.close(resolver);
			servidor.closeAllConnections();
		})
	};
}
