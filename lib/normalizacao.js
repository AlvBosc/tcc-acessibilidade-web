/*
 * Converte os relatórios do Lighthouse, do axe-core e da extensão axe DevTools para
 * um formato comum. São funções puras: não alteram o relatório recebido.
 */

export const IMPACTOS = {
	critical: "Crítico",
	serious: "Sério",
	moderate: "Moderado",
	minor: "Menor"
};

export const FORA_DO_ESCOPO = "Fora da WCAG 2.1 A/AA";
export const DENTRO_DO_ESCOPO = "WCAG 2.1 A/AA";

/** Converte etiquetas do axe, como "wcag143", em números de critério ("1.4.3"). */
export function extrairCriterios(etiquetas = []) {
	return etiquetas
		.map((etiqueta) => /^wcag(\d)(\d)(\d+)$/.exec(etiqueta))
		.filter(Boolean)
		.map(([, principio, diretriz, criterio]) => `${principio}.${diretriz}.${criterio}`);
}

function criarOcorrencia(dados, criteriosConhecidos) {
	const criterios = extrairCriterios(dados.etiquetas).filter((id) => criteriosConhecidos.has(id));
	const principal = criteriosConhecidos.get(criterios[0]);

	return {
		regra: dados.regra,
		descricao: dados.descricao,
		correcao: dados.correcao,
		ajuda: dados.ajuda,
		tipo: dados.tipo,
		natureza: criterios.length > 0 ? DENTRO_DO_ESCOPO : FORA_DO_ESCOPO,
		impacto: IMPACTOS[dados.impacto] ?? "Não classificado",
		criterios,
		// Cada regra é contada uma vez, pelo primeiro critério A/AA associado.
		principio: principal?.principio ?? null,
		nivel: principal?.nivel ?? null,
		elementos: dados.seletores.length,
		seletores: dados.seletores
	};
}

function obterTipoLighthouse(auditoria) {
	if (auditoria.scoreDisplayMode === "binary" && auditoria.score === 0) {
		return "violacao";
	}
	if (auditoria.scoreDisplayMode === "informative" && auditoria.details?.items?.length > 0) {
		return "revisao";
	}
	return null;
}

/** Extrai o endereço da documentação incluído na descrição da auditoria. */
function extrairEndereco(descricao) {
	return /\]\((https?:[^)]+)\)/.exec(descricao ?? "")?.[1] ?? null;
}

export function normalizarLighthouse(lhr, criteriosConhecidos) {
	const auditorias = lhr.categories.accessibility.auditRefs.map((item) => lhr.audits[item.id]);
	const contar = (filtro) => auditorias.filter(filtro).length;
	const ocorrencias = auditorias
		.filter((auditoria) => obterTipoLighthouse(auditoria))
		.map((auditoria) => criarOcorrencia({
			regra: auditoria.id,
			descricao: auditoria.title,
			correcao: auditoria.details?.items?.[0]?.node?.explanation ?? null,
			ajuda: extrairEndereco(auditoria.description),
			tipo: obterTipoLighthouse(auditoria),
			impacto: auditoria.details?.debugData?.impact,
			etiquetas: auditoria.details?.debugData?.tags,
			seletores: (auditoria.details?.items ?? []).map((item) => item.node?.selector ?? "")
		}, criteriosConhecidos));

	return {
		// O relatório guarda a pontuação entre 0 e 1; a escala do TCC é de 0 a 100.
		pontuacao: Math.round(lhr.categories.accessibility.score * 100),
		auditorias: {
			aprovadas: contar((item) => item.scoreDisplayMode === "binary" && item.score === 1),
			reprovadas: contar((item) => item.scoreDisplayMode === "binary" && item.score === 0),
			naoAplicaveis: contar((item) => item.scoreDisplayMode === "notApplicable"),
			// O Lighthouse lista itens que ele próprio não automatiza. Eles não fazem parte do estudo.
			naoAutomatizadas: contar((item) => item.scoreDisplayMode === "manual"),
			informativas: contar((item) => item.scoreDisplayMode === "informative")
		},
		ocorrencias
	};
}

export function normalizarAxe(resultado, criteriosConhecidos) {
	const converter = (categoria, tipo) => resultado[categoria].map((regra) => criarOcorrencia({
		regra: regra.id,
		descricao: regra.help,
		correcao: regra.nodes[0]?.failureSummary ?? null,
		ajuda: regra.helpUrl,
		tipo,
		impacto: regra.impact,
		etiquetas: regra.tags,
		seletores: regra.nodes.map((no) => no.target.join(" "))
	}, criteriosConhecidos));

	return {
		categorias: {
			violations: resultado.violations.length,
			passes: resultado.passes.length,
			incomplete: resultado.incomplete.length,
			inapplicable: resultado.inapplicable.length
		},
		ocorrencias: [...converter("violations", "violacao"), ...converter("incomplete", "revisao")]
	};
}

/** Regras avançadas do axe DevTools: usam IA sobre a imagem da página e não são determinísticas. */
export function ehAvancada(ocorrencia) {
	return ocorrencia.isAdvanced === true || ocorrencia.ruleId.startsWith("advanced/");
}

/** O relatório da extensão tem um item por elemento. Aqui, eles são reunidos por regra. */
export function normalizarAxeDevtools(relatorio, criteriosConhecidos) {
	const grupos = new Map();

	for (const item of relatorio.allIssues) {
		const chave = `${item.ruleId}|${item.needsReview}`;
		grupos.set(chave, [...(grupos.get(chave) ?? []), item]);
	}

	return {
		ocorrencias: [...grupos.values()].map((itens) => ({
			...criarOcorrencia({
				regra: itens[0].ruleId,
				descricao: itens[0].help,
				correcao: itens[0].summary.replaceAll("\\n", "\n"),
				ajuda: itens[0].helpUrl,
				tipo: itens[0].needsReview ? "revisao" : "violacao",
				impacto: itens[0].impact,
				etiquetas: itens[0].tags,
				seletores: itens.map((item) => item.selector.flat().join(" "))
			}, criteriosConhecidos),
			avancada: ehAvancada(itens[0])
		}))
	};
}

/** Separa as violações do axe DevTools em convencionais e avançadas (IA). */
export function separarPorTipoDeRegra(ocorrencias) {
	const resumir = (avancada) => {
		const lista = ocorrencias.filter((item) => item.tipo === "violacao" && item.avancada === avancada);
		return {
			ocorrencias: lista.reduce((total, item) => total + item.elementos, 0),
			regras: [...new Set(lista.map((item) => item.regra))]
		};
	};

	return { convencionais: resumir(false), avancadas: resumir(true) };
}

/** Totais de uma avaliação. Regras violadas e elementos afetados são medidas distintas. */
export function resumirOcorrencias(ocorrencias) {
	const violacoes = ocorrencias.filter((item) => item.tipo === "violacao");
	const noEscopo = violacoes.filter((item) => item.natureza === DENTRO_DO_ESCOPO);
	const somar = (lista) => lista.reduce((total, item) => total + item.elementos, 0);

	return {
		regrasVioladas: violacoes.length,
		elementosAfetados: somar(violacoes),
		regrasVioladasWcag: noEscopo.length,
		elementosAfetadosWcag: somar(noEscopo),
		regrasRevisao: ocorrencias.filter((item) => item.tipo === "revisao").length
	};
}

export function criarMapaCriterios(catalogo) {
	return new Map(catalogo.criterios.map((item) => [item.id, item]));
}
