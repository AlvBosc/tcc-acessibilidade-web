/*
 * Controle experimental: npm run audit:control
 * Executa os testes do projeto que conferem, no código, as falhas previstas F1 a F11
 * na versão não acessível e as correções na acessível. Registra o resultado por
 * falha. Não é uma ferramenta do estudo nem uma comprovação independente.
 */

import { spawnSync } from "node:child_process";
import path from "node:path";
import { RAIZ, caminho, carregarCatalogos, gravarBruto, relativo } from "../lib/arquivos.js";
import { descreverAmbiente, obterIdSessao } from "../lib/sessao.js";

function listarTestes(grupo) {
	const proprios = (grupo.specs ?? []).map((item) => ({ titulo: item.title, aprovado: item.ok }));
	return [...proprios, ...(grupo.suites ?? []).flatMap(listarTestes)];
}

const playwright = path.join("node_modules", "@playwright", "test", "cli.js");
const processo = spawnSync(
	process.execPath,
	[playwright, "test", "falhas.spec.js", "--reporter=json"],
	{ cwd: RAIZ, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
);

if (!processo.stdout.trimStart().startsWith("{")) {
	throw new Error(`Os testes não foram executados: ${processo.stderr}`);
}

const relatorio = JSON.parse(processo.stdout);
const testes = relatorio.suites.flatMap(listarTestes);

// Sem testes executados, não há resultado. Um problema do ambiente não pode ser
// gravado como falha não confirmada.
if (relatorio.errors.length > 0 || testes.length === 0) {
	throw new Error(`Os testes não foram executados e nada foi registrado: ${relatorio.errors.map((item) => item.message).join(" ")}`);
}

const { falhas } = await carregarCatalogos();
const resultado = {};

for (const { id } of falhas.falhas) {
	// O título informa as falhas verificadas, como em "F5 e F6 em index".
	const daFalha = testes.filter((teste) => new RegExp(`\\b${id}\\b`).test(teste.titulo));
	const aprovada = daFalha.length > 0 && daFalha.every((teste) => teste.aprovado);

	resultado[id] = aprovada ? "confirmada" : "não confirmada";
	console.log(`${id}: ${resultado[id]} (${daFalha.length} testes)`);
}

const sessao = obterIdSessao();
const arquivo = caminho("data/raw/controle", sessao, "sessao.json");

await gravarBruto(arquivo, {
	sessao,
	ferramenta: "controle-playwright",
	modo: "Conferência automatizada da implementação das falhas e correções. Não é uma ferramenta de avaliação do estudo.",
	dataHora: new Date().toISOString(),
	ambiente: await descreverAmbiente(),
	falhas: resultado,
	testes
});

console.log(`\nRegistro: ${relativo(arquivo)}`);
process.exitCode = Object.values(resultado).every((item) => item === "confirmada") ? 0 : 1;
