/* Resultados da extensão WAVE: transcrição, totais, ligação com as falhas e comparação. */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { consolidar } from "../../lib/consolidacao.js";
import { ESTADOS } from "../../lib/indicadores.js";
import { CATEGORIAS_WAVE, calcularDeteccoesWave, conferirPaginaWave, listarSemDetalhamento } from "../../lib/wave.js";

const raiz = new URL("../../", import.meta.url);
const ler = (arquivo) => JSON.parse(readFileSync(new URL(arquivo, raiz), "utf8"));
const catalogos = Object.fromEntries(
	["paginas", "falhas", "criterios"].map((nome) => [nome, ler(`data/catalog/${nome}.json`)])
);
const catalogo = ler("data/catalog/wave.json");
const transcricao = ler("reports/wave/resultados-wave.json");
const sessao = ler("data/processed/wave/sessao.json");
const coleta = ler("data/processed/coleta.json");
const resultado = consolidar({ catalogos, coleta });
const { wave } = resultado;

/* Valores informados pelo pesquisador: seis categorias e AIM Score. */
const ESPERADOS = {
	"prot-nao-acessivel-index": [3, 3, 3, 1, 0, 0, 6.4],
	"prot-nao-acessivel-sobre": [3, 3, 4, 1, 0, 0, 6.3],
	"prot-nao-acessivel-dados": [1, 3, 4, 1, 0, 0, 7.5],
	"prot-nao-acessivel-contato": [4, 3, 4, 1, 0, 0, 6.3],
	"prot-acessivel-index": [0, 0, 2, 4, 10, 6, 10],
	"prot-acessivel-sobre": [0, 0, 1, 4, 11, 6, 10],
	"prot-acessivel-dados": [0, 0, 1, 2, 19, 5, 10],
	"prot-acessivel-contato": [0, 0, 1, 6, 7, 10, 10],
	"bad-antes": [37, 2, 35, 5, 3, 0, 3.2],
	"bad-depois": [0, 0, 7, 17, 14, 0, 9.8]
};

const CONJUNTOS = {
	"prototipo-antes": [11, 12, 15, 4, 0, 0, 6.625],
	"prototipo-depois": [0, 0, 5, 16, 47, 27, 10],
	"todas-antes": [48, 14, 50, 9, 3, 0, 5.94],
	"todas-depois": [0, 0, 12, 33, 61, 27, 9.96]
};

const lerCategorias = (item) => CATEGORIAS_WAVE.map(({ id }) => item[id]);
const clonar = (valor) => JSON.parse(JSON.stringify(valor));
const contarTipo = (filtro, ...tipos) => wave.detalhes
	.filter((item) => filtro(item) && tipos.includes(item.tipo))
	.reduce((total, item) => total + item.quantidade, 0);

test("as dez páginas têm os valores informados, e os subtotais conferem", () => {
	assert.equal(sessao.execucoes.length, 10);
	for (const { pagina, arquivoJson } of sessao.execucoes) {
		const dados = ler(arquivoJson);
		assert.deepEqual([...lerCategorias(dados.resumo), dados.aimScore], ESPERADOS[pagina], pagina);
		assert.deepEqual(conferirPaginaWave(dados, catalogo.tipos), [], pagina);
		assert.deepEqual(dados.semDetalhamento, [], pagina);
	}
});

test("cada captura existe, está intacta e pertence a uma só página", () => {
	const capturas = transcricao.paginas.flatMap((item) => item.capturas);
	const arquivos = readdirSync(new URL("reports/wave/screenshots/", raiz)).filter((nome) => nome.endsWith(".png"));

	assert.deepEqual(capturas.map((item) => item.arquivo.split("/").at(-1)).sort(), arquivos.sort());
	for (const { arquivo, sha256 } of capturas) {
		assert.equal(createHash("sha256").update(readFileSync(new URL(arquivo, raiz))).digest("hex"), sha256, arquivo);
	}
});

test("a conferência recusa subtotal divergente, tipo desconhecido e total inválido", () => {
	const alterar = (mudar) => {
		const pagina = clonar(transcricao.paginas[0]);
		mudar(pagina);
		return conferirPaginaWave(pagina, catalogo.tipos);
	};

	assert.match(alterar((pagina) => { pagina.resumo.errors = 4; })[0], /Errors: o resumo informa 4 e os subtipos somam 3/);
	assert.match(alterar((pagina) => { pagina.detalhes.errors[0].tipo = "Inexistente"; })[0], /não está no catálogo/);
	assert.match(alterar((pagina) => { pagina.resumo.alerts = null; })[0], /total inválido/);
	assert.match(alterar((pagina) => { pagina.aimScore = 11; })[0], /AIM Score inválido/);
	assert.match(alterar((pagina) => { pagina.capturas = []; })[0], /nenhuma captura/);
	assert.match(alterar((pagina) => { delete pagina.detalhes.features; })[0], /informe os subtipos ou null/);
});

