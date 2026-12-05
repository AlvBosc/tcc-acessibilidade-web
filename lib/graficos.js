/*
 * Gráficos de barras horizontais em SVG, sem bibliotecas. O resultado é um texto,
 * então serve tanto para o dashboard quanto para os relatórios e o artigo.
 */

import { FERRAMENTAS } from "./consolidacao.js";
import { formatarNumero } from "./formato.js";
import { escapar } from "./html.js";

const LARGURA = 760;
const MARGEM_ROTULO = 240;
const MARGEM_VALOR = 90;
const ESPESSURA = 18;
const ESPACO_SERIES = 2;
const ESPACO_CATEGORIAS = 20;

/* Cores com contraste de 3:1 no fundo branco e distinguíveis por daltônicos. */
const CORES = { unica: "#2a6fb5", naoAcessivel: "#c2571a", acessivel: "#2a6fb5", parcial: "#8a5a00" };

const SERIES_VERSOES = [
	{ nome: "Versão não acessível", cor: CORES.naoAcessivel },
	{ nome: "Versão acessível", cor: CORES.acessivel }
];

/** Barra com as pontas arredondadas só no lado do valor. */
function desenharBarra(x, y, largura, cor, dica) {
	if (largura === 0) {
		return "";
	}

	const raio = Math.min(4, largura);
	return `<path fill="${cor}" d="M${x} ${y}h${largura - raio}q${raio} 0 ${raio} ${raio}v${ESPESSURA - 2 * raio}q0 ${raio} ${-raio} ${raio}h${-(largura - raio)}z"><title>${escapar(dica)}</title></path>`;
}

function desenharLegenda(series, y) {
	if (series.length < 2) {
		return "";
	}

	return series.map((serie, i) => `<rect x="${MARGEM_ROTULO + i * 190}" y="${y - 11}" width="12" height="12" rx="3" fill="${serie.cor}"/>
<text x="${MARGEM_ROTULO + i * 190 + 18}" y="${y}">${escapar(serie.nome)}</text>`).join("\n");
}

/**
 * @param grafico { id, titulo, unidade, maximo, sufixo, casas, series, categorias }
 *                categorias: [{ nome, valores }]; valor null aparece como "Pendente".
 */
export function desenharGrafico(grafico) {
	const { titulo, unidade, series, categorias, sufixo = "", casas = 0 } = grafico;
	const valores = categorias.flatMap((item) => item.valores).filter((valor) => valor !== null);
	const maximo = grafico.maximo ?? Math.max(1, ...valores);
	const areaUtil = LARGURA - MARGEM_ROTULO - MARGEM_VALOR;
	const alturaCategoria = series.length * (ESPESSURA + ESPACO_SERIES) + ESPACO_CATEGORIAS;
	const topo = series.length > 1 ? 86 : 64;
	const altura = topo + categorias.length * alturaCategoria + 4;

	const linhas = categorias.map((categoria, i) => {
		const inicio = topo + i * alturaCategoria;
		const centro = inicio + (series.length * (ESPESSURA + ESPACO_SERIES)) / 2 + 4;
		const barras = categoria.valores.map((valor, j) => {
			const y = inicio + j * (ESPESSURA + ESPACO_SERIES);
			const largura = valor === null ? 0 : Math.round((valor / maximo) * areaUtil);
			const texto = valor === null ? "Pendente" : `${formatarNumero(valor, casas)}${sufixo}`;
			const dica = `${categoria.nome}, ${series[j].nome}: ${texto}`;

			return `${desenharBarra(MARGEM_ROTULO, y, largura, series[j].cor, dica)}
<text x="${MARGEM_ROTULO + largura + 8}" y="${y + 14}">${escapar(texto)}</text>`;
		}).join("\n");

		return `<text x="${MARGEM_ROTULO - 12}" y="${centro}" text-anchor="end">${escapar(categoria.nome)}</text>
${barras}`;
	}).join("\n");

	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LARGURA} ${altura}" width="${LARGURA}" height="${altura}" role="img" aria-label="${escapar(descreverGrafico(grafico))}" font-family="Segoe UI, Arial, sans-serif" font-size="14" fill="#1f2d3d">
