/*
 * Executa, na mesma sessão, todas as coletas que têm automação: npm run audit:all
 * WAVE e axe DevTools são extensões do navegador e têm importação própria.
 */

import { spawnSync } from "node:child_process";
import { RAIZ, criarIdSessao } from "../lib/arquivos.js";

const ETAPAS = [
	["Disponibilidade das páginas", "scripts/check-urls.js"],
	["Relatórios oficiais da BAD", "scripts/collect-bad-reports.js"],
	["Controle experimental", "scripts/check-control.js"],
	["Contraste", "scripts/check-contrast.js"],
	["axe-core", "scripts/audit-axe.js"],
	["Lighthouse", "scripts/audit-lighthouse.js"],
	["Processamento", "scripts/process-results.js"]
];

const sessao = criarIdSessao();
const falhas = [];

console.log(`Sessão de coleta: ${sessao}`);

for (const [nome, script] of ETAPAS) {
	console.log(`\n=== ${nome} ===`);
	const processo = spawnSync(process.execPath, [script], {
		cwd: RAIZ,
		env: { ...process.env, TCC_SESSAO: sessao },
		stdio: "inherit"
	});

	if (processo.status !== 0) {
		falhas.push(nome);
	}
}

console.log("\nWAVE e axe DevTools não são executados por script. Use os comandos import:wave e import:axe-devtools.");

if (falhas.length > 0) {
	console.error(`Etapas com erro ou execução inválida: ${falhas.join(", ")}.`);
	process.exitCode = 1;
}
