/* Relatórios da extensão axe DevTools: privacidade, totais e ligação com as falhas. */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import {
	MARCA_REMOVIDO, conferirRelatorio, ehReteste, houveCaptura, localizarPaginaDoRelatorio, obterDimensoes, removerDadosPessoais
} from "../../lib/axe-devtools.js";
import { consolidar } from "../../lib/consolidacao.js";
import { formatarDataHora, obterDataLocal } from "../../lib/formato.js";
import { ESTADOS } from "../../lib/indicadores.js";
import { criarMapaCriterios, normalizarAxeDevtools, separarPorTipoDeRegra } from "../../lib/normalizacao.js";

const raiz = new URL("../../", import.meta.url);
const lerTexto = (arquivo) => readFileSync(new URL(arquivo, raiz), "utf8");
const ler = (arquivo) => JSON.parse(lerTexto(arquivo));
const catalogos = Object.fromEntries(
	["paginas", "falhas", "criterios"].map((nome) => [nome, ler(`data/catalog/${nome}.json`)])
);
const sessao = ler("data/processed/axe-devtools/sessao.json");

/* Valores conferidos pelo pesquisador no painel da extensão: [ocorrências, críticas, sérias]. */
const ESPERADOS = {
	"prot-nao-acessivel-index": [6, 2, 4],
	"prot-nao-acessivel-sobre": [10, 2, 8],
	"prot-nao-acessivel-dados": [6, 0, 6],
	"prot-nao-acessivel-contato": [10, 4, 6],
	"prot-acessivel-index": [0, 0, 0],
	"prot-acessivel-sobre": [0, 0, 0],
	"prot-acessivel-dados": [0, 0, 0],
	"prot-acessivel-contato": [0, 0, 0],
	"bad-antes": [46, 34, 12],
	"bad-depois": [0, 0, 0]
};

const criarItem = (extras) => ({
	ruleId: "image-alt", impact: "critical", needsReview: false, isAdvanced: false, selector: ["img"],
	help: "", helpUrl: "", summary: "", tags: ["wcag2a", "wcag111"], screenshotURL: "https://exemplo.com/1",
	foundBy: "pessoa@exemplo.com", remediation: { any: [] }, ...extras
});

const RELATORIO = {
	url: "http://127.0.0.1:4173/prototypes/accessible/", standard: "WCAG 2.1 AA",
	bestPracticesEnabled: false, experimentalEnabled: false,
	issueSummary: { critical: 1, serious: 1, moderate: 0, minor: 0, needsReview: 0 },
	failedRules: [{ name: "image-alt", count: 1 }, { name: "advanced/heading-markup", count: 1 }],
	testDetails: { createdBy: "pessoa@exemplo.com" },
	allIssues: [
		criarItem({}),
		criarItem({ ruleId: "advanced/heading-markup", impact: "serious", isAdvanced: true, tags: ["wcag131"] })
	]
};

test("os dez relatórios têm os totais conferidos pelo pesquisador", () => {
	assert.equal(sessao.execucoes.length, 10);
	for (const { pagina, arquivoJson, versaoFerramenta, versaoMotor } of sessao.execucoes) {
		const relatorio = ler(arquivoJson);
		const { critical, serious } = relatorio.issueSummary;
		assert.deepEqual([relatorio.allIssues.length, critical, serious], ESPERADOS[pagina], pagina);
		assert.deepEqual(conferirRelatorio(relatorio), []);
		assert.equal(versaoFerramenta, "4.141.0");
		assert.equal(versaoMotor, "4.13.0");
	}
});

test("as cópias publicáveis não têm e-mail nem endereço de captura", () => {
	const pasta = "data/processed/axe-devtools/";
	for (const nome of readdirSync(new URL(pasta, raiz))) {
		const texto = lerTexto(pasta + nome);
		assert.doesNotMatch(texto, /[\w.+-]+@[\w-]+\.\w/, nome);
		assert.doesNotMatch(texto, /axe\.deque\.com\/api/, nome);
	}
});

