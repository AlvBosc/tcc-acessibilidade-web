/* Valores esperados calculados à mão. */

import assert from "node:assert/strict";
import { test } from "node:test";
import {
	ESTADOS, calcularCobertura, calcularConcordancia, calcularMediana,
	calcularReducao, calcularVariacao, classificarDeteccao, contarPor
} from "../../lib/indicadores.js";
import { calcularContraste, ehTextoGrande, lerCor, obterLimite } from "../../lib/contraste.js";

test("mediana de três execuções, em qualquer ordem", () => {
	assert.equal(calcularMediana([90, 70, 80]), 80);
	assert.equal(calcularMediana([100, 9, 80]), 80);
	assert.equal(calcularMediana([0, 0, 50]), 0);
});

test("mediana exige três execuções válidas e não troca ausência por zero", () => {
	assert.equal(calcularMediana([90, 80]), null);
	assert.equal(calcularMediana([90, null, 80]), null);
	assert.equal(calcularMediana([]), null);
});

test("variação é uma diferença em pontos", () => {
	assert.equal(calcularVariacao(61, 100), 39);
	assert.equal(calcularVariacao(null, 100), null);
});

test("redução percentual", () => {
	assert.equal(calcularReducao(8, 2), 75);
	assert.equal(calcularReducao(4, 0), 100);
	assert.equal(calcularReducao(4, 6), -50);
});

test("redução não se aplica a denominador zero nem a dado ausente", () => {
	assert.equal(calcularReducao(0, 0), null);
	assert.equal(calcularReducao(null, 0), null);
	assert.equal(calcularReducao(3, undefined), null);
});

test("classificação da detecção", () => {
	assert.equal(classificarDeteccao(0, 4), ESTADOS.naoSinalizada);
	assert.equal(classificarDeteccao(0, 4, 2), ESTADOS.inconclusiva);
	assert.equal(classificarDeteccao(2, 4), ESTADOS.parcial);
	assert.equal(classificarDeteccao(4, 4), ESTADOS.detectada);
	// Três erros e um alerta continuam sendo uma detecção parcial.
	assert.equal(classificarDeteccao(3, 4, 1), ESTADOS.parcial);
});

test("cobertura: o denominador é o catálogo inteiro, e alertas não contam", () => {
	const { detectada, parcial, inconclusiva, naoSinalizada } = ESTADOS;
	const cobertura = calcularCobertura([
		detectada, detectada, detectada, detectada, parcial, inconclusiva, inconclusiva, naoSinalizada, naoSinalizada, naoSinalizada
	]);

	assert.deepEqual(cobertura, {
		detectadas: 4, parciais: 1, inconclusivas: 2, naoSinalizadas: 3, pendentes: 0,
		denominador: 10, percentual: 40, percentualComParciais: 50
	});
});

test("cobertura com coleta ausente fica pendente, e não menor nem zero", () => {
	const cobertura = calcularCobertura([ESTADOS.detectada, ESTADOS.pendente]);
	assert.equal(cobertura.denominador, 2);
	assert.equal(cobertura.percentual, null);
	assert.equal(cobertura.percentualComParciais, null);
	assert.equal(calcularCobertura([]).percentual, null);
});

test("concordância só considera falhas avaliadas pelas duas ferramentas", () => {
	const { detectada, naoSinalizada, pendente } = ESTADOS;
	const resultado = calcularConcordancia(
		[detectada, naoSinalizada, detectada, pendente],
		[detectada, naoSinalizada, naoSinalizada, detectada]
	);
	assert.equal(resultado.iguais, 2);
	assert.equal(resultado.total, 3);
});

test("contagem por categoria", () => {
	assert.deepEqual(contarPor(["A", "AA", "A", null], (item) => item), { A: 2, AA: 1, "Não classificado": 1 });
});

test("contraste: valores de referência", () => {
	assert.equal(calcularContraste("#000000", "#ffffff"), 21);
	assert.equal(calcularContraste("#ffffff", "#ffffff"), 1);
	// #767676 é o cinza mais claro aprovado em fundo branco; #777777 é reprovado.
	assert.ok(calcularContraste("#767676", "#ffffff") >= 4.5);
	assert.ok(calcularContraste("#777777", "#ffffff") < 4.5);
});

test("contraste: formatos de cor e limites", () => {
	assert.deepEqual(lerCor("rgb(29, 79, 128)"), [29, 79, 128]);
	assert.throws(() => lerCor("rgba(0, 0, 0, 0.5)"));
	assert.equal(ehTextoGrande(24, 400), true);
	assert.equal(ehTextoGrande(18.4, 700), false);
	assert.equal(obterLimite(16, 700), 4.5);
	assert.equal(obterLimite(19, 700), 3);
});
