/* Relatório HTML legível de uma auditoria com axe-core. */

import { criarDocumento, criarTabela, escapar } from "./html.js";

const CATEGORIAS = [
	["violations", "Violações (violations)"],
	["incomplete", "Exigem revisão (incomplete)"],
	["passes", "Aprovadas (passes)"],
	["inapplicable", "Não aplicáveis (inapplicable)"]
];

function detalharRegra(regra) {
	const elementos = regra.nodes.map((no) => `<li>
<p><code>${escapar(no.target.join(" "))}</code></p>
<p>${escapar(no.failureSummary)}</p>
</li>`).join("\n");

	return `<h3>${escapar(regra.id)} (${regra.nodes.length} elementos)</h3>
<p>${escapar(regra.help)}. <a href="${escapar(regra.helpUrl)}">Documentação da regra ${escapar(regra.id)}</a></p>
<ul>
${elementos}
</ul>`;
}

export function gerarRelatorioAxe(pagina, resultado) {
	const resumo = criarTabela(
		"Regras por categoria",
		["Categoria", "Regras", "Elementos"],
		CATEGORIAS.map(([chave, nome]) => [
			nome,
			resultado[chave].length,
			resultado[chave].reduce((total, regra) => total + regra.nodes.length, 0)
		])
	);
	const secoes = CATEGORIAS.slice(0, 2).map(([chave, nome]) => `<h2>${nome}</h2>
${resultado[chave].map(detalharRegra).join("\n") || "<p>Nenhum registro.</p>"}`).join("\n");

	return criarDocumento(`axe-core: ${pagina.nome}`, `<p>Endereço: ${escapar(resultado.url)}</p>
<p>Data: ${escapar(resultado.timestamp)}. axe-core ${escapar(resultado.testEngine.version)}.</p>
<p>Relatório gerado a partir do resultado do axe-core. Não é um relatório da extensão axe DevTools.</p>
${resumo}
${secoes}`);
}
