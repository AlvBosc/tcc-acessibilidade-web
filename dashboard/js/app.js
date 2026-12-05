/* Ponto de entrada do dashboard: carrega os dados e alterna as seções. */

import { carregarResultados } from "./dados.js";
import { criar } from "./dom.js";
import { montarExportacao } from "./exportar.js";
import {
	montarAxeDevtools, montarComparacao, montarDistribuicao, montarFerramentas, montarLimitacoes, montarMatriz,
	montarPrototipos, montarRelatoriosBad, montarVisaoGeral
} from "./secoes.js";
import { montarWave } from "./wave.js";

const SECOES = [
	{ id: "visao-geral", nome: "Visão geral", montar: montarVisaoGeral, texto: "Principais resultados do experimento, obtidos com quatro ferramentas automatizadas." },
	{ id: "comparacao", nome: "Páginas", montar: montarComparacao, texto: "Resultados do Lighthouse, do axe-core, do axe DevTools e do WAVE nas dez páginas." },
	{ id: "axe-devtools", nome: "axe DevTools", montar: montarAxeDevtools, texto: "Ocorrências, regras e falhas apontadas pela extensão, com o reteste complementar em separado." },
	{ id: "wave", nome: "WAVE", montar: montarWave, texto: "Erros, alertas, estrutura e AIM Score informados pela extensão." },
	{ id: "matriz", nome: "Matriz de detecção", montar: montarMatriz, texto: "Quais falhas experimentais cada ferramenta sinalizou." },
	{ id: "ferramentas", nome: "Ferramentas", montar: montarFerramentas, texto: "O que as quatro ferramentas sinalizaram em conjunto e onde os resultados foram diferentes." },
	{ id: "distribuicao", nome: "Distribuição", montar: montarDistribuicao, texto: "Falhas por princípio, nível, critério e página." },
	{ id: "prototipos", nome: "Protótipos", montar: montarPrototipos, texto: "As duas versões avaliadas e a conferência automatizada da implementação." },
	{ id: "bad", nome: "Relatórios do W3C", montar: montarRelatoriosBad, texto: "Comparação com os relatórios oficiais da Before and After Demonstration." },
	{ id: "limitacoes", nome: "Limitações", montar: montarLimitacoes, texto: "Cuidados necessários para interpretar os resultados." },
	{ id: "exportacao", nome: "Exportar", montar: montarExportacao, texto: "Tabelas, gráficos e dados consolidados." }
];

const conteudo = document.getElementById("conteudo");
const menu = document.getElementById("menu");
let dados = null;

function obterSecaoAtual() {
	const id = location.hash.slice(1);
	return SECOES.find((secao) => secao.id === id) ?? SECOES[0];
}

function atualizarMenu(atual) {
	menu.replaceChildren(...SECOES.map((secao) => criar(
		"li",
		{},
		criar("a", { href: `#${secao.id}`, "aria-current": secao === atual ? "page" : null }, secao.nome)
	)));
}

function mostrarSecao() {
	const secao = obterSecaoAtual();

	document.title = `${secao.nome} | Avaliação de Acessibilidade Web`;
	atualizarMenu(secao);
	conteudo.replaceChildren(
		criar("h1", {}, secao.nome),
		criar("p", { class: "introducao" }, secao.texto),
		...secao.montar(dados)
	);
}

function mostrarErro(erro) {
	conteudo.replaceChildren(
		criar("h1", {}, "Não foi possível carregar os resultados"),
		criar("p", {}, erro.message),
		criar("p", {}, "Execute npm run results:process e abra o dashboard com npm run dev.")
	);
}

window.addEventListener("hashchange", () => {
	// O link de pular usa #conteudo e não troca de seção.
	if (location.hash === "#conteudo" || !dados) {
		return;
	}
	mostrarSecao();
	window.scrollTo(0, 0);
	conteudo.focus({ preventScroll: true });
});

try {
	dados = await carregarResultados();
	mostrarSecao();
} catch (erro) {
	mostrarErro(erro);
}