test("subtipo não documentado: o total é preservado e a ausência é identificada", () => {
	const pagina = clonar(transcricao.paginas[0]);
	pagina.detalhes.features = null;
	assert.deepEqual(conferirPaginaWave(pagina, catalogo.tipos), []);
	assert.deepEqual(listarSemDetalhamento(pagina.detalhes), ["Features"]);

	const alterada = clonar(coleta);
	const avaliacao = alterada.avaliacoes.find((item) => item.ferramenta === "wave" && item.pagina === pagina.pagina);
	avaliacao.detalhes.features = null;
	avaliacao.semDetalhamento = ["Features"];
	const { wave: semSubtipo } = consolidar({ catalogos, coleta: alterada });
	assert.equal(semSubtipo.conjuntos.at(-1).features, 42);
	assert.equal(semSubtipo.semDetalhamento.length, 1);
	assert.ok(semSubtipo.detalhes.some((item) => item.tipo === null && item.quantidade === 1));
});

test("nenhum metadado ausente das capturas foi preenchido", () => {
	for (const avaliacao of coleta.avaliacoes.filter((item) => item.ferramenta === "wave")) {
		assert.equal(avaliacao.versaoFerramenta, null);
		assert.equal(avaliacao.navegador, null);
		assert.equal(avaliacao.dataHora, "2026-12-04");
		assert.doesNotMatch(JSON.stringify(avaliacao), /seletor|selector|fingerprint/);
	}
});

test("totais e médias por conjunto", () => {
	for (const [id, valores] of Object.entries(CONJUNTOS)) {
		const conjunto = wave.conjuntos.find((item) => item.id === id);
		assert.deepEqual([...lerCategorias(conjunto), conjunto.aimMedio], valores, id);
	}
	assert.deepEqual(lerCategorias(wave.conjuntos.at(-1)), [48, 14, 62, 42, 64, 27]);
});

test("comparação geral: 62 para 0, 50 para 12 e AIM de 5,94 para 9,96", () => {
	const obter = (medida) => wave.comparacoes.filter((item) => item.medida === medida).at(-1);
	const resumir = (medida) => [obter(medida).antes, obter(medida).depois, obter(medida).reducao];

	assert.deepEqual(resumir("Errors + Contrast Errors"), [62, 0, 100]);
	assert.deepEqual(resumir("Alerts"), [50, 12, 76]);
	// Recursos, estrutura, ARIA e AIM Score não têm redução: não são violações.
	assert.deepEqual(resumir("Features"), [9, 33, null]);
	assert.deepEqual(resumir("Structural Elements"), [3, 61, null]);
	assert.deepEqual(resumir("ARIA"), [0, 27, null]);
	assert.deepEqual(resumir("AIM Score (média)"), [5.94, 9.96, null]);
});

test("matriz: cobertura estrita 3/11 e ampliada 4/11, com alertas à parte", () => {
	const estado = (id) => resultado.matriz.find((linha) => linha.falha === id).ferramentas.wave;
	const cobertura = resultado.coberturas.find((item) => item.ferramenta === "wave");

	for (const id of ["F1", "F2", "F3"]) {
		assert.equal(estado(id).estado, ESTADOS.detectada, id);
	}
	assert.deepEqual([estado("F4").estado, estado("F4").apontados, estado("F4").total, estado("F4").alertas], [ESTADOS.parcial, 3, 4, 1]);
	for (const id of ["F7", "F8", "F9", "F10"]) {
		assert.equal(estado(id).estado, ESTADOS.inconclusiva, id);
	}
	for (const id of ["F5", "F6", "F11"]) {
		assert.equal(estado(id).estado, ESTADOS.naoSinalizada, id);
	}
	assert.deepEqual([cobertura.detectadas, cobertura.parciais, cobertura.denominador], [3, 1, 11]);
	assert.equal(cobertura.percentual.toFixed(1), "27.3");
	assert.equal(cobertura.percentualComParciais.toFixed(1), "36.4");
});

