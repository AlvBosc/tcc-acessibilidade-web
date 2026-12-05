/* Catálogos, normalização, CSV e consolidação. */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { consolidar } from "../../lib/consolidacao.js";
import { gerarCsv } from "../../lib/csv.js";
import { separarLista } from "../../lib/formato.js";
import { ESTADOS } from "../../lib/indicadores.js";
import { extrairCriterios } from "../../lib/normalizacao.js";

const ler = (arquivo) => JSON.parse(readFileSync(new URL(`../../data/catalog/${arquivo}.json`, import.meta.url), "utf8"));
const catalogos = Object.fromEntries(
	["paginas", "falhas", "criterios"].map((nome) => [nome, ler(nome)])
);

const COLETA_VAZIA = {
	geradoEm: "2026-01-01T00:00:00Z", avisos: [], sessoes: {}, disponibilidade: [],
	relatoriosBad: [], contraste: [], controle: null, avaliacoes: []
};

test("etiquetas do axe viram critérios da WCAG", () => {
	assert.deepEqual(extrairCriterios(["wcag2aa", "wcag143", "wcag1410", "cat.color"]), ["1.4.3", "1.4.10"]);
});

test("catálogo: 11 falhas com critérios existentes e elementos em páginas válidas", () => {
	const criterios = new Set(catalogos.criterios.criterios.map((item) => item.id));
	assert.deepEqual(
		catalogos.falhas.falhas.map((falha) => falha.id),
		Array.from({ length: 11 }, (_, i) => `F${i + 1}`)
	);
	for (const falha of catalogos.falhas.falhas) {
		[falha.criterioPrincipal, ...falha.criteriosSecundarios].forEach((id) => assert.ok(criterios.has(id)));
		falha.elementos.forEach((item) => assert.match(item.pagina, /^(index|sobre|dados|contato)$/));
	}
});

test("CSV: separador, aspas, quebra de linha, zero e célula vazia", () => {
	const csv = gerarCsv(["a", "b"], [["x;y", 'diz "oi"\nfim'], [null, 0]]);
	assert.equal(csv, '\uFEFFa;b\r\n"x;y";"diz ""oi""\nfim"\r\n;0\r\n');
});

test("listas gravadas em texto são separadas", () => {
	assert.deepEqual(separarLista("F1;F2, F3"), ["F1", "F2", "F3"]);
	assert.deepEqual(separarLista(null), []);
});

test("sem coleta, os resultados ficam pendentes, e não zerados", () => {
	const resultado = consolidar({ catalogos, coleta: COLETA_VAZIA });
	assert.equal(resultado.paginas[0].lighthouse.mediana, null);
	assert.equal(resultado.comparacoes[0].metricas[0].antes, null);
	assert.equal(resultado.matriz[0].ferramentas.lighthouse.estado, ESTADOS.pendente);
	assert.equal(resultado.coberturas[0].percentual, null);
});

test("a falha só é classificada quando todas as suas páginas foram avaliadas", () => {
	const criar = (pagina, apontados) => ({
		ferramenta: "axe", pagina, valida: true, ocorrencias: [], evidencias: { json: `${pagina}.json` },
		deteccoes: { F1: { apontados, total: 2, inconclusivos: 0, regras: [] } }
	});
	const paginas = [...new Set(catalogos.falhas.falhas[0].elementos.map((item) => item.pagina))];
	const avaliar = (avaliacoes) => consolidar({
		catalogos: { ...catalogos, falhas: { ...catalogos.falhas, falhas: [catalogos.falhas.falhas[0]] } },
		coleta: { ...COLETA_VAZIA, avaliacoes }
	}).matriz[0].ferramentas.axe.estado;
	const todas = paginas.map((pagina) => criar(`prot-nao-acessivel-${pagina}`, 2));

	assert.ok(paginas.length > 1);
	assert.equal(avaliar(todas), ESTADOS.detectada);
	assert.equal(avaliar(todas.slice(1)), ESTADOS.pendente);
	assert.equal(avaliar([criar(`prot-nao-acessivel-${paginas[0]}`, 0), ...todas.slice(1)]), ESTADOS.parcial);
});
