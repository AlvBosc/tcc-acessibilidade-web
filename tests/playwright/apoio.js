/* Funções compartilhadas pelos testes dos protótipos. */

import { readFileSync } from "node:fs";

export const VERSOES = {
	naoAcessivel: "/prototypes/non-accessible",
	acessivel: "/prototypes/accessible"
};

export const PAGINAS = ["index", "sobre", "dados", "contato"];

export const CATALOGO = JSON.parse(
	readFileSync(new URL("../../data/catalog/falhas.json", import.meta.url), "utf8")
);

export function obterFalha(id) {
	return CATALOGO.falhas.find((falha) => falha.id === id);
}

export function endereco(versao, pagina) {
	return `${VERSOES[versao]}/${pagina}.html`;
}

/** Reúne erros de JavaScript e recursos que não carregaram. */
export function monitorarErros(pagina) {
	const erros = [];

	pagina.on("pageerror", (erro) => erros.push(erro.message));
	pagina.on("response", (resposta) => {
		if (resposta.status() >= 400) {
			erros.push(`${resposta.status()} ${resposta.url()}`);
		}
	});

	return erros;
}

export async function preencherFormulario(pagina) {
	await pagina.locator("#nome").fill("Pessoa de Teste");
	await pagina.locator("#email").fill("teste@example.com");
	await pagina.locator("#assunto").selectOption("duvida");
	await pagina.locator("#mensagem").fill("Mensagem de teste.");
}
