/*
 * Cálculo de contraste dos protótipos: npm run audit:contrast
 * Usa as cores calculadas pelo navegador e a fórmula da WCAG. Só trata fundos
 * sólidos; textos sobre imagens e gradientes ficam registrados como não calculáveis.
 */

import { chromium } from "@playwright/test";
import { caminho, carregarCatalogos, gravarBruto, relativo } from "../lib/arquivos.js";
import { calcularContraste, ehTextoGrande, obterLimite, paraHexadecimal } from "../lib/contraste.js";
import { obterSeletores } from "../lib/marcacao.js";
import { VIEWPORT, descreverAmbiente, obterIdSessao, obterUrl, prepararEnderecoBase } from "../lib/sessao.js";

/** Reúne as combinações de cor, fundo, tamanho e peso dos textos visíveis. */
function coletarTextos(aba, seletorF3) {
	return aba.evaluate((seletor) => {
		const combinacoes = new Map();

		function obterFundo(elemento) {
			for (let atual = elemento; atual; atual = atual.parentElement) {
				const estilo = getComputedStyle(atual);
				if (estilo.backgroundImage !== "none") {
					return null;
				}
				if (estilo.backgroundColor !== "rgba(0, 0, 0, 0)") {
					return estilo.backgroundColor;
				}
			}
			return "rgb(255, 255, 255)";
		}

		for (const elemento of document.body.querySelectorAll("*")) {
			const temTexto = [...elemento.childNodes].some(
				(no) => no.nodeType === Node.TEXT_NODE && no.nodeValue.trim()
			);
			if (!temTexto || !elemento.checkVisibility() || elemento.tagName === "OPTION") {
				continue;
			}

			const estilo = getComputedStyle(elemento);
			const dados = {
				cor: estilo.color,
				fundo: obterFundo(elemento),
				tamanhoPx: parseFloat(estilo.fontSize),
				peso: Number(estilo.fontWeight),
				falhaF3: Boolean(seletor && elemento.matches(seletor))
			};
			const chave = JSON.stringify(dados);
			const item = combinacoes.get(chave) ?? {
				...dados,
				seletor: elemento.tagName.toLowerCase() + [...elemento.classList].map((c) => `.${c}`).join(""),
				exemplo: elemento.textContent.trim().replace(/\s+/g, " ").slice(0, 80),
				elementos: 0
			};
			item.elementos += 1;
			combinacoes.set(chave, item);
		}

		return [...combinacoes.values()];
	}, seletorF3);
}

function avaliar(item) {
	if (!item.fundo) {
		return { ...item, resultado: "Não calculável", razao: null };
	}

	const razao = calcularContraste(item.cor, item.fundo);
	const limite = obterLimite(item.tamanhoPx, item.peso);

	return {
		...item,
		cor: paraHexadecimal(item.cor),
		fundo: paraHexadecimal(item.fundo),
		textoGrande: ehTextoGrande(item.tamanhoPx, item.peso),
		razao,
		limite,
		resultado: razao >= limite ? "Aprovado" : "Reprovado",
		criterio: "1.4.3"
	};
}

const { paginas, falhas } = await carregarCatalogos();
const sessao = obterIdSessao();
const { base, encerrar } = await prepararEnderecoBase();
const navegador = await chromium.launch({ channel: "chrome" });
const resultados = [];

for (const pagina of paginas.paginas.filter((item) => item.origem === "prototipo")) {
	const aba = await navegador.newPage({ viewport: VIEWPORT });
	await aba.goto(obterUrl(pagina, base));

	const seletorF3 = obterSeletores(pagina, falhas.falhas).find((item) => item.falha === "F3")?.seletor;
	const textos = (await coletarTextos(aba, seletorF3)).map(avaliar);
	const reprovados = textos.filter((item) => item.resultado === "Reprovado");

	resultados.push({ pagina: pagina.id, url: aba.url(), textos });
	console.log(`${pagina.id}: ${textos.length} combinações, ${reprovados.length} reprovadas`);
	await aba.close();
}

const versaoNavegador = `Chrome/${navegador.version()}`;
await navegador.close();
await encerrar();

const arquivo = caminho("data/raw/contraste", sessao, "sessao.json");
await gravarBruto(arquivo, {
	sessao,
	ferramenta: "calculo-contraste",
	modo: "Fórmula da WCAG aplicada às cores calculadas pelo navegador",
	navegador: versaoNavegador,
	dataHora: new Date().toISOString(),
	ambiente: await descreverAmbiente(),
	resultados
});

console.log(`\nRegistro: ${relativo(arquivo)}`);
