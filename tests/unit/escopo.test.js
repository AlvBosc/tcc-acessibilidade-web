/*
 * Escopo exclusivamente automatizado: resultados preservados, originais intactos e
 * nenhuma dependência de verificações manuais nas saídas e no código.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";
import { FERRAMENTAS, consolidar } from "../../lib/consolidacao.js";
import { ESTADOS } from "../../lib/indicadores.js";
import { LIMITACOES } from "../../lib/limitacoes.js";
import { gerarTabelas } from "../../lib/tabelas.js";

const raiz = new URL("../../", import.meta.url);
const lerTexto = (arquivo) => readFileSync(new URL(arquivo, raiz), "utf8");
const ler = (arquivo) => JSON.parse(lerTexto(arquivo));
const existe = (arquivo) => existsSync(new URL(arquivo, raiz));
const catalogos = Object.fromEntries(
	["paginas", "falhas", "criterios"].map((nome) => [nome, ler(`data/catalog/${nome}.json`)])
);
const resultado = consolidar({ catalogos, coleta: ler("data/processed/coleta.json") });

function listarArquivos(pasta) {
	return readdirSync(new URL(`${pasta}/`, raiz), { recursive: true })
		.map((nome) => `${pasta}/${nome.replaceAll("\\", "/")}`)
		.filter((nome) => statSync(new URL(nome, raiz)).isFile());
}

/* ---------- Preservação ---------- */

test("relatórios, evidências e protótipos são idênticos aos da versão 1.3.0", () => {
	const { arquivos } = ler("tests/referencia/integridade.json");
	const diferentes = Object.entries(arquivos).filter(([arquivo, esperado]) => {
		if (!existe(arquivo)) {
			return true;
		}
		const conteudo = readFileSync(new URL(arquivo, raiz));
		const normalizado = /\.(json|html|csv|md|txt|js|css|svg)$/.test(arquivo)
			// O Git pode trocar as quebras de linha no Windows sem mudar o conteúdo.
			// O horário da importação muda a cada execução e não faz parte do resultado.
			? Buffer.from(conteudo.toString("latin1").replaceAll("\r\n", "\n").replace(/^\t"importadoEm": .*\n/m, ""), "latin1")
			: conteudo;
		return createHash("sha256").update(normalizado).digest("hex") !== esperado;
	});
	assert.deepEqual(diferentes.map(([arquivo]) => arquivo), []);
});

test("resultados do Lighthouse e do axe-core preservados", () => {
	const obter = (id) => resultado.paginas.find((pagina) => pagina.id === id);
	const medianas = resultado.paginas.map((pagina) => [pagina.id, pagina.lighthouse.mediana]);

	assert.deepEqual(Object.fromEntries(medianas), {
		"bad-antes": 50,
		"bad-depois": 91,
		"prot-nao-acessivel-index": 61,
		"prot-nao-acessivel-sobre": 61,
		"prot-nao-acessivel-dados": 78,
		"prot-nao-acessivel-contato": 59,
		"prot-acessivel-index": 100,
		"prot-acessivel-sobre": 100,
		"prot-acessivel-dados": 100,
		"prot-acessivel-contato": 100
	});
	assert.equal(obter("bad-depois").axe.resumo.elementosAfetados, 0);
	assert.equal(resultado.indicadores.avaliacoesValidas, 60);
	assert.equal(resultado.indicadores.avaliacoesInvalidas, 0);
});

test("coberturas: completas ÷ 11 e completas mais parciais ÷ 11", () => {
	const esperadas = {
		lighthouse: [5, 5, "45.5", "45.5"], axe: [4, 4, "36.4", "36.4"],
		"axe-devtools": [4, 5, "36.4", "45.5"], wave: [3, 4, "27.3", "36.4"]
	};
	assert.equal(resultado.coberturas.length, 4);
	for (const item of resultado.coberturas) {
		assert.equal(item.denominador, 11);
		assert.equal(item.percentual, (item.detectadas / 11) * 100);
		assert.deepEqual([
			item.detectadas, item.detectadas + item.parciais, item.percentual.toFixed(1), item.percentualComParciais.toFixed(1)
		], esperadas[item.ferramenta], item.ferramenta);
		assert.equal(item.detectadas + item.parciais + item.inconclusivas + item.naoSinalizadas, 11);
	}
});

test("a conferência da implementação por testes do projeto não altera a cobertura", () => {
	const coleta = { ...ler("data/processed/coleta.json"), controle: null };
	assert.deepEqual(consolidar({ catalogos, coleta }).coberturas, resultado.coberturas);
});

test("resultado conjunto: cada falha em um só grupo", () => {
	const { completas, soParciais, soInconclusivas, naoSinalizadas } = resultado.sinalizacao;
	assert.deepEqual(completas, ["F1", "F2", "F3", "F4", "F10"]);
	assert.deepEqual(soParciais, ["F7"]);
	assert.deepEqual(soInconclusivas, ["F8", "F9"]);
	assert.deepEqual(naoSinalizadas, ["F5", "F6", "F11"]);
});

/* ---------- Ausência de dependência manual ---------- */

test("os componentes de verificação manual não existem na estrutura ativa", () => {
	for (const item of [
		"tests/manual", "reports/manual", "data/manual", "data/templates", "data/sample", "data/catalog/fichas.json",
		"data/processed/registros.json", "data/processed/csv/verificacoes-manuais.csv", "docs/roteiro-verificacoes-manuais.md",
		"dashboard/js/registro.js", "lib/registros.js"
	]) {
		assert.equal(existe(item), false, item);
	}
});

