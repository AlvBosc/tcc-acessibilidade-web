/* Auxiliares para relatórios HTML estáticos. */

const ENTIDADES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapar(valor) {
	return String(valor ?? "").replace(/[&<>"']/g, (caractere) => ENTIDADES[caractere]);
}

export function criarTabela(legenda, colunas, linhas) {
	const cabecalho = colunas.map((coluna) => `<th scope="col">${escapar(coluna)}</th>`).join("\n");
	const corpo = linhas.map((linha) => {
		const [primeira, ...demais] = linha;
		const celulas = demais.map((celula) => `<td>${escapar(celula)}</td>`).join("\n");
		return `<tr>\n<th scope="row">${escapar(primeira)}</th>\n${celulas}\n</tr>`;
	}).join("\n");

	return `<div class="rolagem" role="region" tabindex="0" aria-label="${escapar(legenda)}">
<table>
<caption>${escapar(legenda)}</caption>
<thead>
<tr>
${cabecalho}
</tr>
</thead>
<tbody>
${corpo}
</tbody>
</table>
</div>`;
}

export function criarDocumento(titulo, corpo) {
	return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(titulo)}</title>
<style>
body { margin: 0 auto; max-width: 75rem; padding: 1.5rem; color: #1f2d3d; font: 1rem/1.55 "Segoe UI", Arial, sans-serif; }
h1, h2, h3, caption { color: #16324f; }
.rolagem { overflow-x: auto; margin: 1rem 0 2rem; }
table { border-collapse: collapse; width: 100%; }
caption { padding: 0.5rem 0; font-weight: 700; text-align: left; }
th, td { padding: 0.5rem; border: 1px solid #b9c9d8; text-align: left; vertical-align: top; }
thead th { background: #1d4f80; color: #ffffff; }
code { overflow-wrap: anywhere; }
</style>
</head>
<body>
<main>
<h1>${escapar(titulo)}</h1>
${corpo}
</main>
</body>
</html>
`;
}