test("a classificação do catálogo é coerente com o cálculo", () => {
	const esperado = {
		"Detecção completa": ESTADOS.detectada,
		"Três erros e um alerta": ESTADOS.parcial,
		"Alerta geral de estrutura de títulos": ESTADOS.inconclusiva,
		"Apontamento inconclusivo": ESTADOS.inconclusiva,
		"Alerta associado a evidência estrutural complementar": ESTADOS.inconclusiva,
		"Não sinalizada": ESTADOS.naoSinalizada
	};
	assert.equal(wave.falhas.length, 11);
	for (const item of wave.falhas) {
		assert.equal(item.estado, esperado[item.situacao], item.falha);
		// O tipo precisa se referir a um critério da falha, como nas outras ferramentas.
		const falha = catalogos.falhas.falhas.find(({ id }) => id === item.falha);
		for (const tipo of [...item.erros, ...item.alertas]) {
			assert.ok(catalogo.tipos[tipo].criterios.some(
				(criterio) => [falha.criterioPrincipal, ...falha.criteriosSecundarios].includes(criterio)
			), `${item.falha}: ${tipo}`);
		}
	}
});

test("os resultados do W3C não alteram a matriz nem a cobertura", () => {
	const alterada = clonar(coleta);
	for (const item of alterada.avaliacoes.filter(({ ferramenta, pagina }) => ferramenta === "wave" && pagina.startsWith("bad-"))) {
		item.errors = 999;
		item.detalhes.errors = [{ tipo: "Missing form label", quantidade: 999 }];
	}
	const outro = consolidar({ catalogos, coleta: alterada });
	assert.deepEqual(outro.matriz, resultado.matriz);
	assert.deepEqual(outro.coberturas, resultado.coberturas);
});

test("mais erros do que elementos catalogados interrompe a ligação por quantidade", () => {
	const detalhes = { errors: [{ tipo: "Missing alternative text", quantidade: 3 }], contrastErrors: [], alerts: [] };
	assert.throws(() => calcularDeteccoesWave(detalhes, { F1: 2 }, catalogo.falhas), /não é segura/);
});

test("evidências estruturais do protótipo acessível", () => {
	const corrigido = (item) => item.origem === "prototipo" && item.versao === "acessivel";
	assert.equal(contarTipo(corrigido, "Heading level 1", "Heading level 2", "Heading level 3"), 15);
	assert.equal(contarTipo(corrigido, "Form label"), 4);
	assert.deepEqual(
		["Data table", "Table caption", "Column header cell", "Row header cell"].map((tipo) => contarTipo(corrigido, tipo)),
		[1, 1, 5, 5]
	);
});

test("alertas: todos são listados como a ferramenta os registrou, com a falha relacionada", () => {
	assert.equal(wave.alertas.reduce((total, item) => total + item.total, 0), 62);
	const relacionar = (tipo) => wave.alertas.find((item) => item.tipo === tipo).falha;
	assert.deepEqual(
		["Select missing label", "No heading structure", "Redundant link", "No page regions", "Layout table"].map(relacionar),
		["F4", "F7", "F8", "F9", "F10"]
	);
	// Todo alerta do protótipo não acessível se relaciona com uma falha do catálogo.
	for (const item of wave.alertas.filter(({ prototipoAntes }) => prototipoAntes > 0)) {
		assert.ok(item.falha, item.tipo);
	}
});

test("a inclusão do WAVE preserva os resultados das outras ferramentas", () => {
	const semWave = consolidar({
		catalogos,
		coleta: { ...coleta, avaliacoes: coleta.avaliacoes.filter((item) => item.ferramenta !== "wave") }
	});
	assert.equal(semWave.wave, null);
	assert.equal(semWave.matriz[0].ferramentas.wave.estado, ESTADOS.pendente);
	assert.deepEqual(semWave.axeDevtools, resultado.axeDevtools);
	assert.deepEqual(semWave.axeDevtoolsComplementar.coberturas, resultado.axeDevtoolsComplementar.coberturas);
	assert.equal(resultado.axeDevtools.grupos.at(-1).totalIssues, 78);
	assert.equal(resultado.axeDevtoolsComplementar.grupos.at(-1).totalIssues, 82);
	for (const id of ["lighthouse", "axe", "axe-devtools"]) {
		const obter = (lista) => lista.find((item) => item.ferramenta === id);
		assert.deepEqual(obter(semWave.coberturas), obter(resultado.coberturas), id);
	}
});

test("comparação geral: cada ferramenta mantém a própria unidade", () => {
	assert.deepEqual(
		resultado.comparacaoFerramentas.map((item) => [item.ferramenta, item.antes, item.depois]),
		[["lighthouse", 18, 0], ["axe", 68, 0], ["axe-devtools", 78, 0], ["wave", 62, 0]]
	);
	assert.equal(new Set(resultado.comparacaoFerramentas.map((item) => item.unidade)).size, 4);
});