test("as cópias correspondem aos originais, que continuam intactos", (contexto) => {
	// Os originais ficam só na máquina do pesquisador, porque contêm o e-mail da conta.
	const todos = [...sessao.execucoes, ...sessao.retestes];
	if (!todos.every((item) => existsSync(new URL(item.original.arquivo, raiz)))) {
		contexto.skip("originais ausentes");
		return;
	}
	for (const { original, arquivoJson } of todos) {
		const texto = lerTexto(original.arquivo);
		// A extensão exporta em uma linha. Se o editor só indentou o arquivo, a forma
		// compacta reproduz o resumo da importação. Qualquer mudança de conteúdo falha.
		const resumos = [texto, JSON.stringify(JSON.parse(texto))].map(
			(conteudo) => createHash("sha256").update(conteudo).digest("hex")
		);
		assert.ok(resumos.includes(original.sha256), original.arquivo);
		assert.deepEqual(ler(arquivoJson), removerDadosPessoais(JSON.parse(texto)));
	}
});

test("a remoção de dados pessoais não altera o relatório recebido nem os resultados", () => {
	const copia = removerDadosPessoais(RELATORIO);
	assert.equal(copia.testDetails.createdBy, MARCA_REMOVIDO);
	assert.equal(copia.allIssues[0].foundBy, MARCA_REMOVIDO);
	assert.equal(copia.allIssues[0].ruleId, "image-alt");
	assert.equal(RELATORIO.testDetails.createdBy, "pessoa@exemplo.com");
	assert.equal(houveCaptura(copia), true);
});

test("relatório com total ou configuração divergente é recusado", () => {
	assert.deepEqual(conferirRelatorio(RELATORIO), []);
	assert.equal(conferirRelatorio({ ...RELATORIO, bestPracticesEnabled: true }).length, 1);
	assert.equal(conferirRelatorio({
		...RELATORIO, issueSummary: { ...RELATORIO.issueSummary, critical: 2 }
	}).length, 1);
});

test("a página é reconhecida sem index.html e com parâmetros na URL", () => {
	const localizar = (url) => localizarPaginaDoRelatorio(url, catalogos.paginas.paginas)?.id;
	assert.equal(localizar("http://127.0.0.1:4173/prototypes/accessible/"), "prot-acessivel-index");
	assert.equal(localizar("http://127.0.0.1:4173/prototypes/non-accessible/dados.html"), "prot-nao-acessivel-dados");
	assert.equal(localizar("https://www.w3.org/WAI/demos/bad/after/home.html?utm_source=x"), "bad-depois");
	assert.equal(localizar("https://example.com/"), undefined);
});

test("regras convencionais e avançadas são contadas em separado", () => {
	const { ocorrencias } = normalizarAxeDevtools(RELATORIO, criarMapaCriterios(catalogos.criterios));
	assert.deepEqual(separarPorTipoDeRegra(ocorrencias), {
		convencionais: { ocorrencias: 1, regras: ["image-alt"] },
		avancadas: { ocorrencias: 1, regras: ["advanced/heading-markup"] }
	});
});

test("sem ocorrências, dimensões e captura são desconhecidas, e não zero", () => {
	assert.equal(obterDimensoes({ allIssues: [] }), null);
	assert.equal(houveCaptura({ allIssues: [] }), null);
});

test("datas: UTC é exibido no horário de Brasília, e data sem hora não muda de dia", () => {
	assert.equal(obterDataLocal("2026-12-04T01:47:05.061Z"), "2026-12-03");
	assert.match(formatarDataHora("2026-12-04T01:47:05.061Z"), /^03\/12\/2026,? 22:47$/);
	assert.equal(formatarDataHora("2026-12-03"), "03/12/2026");
});