<rect width="${LARGURA}" height="${altura}" fill="#ffffff"/>
<text x="0" y="20" font-size="17" font-weight="700" fill="#16324f">${escapar(titulo)}</text>
<text x="0" y="42" fill="#51616f">${escapar(unidade)}</text>
${desenharLegenda(series, 68)}
${linhas}
<path d="M${MARGEM_ROTULO} ${topo - 6}V${altura - 12}" stroke="#8fa0b0"/>
</svg>
`;
}

/** Alternativa textual com todos os valores do gráfico. */
export function descreverGrafico({ titulo, unidade, series, categorias, sufixo = "", casas = 0 }) {
	const dados = categorias.map((categoria) => {
		const valores = categoria.valores.map((valor, i) => {
			const texto = valor === null ? "pendente" : `${formatarNumero(valor, casas)}${sufixo}`;
			return series.length > 1 ? `${series[i].nome}, ${texto}` : texto;
		});
		return `${categoria.nome}: ${valores.join("; ")}`;
	});

	return `${titulo}. ${unidade}. ${dados.join(". ")}.`;
}

/* ---------- Gráficos do estudo ---------- */

/** Um grupo null reúne as páginas principais e complementares. */
function criarGraficoPares(resultados, grupo, { id, titulo, unidade, maximo, casas, ler }) {
	return {
		id,
		titulo,
		unidade,
		maximo,
		casas,
		series: SERIES_VERSOES,
		categorias: resultados.comparacoes
			.filter((par) => grupo === null || par.grupo === grupo)
			.map((par) => ({ nome: par.nome, valores: ler(par) }))
	};
}

function lerMetrica(ferramenta, nome) {
	return (par) => {
		const metrica = par.metricas.find((item) => item.ferramenta === ferramenta && item.nome === nome);
		return [metrica.antes, metrica.depois];
	};
}

/* Azul, laranja e cinza-escuro também se distinguem pela luminosidade. */
const CORES_CATEGORIAS = [CORES.naoAcessivel, CORES.unica, "#1f2d3d"];

/** Três categorias do WAVE em cada conjunto de páginas, sem somá-las. */
function criarDistribuicaoWave({ wave }, { id, titulo, unidade, categorias }) {
	return {
		id,
		titulo,
		unidade,
		series: categorias.map(([, nome], i) => ({ nome, cor: CORES_CATEGORIAS[i] })),
		categorias: (wave?.conjuntos ?? []).slice(0, 4).map((item) => ({
			nome: item.nome,
			valores: categorias.map(([campo]) => item[campo])
		}))
	};
}

function criarGraficosWave(resultados) {
	const ler = (calcular) => (par) => [par.antes, par.depois].map((id) => {
		const { wave } = resultados.paginas.find((pagina) => pagina.id === id);
		return wave ? calcular(wave) : null;
	});

	return [
		criarGraficoPares(resultados, null, {
			id: "wave-problemas",
			titulo: "Erros e erros de contraste no WAVE",
			unidade: "Soma de Errors e Contrast Errors em cada página",
			ler: ler((item) => item.errors + item.contrastErrors)
		}),
		criarGraficoPares(resultados, null, {
			id: "wave-alertas",
			titulo: "Alertas no WAVE",
			unidade: "Quantidade de Alerts, que são apontamentos não conclusivos",
			ler: ler((item) => item.alerts)
		}),
		criarGraficoPares(resultados, null, {
			id: "wave-aim",
			titulo: "AIM Score no WAVE",
			unidade: "Escala de 1 a 10, própria da ferramenta e sem equivalência com o Lighthouse",
			maximo: 10,
			casas: 1,
			ler: ler((item) => item.aimScore)
		}),
		criarDistribuicaoWave(resultados, {
			id: "wave-distribuicao-problemas",
			titulo: "Erros, contraste e alertas no WAVE, por conjunto",
			unidade: "Quantidade de itens. O protótipo tem quatro páginas por versão, e o W3C, uma",
			categorias: [["errors", "Errors"], ["contrastErrors", "Contrast Errors"], ["alerts", "Alerts"]]
		}),
		criarDistribuicaoWave(resultados, {
			id: "wave-distribuicao-recursos",
			titulo: "Recursos, estrutura e ARIA no WAVE, por conjunto",
			unidade: "Quantidade de itens reconhecidos, que não são violações",
			categorias: [["features", "Features"], ["structuralElements", "Structural Elements"], ["aria", "ARIA"]]
		})
	];
}

export function criarGraficos(resultados) {
	const pontuacao = (par) => [par.pontuacao.antes, par.pontuacao.depois];
	const principios = ["Perceptível", "Operável", "Compreensível", "Robusto"];

	return [
		criarGraficoPares(resultados, "principal", {
			id: "lighthouse-principal",
			titulo: "Pontuação de acessibilidade no Lighthouse: páginas principais",
			unidade: "Mediana de três execuções, de 0 a 100 pontos",
			maximo: 100,
			ler: pontuacao
		}),
		criarGraficoPares(resultados, "complementar", {
			id: "lighthouse-complementar",
			titulo: "Pontuação de acessibilidade no Lighthouse: páginas complementares",
			unidade: "Mediana de três execuções, de 0 a 100 pontos",
			maximo: 100,
			ler: pontuacao
		}),
		criarGraficoPares(resultados, "principal", {
			id: "axe-regras",
			titulo: "Regras violadas no axe-core: páginas principais",
			unidade: "Quantidade de regras da WCAG 2.1 A e AA",
			ler: lerMetrica("axe-core", "Regras violadas")
		}),
		criarGraficoPares(resultados, "principal", {
			id: "axe-elementos",
			titulo: "Elementos afetados no axe-core: páginas principais",
			unidade: "Quantidade de elementos",
			ler: lerMetrica("axe-core", "Elementos afetados")
		}),
		...["principal", "complementar"].map((grupo) => criarGraficoPares(resultados, grupo, {
			id: `axe-devtools-${grupo}`,
			titulo: `Ocorrências no axe DevTools: páginas ${grupo === "principal" ? "principais" : "complementares"}`,
			unidade: "Quantidade de ocorrências (Total Issues), com regras convencionais e avançadas",
			ler: lerMetrica("axe DevTools", "Total Issues")
		})),
		criarGraficoPares(resultados, "principal", {
			id: "wave-erros",
			titulo: "Erros no WAVE: páginas principais",
			unidade: "Quantidade de itens da categoria Errors",
			ler: lerMetrica("WAVE", "Errors")
		}),
		...criarGraficosWave(resultados),
		{
			id: "cobertura",
			titulo: "Cobertura das falhas F1 a F11 por ferramenta",
			unidade: "Percentual das 11 falhas do catálogo experimental",
			maximo: 100,
			sufixo: "%",
			casas: 1,
			series: [
				{ nome: "Cobertura estrita", cor: CORES.unica },
				{ nome: "Cobertura ampliada", cor: CORES.parcial }
			],
			categorias: FERRAMENTAS.map(({ id, nome }) => ({
				nome,
				valores: ["percentual", "percentualComParciais"].map(
					(campo) => resultados.coberturas.find((item) => item.ferramenta === id)[campo]
				)
			}))
		},
		{
			id: "falhas-por-principio",
			titulo: "Falhas experimentais por princípio da WCAG",
			unidade: "Quantidade de falhas, contadas pelo critério principal",
			series: [{ nome: "Falhas", cor: CORES.unica }],
			categorias: principios.map((nome) => ({
				nome,
				valores: [resultados.distribuicaoFalhas.porPrincipio[nome] ?? 0]
			}))
		}
	];
}
