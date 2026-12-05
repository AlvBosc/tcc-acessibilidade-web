import { defineConfig } from "@playwright/test";
import { RAIZ } from "./lib/arquivos.js";
import { iniciarServidorLivre } from "./lib/servidor.js";

/*
 * Cada execução usa uma porta livre, para que duas suítes simultâneas não disputem o
 * mesmo endereço. O valor fica no ambiente porque os processos de teste releem este arquivo.
 */
if (!process.env.TCC_PORTA_TESTES) {
	const reserva = await iniciarServidorLivre({ raiz: RAIZ });
	process.env.TCC_PORTA_TESTES = String(reserva.porta);
	await reserva.encerrar();
}

const PORTA = process.env.TCC_PORTA_TESTES;

export default defineConfig({
	testDir: "tests/playwright",
	fullyParallel: true,
	workers: 4,
	reporter: [["list"]],
	use: {
		// Usa o Google Chrome instalado, o mesmo navegador das auditorias.
		channel: "chrome",
		baseURL: `http://127.0.0.1:${PORTA}`,
		viewport: { width: 1350, height: 940 },
		locale: "pt-BR"
	},
	projects: [
		{ name: "funcional", testDir: "tests/playwright/funcional" },
		{ name: "acessibilidade", testDir: "tests/playwright/acessibilidade" }
	],
	webServer: {
		command: "node scripts/serve.js",
		env: { PORT: PORTA },
		url: `http://127.0.0.1:${PORTA}/prototypes/accessible/index.html`,
		reuseExistingServer: false
	}
});
