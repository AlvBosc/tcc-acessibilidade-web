/* CSV com ponto e vírgula, separador usado pelo Excel em português. */

function protegerCelula(valor) {
	const texto = String(valor ?? "");
	return /[";\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

export function gerarCsv(colunas, linhas) {
	const conteudo = [colunas, ...linhas].map((linha) => linha.map(protegerCelula).join(";")).join("\r\n");
	// O BOM faz o Excel reconhecer os acentos.
	return `﻿${conteudo}\r\n`;
}