test("resultado processado: ocorrências, regras e falhas são medidas distintas", () => {
	const coleta = ler("data/processed/coleta.json");
	const { axeDevtools, matriz, coberturas } = consolidar({ catalogos, coleta });
	const [prototipo, corrigido, w3c, w3cCorrigido, total] = axeDevtools.grupos;

	assert.deepEqual([prototipo, corrigido, w3c, w3cCorrigido].map((item) => item.totalIssues), [32, 0, 46, 0]);
	assert.deepEqual([total.totalIssues, total.critical, total.serious], [78, 42, 36]);
	assert.equal(total.convencionais.ocorrencias + total.avancadas.ocorrencias, 78);
	assert.deepEqual(total.avancadas, { ocorrencias: 10, regras: ["advanced/heading-markup"] });
	assert.equal(total.regrasDistintas, 7);

	assert.deepEqual(axeDevtools.falhas.detectadas, ["F1", "F2", "F3", "F4"]);
	assert.deepEqual(axeDevtools.falhas.parciais, ["F7"]);

	// F7: 8 dos 15 títulos. O Início tem cinco títulos, e nenhum foi apontado.
	const f7 = matriz.find((item) => item.falha === "F7").ferramentas["axe-devtools"];
	assert.equal(f7.estado, ESTADOS.parcial);
	assert.deepEqual([f7.apontados, f7.total, f7.regras], [8, 15, ["advanced/heading-markup"]]);

	const cobertura = coberturas.find((item) => item.ferramenta === "axe-devtools");
	assert.equal(cobertura.denominador, 11);
	assert.equal(cobertura.percentualComParciais.toFixed(1), "45.5");
	assert.equal(cobertura.percentual.toFixed(1), "36.4");
});

test("reteste: reconhecido pelo nome e guardado fora da coleta original", () => {
	assert.equal(ehReteste("axe-devtools-prototipo-nao-acessivel-reteste.json"), true);
	assert.equal(ehReteste("axe-devtools-prototipo-nao-acessivel-inicio.json"), false);
	assert.deepEqual(sessao.retestes.map((item) => item.pagina), ["prot-nao-acessivel-index"]);
	assert.ok(sessao.execucoes.every((item) => !ehReteste(item.original.arquivo)));
});

test("cenário complementar: o reteste substitui o original, sem soma e sem alterar o principal", () => {
	const coleta = ler("data/processed/coleta.json");
	const resultado = consolidar({ catalogos, coleta });
	const semReteste = consolidar({ catalogos, coleta: { ...coleta, retestesAxeDevtools: [] } });
	const cenario = resultado.axeDevtoolsComplementar;
	const total = cenario.grupos.at(-1);

	// O resultado principal é idêntico com ou sem o reteste.
	assert.equal(semReteste.axeDevtoolsComplementar, null);
	for (const campo of ["axeDevtools", "matriz", "coberturas", "comparacoes", "ocorrencias", "indicadores"]) {
		assert.deepEqual(resultado[campo], semReteste[campo], campo);
	}

	assert.deepEqual([total.totalIssues, total.critical, total.serious], [82, 42, 40]);
	assert.deepEqual([total.convencionais.ocorrencias, total.avancadas.ocorrencias, total.regrasDistintas], [68, 14, 7]);

	const [f7] = cenario.falhasParciais;
	assert.equal(cenario.falhasParciais.length, 1);
	assert.deepEqual([f7.falha, f7.original.apontados, f7.complementar.apontados, f7.complementar.total], ["F7", 8, 12, 15]);
	assert.equal(f7.original.percentual.toFixed(1), "53.3");
	assert.equal(f7.complementar.percentual, 80);
	assert.equal(f7.complementar.estado, ESTADOS.parcial);

	for (const { estrita, ampliada } of Object.values(cenario.coberturas)) {
		assert.deepEqual([estrita.falhas, ampliada.falhas, estrita.total], [4, 5, 11]);
	}
});

test("reteste do Início: condições, títulos e ocorrências convencionais", () => {
	const coleta = ler("data/processed/coleta.json");
	const [{ original, reteste, convencionaisIguais }] = consolidar({ catalogos, coleta })
		.axeDevtoolsComplementar.retestes;

	assert.deepEqual([reteste.totalIssues, reteste.critical, reteste.serious, reteste.resumo.regrasVioladas], [10, 2, 8, 4]);
	assert.deepEqual([original.dimensoes.largura, reteste.dimensoes.largura], [1365, 967]);
	assert.deepEqual([original.captura, reteste.captura], [false, true]);
	assert.equal(convencionaisIguais, true);
	assert.match(formatarDataHora(reteste.dataHora), /^03\/12\/2026,? 23:54$/);
	assert.deepEqual(reteste.apontamentosAvancados.map((item) => [item.texto, item.confianca]), [
		["Serviços e informações para a população", 91],
		["Conteúdos em destaque", 95],
		["Quem somos", 83],
		["Atendimentos por serviço", 88]
	]);
});
