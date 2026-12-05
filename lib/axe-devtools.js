/*
 * Leitura dos relatórios exportados pela extensão axe DevTools.
 * São funções puras: o relatório original nunca é alterado.
 */

import { ehAvancada } from "./normalizacao.js";

export const MARCA_REMOVIDO = "[removido]";

/* Identificam a conta de quem executou a análise ou dão acesso às capturas dela. */
const CAMPOS_PESSOAIS = ["createdBy", "foundBy", "screenshotURL", "shareURL", "integrationUrl"];

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;

const CONFIGURACAO = {
	standard: "WCAG 2.1 AA",
	bestPracticesEnabled: false,
	experimentalEnabled: false
};

/**
 * Um reteste é um relatório complementar, com "-reteste" no fim do nome do arquivo.
 * Ele nunca substitui o original nem entra nos totais principais.
 */
export function ehReteste(nomeArquivo) {
	return /-reteste\.json$/i.test(nomeArquivo);
}

/** Página do catálogo avaliada no relatório. A consulta da URL não identifica a página. */
export function localizarPaginaDoRelatorio(url, paginas) {
	const { origin, pathname } = new URL(url);
	const caminho = pathname.endsWith("/") ? `${pathname}index.html` : pathname;

	return paginas.find((pagina) => (pagina.url
		? pagina.url === `${origin}${caminho}`
		: caminho.endsWith(`/${pagina.caminho}`))) ?? null;
}

/** Confere a configuração e se os totais do resumo batem com a lista de ocorrências. */
export function conferirRelatorio(relatorio) {
	const { issueSummary: resumo, allIssues: ocorrencias, failedRules: regras } = relatorio;
	const violacoes = ocorrencias.filter((item) => !item.needsReview);
	const erros = Object.entries(CONFIGURACAO)
		.filter(([campo, esperado]) => relatorio[campo] !== esperado)
		.map(([campo, esperado]) => `${campo}: esperado ${esperado}, encontrado ${relatorio[campo]}`);
	const comparar = (nome, informado, contado) => {
		if (informado !== contado) {
			erros.push(`${nome}: o resumo informa ${informado} e a lista tem ${contado}`);
		}
	};

	for (const impacto of ["critical", "serious", "moderate", "minor"]) {
		comparar(impacto, resumo[impacto], violacoes.filter((item) => item.impact === impacto).length);
	}
	for (const regra of regras) {
		comparar(regra.name, regra.count, violacoes.filter((item) => item.ruleId === regra.name).length);
	}
	comparar("needsReview", resumo.needsReview, ocorrencias.length - violacoes.length);
	comparar("regras", regras.length, new Set(violacoes.map((item) => item.ruleId)).size);

	return erros;
}

/** Cópia para publicação. Só troca os valores pessoais; nenhum resultado é alterado. */
export function removerDadosPessoais(relatorio) {
	return JSON.parse(JSON.stringify(relatorio), (campo, valor) => {
		const pessoal = CAMPOS_PESSOAIS.includes(campo) || (typeof valor === "string" && EMAIL.test(valor));
		return pessoal && valor ? MARCA_REMOVIDO : valor;
	});
}

/**
 * Área da página analisada, em pixels. O relatório só a informa junto das
 * ocorrências; sem ocorrências, a dimensão é desconhecida, e não zero.
 */
export function obterDimensoes(relatorio) {
	const areas = [];

	JSON.stringify(relatorio.allIssues, (campo, valor) => {
		if (campo === "clippingRect" && valor) {
			areas.push({ largura: valor.width, altura: valor.height });
		}
		return valor;
	});

	return areas.sort((a, b) => b.largura * b.altura - a.largura * a.altura)[0] ?? null;
}

/**
 * Informa se houve captura visual da página, usada pelas regras avançadas.
 * Sem ocorrências, o relatório não permite saber (null).
 */
export function houveCaptura(relatorio) {
	return relatorio.allIssues.length === 0
		? null
		: relatorio.allIssues.some((item) => Boolean(item.screenshotURL));
}

/** Textos apontados pelas regras avançadas, com a confiança informada pela ferramenta (%). */
export function listarApontamentosAvancados(relatorio) {
	return relatorio.allIssues.filter(ehAvancada).map((item) => ({
		regra: item.ruleId,
		texto: item.source.replace(/<[^>]+>/g, " ").replaceAll("\\n", " ").replace(/\s+/g, " ").trim(),
		seletor: item.selector.flat().join(" "),
		confianca: item.remediation.any[0]?.data?.confidencePercentage ?? null
	}));
}

/** Confiança mínima e máxima informadas pelas regras avançadas, em percentual. */
export function obterConfianca(relatorio) {
	const valores = relatorio.allIssues.filter(ehAvancada).flatMap(
		(item) => item.remediation.any.map((verificacao) => verificacao.data?.confidencePercentage)
	).filter(Number.isFinite);

	return valores.length > 0 ? { minima: Math.min(...valores), maxima: Math.max(...valores) } : null;
}
