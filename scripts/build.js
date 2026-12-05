/*
 * Monta a pasta dist para o GitHub Pages: npm run build
 * Copia só os arquivos públicos. O PDF do TCC, os textos acadêmicos, os dados
 * brutos e os relatórios originais ficam de fora.
 *
 * Use "npm run build -- --sem-dashboard" para publicar só os protótipos.
 */

import { cp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { caminho, gravarTexto, relativo } from "../lib/arquivos.js";

const DESTINO = caminho("dist");
const COM_DASHBOARD = !process.argv.includes("--sem-dashboard");
const PUBLICOS = ["prototypes", "site"];
const DO_DASHBOARD = [
	"dashboard",
	"data/catalog",
	"data/processed/coleta.json",
	"lib/consolidacao.js",
	"lib/csv.js",
	"lib/formato.js",
	"lib/graficos.js",
	"lib/html.js",
	"lib/indicadores.js",
	"lib/limitacoes.js",
	"lib/normalizacao.js",
	"lib/relatorio.js",
	"lib/tabelas-wave.js",
	"lib/tabelas.js",
	"lib/wave.js"
];

/* Conteúdo que não pode ser publicado. */
const PROIBIDOS = [
	[/[A-Za-z]:\\+Users/i, "caminho local do computador"],
	[/[\w.+-]+@(?!example\.com|exemplo\.com)[\w-]+\.[\w.]+/, "endereço de e-mail"]
];

async function conferirPublicacao() {
	const entradas = await readdir(DESTINO, { recursive: true, withFileTypes: true });
	const problemas = [];

	for (const entrada of entradas.filter((item) => item.isFile())) {
		const arquivo = path.join(entrada.parentPath, entrada.name);

		if (/\.pdf$/i.test(arquivo)) {
			problemas.push(`${relativo(arquivo)}: PDF`);
			continue;
		}

		const texto = await readFile(arquivo, "utf8");
		for (const [padrao, descricao] of PROIBIDOS) {
			const trecho = padrao.exec(texto);
			if (trecho) {
				problemas.push(`${relativo(arquivo)}: ${descricao} (${trecho[0]})`);
			}
		}
	}

	return problemas;
}

await rm(DESTINO, { recursive: true, force: true });

for (const item of [...PUBLICOS, ...(COM_DASHBOARD ? DO_DASHBOARD : [])]) {
	await cp(caminho(item), path.join(DESTINO, item), { recursive: true });
}

if (!COM_DASHBOARD) {
	const pagina = path.join(DESTINO, "site/index.html");
	const texto = await readFile(pagina, "utf8");
	await writeFile(pagina, texto.replace(/\t*<!-- INICIO-DASHBOARD -->[\s\S]*<!-- FIM-DASHBOARD -->\n\n/, ""));
}

// O endereço principal do site leva à página de apresentação.
await gravarTexto(path.join(DESTINO, "index.html"), `<!DOCTYPE html>
<html lang="pt-BR">
	<head>
		<meta charset="utf-8">
		<meta http-equiv="refresh" content="0; url=site/">
		<title>Avaliação de Acessibilidade em Aplicações Web</title>
	</head>
	<body>
		<p>
			<a href="site/">
				Ir para a apresentação do projeto
			</a>
		</p>
	</body>
</html>
`);
await gravarTexto(path.join(DESTINO, ".nojekyll"), "");

const problemas = await conferirPublicacao();

if (problemas.length > 0) {
	console.error(`A publicação contém itens proibidos:\n${problemas.join("\n")}`);
	process.exitCode = 1;
} else {
	console.log(`Publicação montada em ${relativo(DESTINO)} (${COM_DASHBOARD ? "com" : "sem"} dashboard).`);
}