test("código, catálogos e resultados não citam fichas nem registros manuais", () => {
	const arquivos = ["lib", "scripts", "dashboard", "site", "data/catalog", "data/processed/csv"].flatMap(listarArquivos);
	const proibido = /\bNVDA\b|\bfichas?\b|verificaç(ão|ões) manua|registros? manua|confirmad[ao]s? manual|localStorage|lib\/registros|data\/manual/i;
	assert.deepEqual(arquivos.filter((arquivo) => proibido.test(lerTexto(arquivo))), []);
});

test("todas as importações de módulos existem", () => {
	for (const arquivo of ["lib", "scripts", "dashboard/js"].flatMap(listarArquivos)) {
		for (const [, destino] of lerTexto(arquivo).matchAll(/from "(\.[^"]+)"/g)) {
			assert.ok(existsSync(new URL(destino, new URL(arquivo, raiz))), `${arquivo}: ${destino}`);
		}
	}
});

test("todos os scripts têm sintaxe válida", () => {
	for (const arquivo of listarArquivos("scripts")) {
		const { status, stderr } = spawnSync(process.execPath, ["--check", fileURLToPath(new URL(arquivo, raiz))], { encoding: "utf8" });
		assert.equal(status, 0, stderr);
	}
});

test("a matriz usa só as quatro ferramentas e não tem pendências", () => {
	assert.deepEqual(FERRAMENTAS.map((item) => item.nome), ["Lighthouse", "WAVE", "axe-core", "axe DevTools"]);
	for (const linha of resultado.matriz) {
		assert.deepEqual(Object.keys(linha.ferramentas), FERRAMENTAS.map((item) => item.id));
		for (const { estado } of Object.values(linha.ferramentas)) {
			assert.ok(Object.values(ESTADOS).includes(estado) && estado !== ESTADOS.pendente, linha.falha);
		}
	}
	assert.ok(resultado.estadoColeta.every((item) => item.concluidas === item.previstas));
});

/* ---------- Saídas geradas ---------- */

test("tabelas: colunas completas e nenhum valor pendente ou inválido", () => {
	for (const { id, colunas, linhas } of gerarTabelas(resultado)) {
		assert.ok(linhas.length > 0, id);
		for (const linha of linhas) {
			assert.equal(linha.length, colunas.length, id);
			assert.ok(linha.every((valor) => valor !== undefined && !/^Pendente$|undefined|NaN/.test(String(valor))), `${id}: ${linha}`);
		}
	}
});

test("documentos gerados: matriz, coberturas e limitações, sem links quebrados", () => {
	const matriz = lerTexto("docs/matriz-deteccao.md");
	assert.match(matriz, /\| Lighthouse \| 5 \| 0 \| 1 \| 5 \| 11 \| 45,5% \| 45,5% \|/);
	assert.match(matriz, /\| WAVE \| 3 \| 1 \| 4 \| 3 \| 11 \| 27,3% \| 36,4% \|/);

	const relatorio = lerTexto("reports/comparison/relatorio-comparativo.html");
	for (const [tema] of LIMITACOES) {
		assert.ok(relatorio.includes(`<strong>${tema}.</strong>`), tema);
	}

	const documentos = [
		"README.md", "ENTREGA.md", "TASKS.md", "CHANGELOG.md", "CLAUDE.md",
		...["docs", "academic"].filter((pasta) => existe(`${pasta}/`)).flatMap(listarArquivos).filter((nome) => nome.endsWith(".md"))
	// Os documentos internos ficam fora do Git e não existem em um clone.
	].filter(existe);
	for (const documento of documentos) {
		for (const [, destino] of lerTexto(documento).matchAll(/\]\((?!https?:|#|mailto:)([^)#]+)/g)) {
			assert.ok(existsSync(new URL(destino, new URL(documento, raiz))), `${documento}: ${destino}`);
		}
	}
});

test("planilha: sem abas manuais, fórmulas com resultado e referências existentes", async () => {
	const atuais = readdirSync(new URL("reports/comparison/", raiz)).filter((nome) => /^planilha-tcc-.*\.xlsx$/.test(nome));
	assert.equal(atuais.length, 1);

	const planilha = new ExcelJS.Workbook();
	await planilha.xlsx.load(readFileSync(new URL(`reports/comparison/${atuais[0]}`, raiz)));
	const abas = planilha.worksheets.map((aba) => aba.name);
	assert.ok(abas.includes("Limitações"));
	assert.ok(!abas.some((nome) => /manua|ficha|pendente/i.test(nome)));

	let formulas = 0;
	for (const aba of planilha.worksheets) {
		aba.eachRow((linha) => linha.eachCell((celula) => {
			const { formula, text } = celula;
			assert.doesNotMatch(String(text), /NVDA|\bfichas?\b|verificaç(ão|ões) manua|#REF|#DIV|#N\/A|^Pendente$/i, `${aba.name}!${celula.address}`);
			if (formula) {
				formulas += 1;
				for (const [, nome] of formula.matchAll(/'([^']+)'!/g)) {
					assert.ok(abas.includes(nome), `${aba.name}!${celula.address}: ${nome}`);
				}
			}
		}));
	}
	assert.ok(formulas > 900);

	const cobertura = planilha.getWorksheet("Indicadores consolidados");
	resultado.coberturas.forEach((item, i) => {
		const linha = cobertura.getRow(i + 2);
		assert.equal(linha.getCell(1).value, item.nome);
		assert.equal(linha.getCell(8).result, item.percentual / 100);
		assert.equal(linha.getCell(9).result, item.percentualComParciais / 100);
	});
});
