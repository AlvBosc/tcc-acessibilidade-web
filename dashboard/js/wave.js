/* Seção da extensão WAVE. */

import { formatarNumero, formatarPercentual } from "../../lib/formato.js";
import { gerarTabelas } from "../../lib/tabelas.js";
import { criar, criarEstado, criarEvidencia, criarPainel, criarTabela } from "./dom.js";
import { criarIndicador, obterGraficos } from "./secoes.js";

const CUIDADOS = [
	"Zero erros significa que o WAVE não detectou erros. O resultado não comprova conformidade com a WCAG.",
	"Um alerta indica um ponto que a ferramenta não consegue concluir. Ele pode ou não ser uma barreira, não é um erro confirmado e não conta como detecção.",
	"Features, Structural Elements e ARIA não são violações e não são somados aos erros. Mais atributos ARIA não garantem maior acessibilidade.",
	"O AIM Score e a pontuação do Lighthouse têm escalas e cálculos próprios. Os dois não são equivalentes.",
	"A ausência de apontamento não comprova a inexistência da barreira nem é um falso negativo confirmado.",
	"A cobertura usa só as 11 falhas do protótipo. Os resultados do W3C não entram no cálculo."
];

function listarCuidados({ semDetalhamento, fonteCriterios }, sessao) {
	return [
		...CUIDADOS,
		sessao?.naoInformado && `As capturas não informam: ${sessao.naoInformado.join(", ")}.`,
		semDetalhamento.length > 0 && `Categorias sem subtipos na evidência: ${semDetalhamento.join("; ")}. O total foi preservado.`,
		`Fonte dos critérios: ${fonteCriterios}`
	].filter(Boolean);
}

export function montarWave({ resultados }) {
	const { wave } = resultados;

	if (!wave) {
		return [criar("div", { class: "aviso" }, criar("p", {}, "Faltam resultados importados do WAVE. Execute npm run import:wave e npm run results:process."))];
	}

	const tabelas = gerarTabelas(resultados);
	const total = wave.conjuntos.at(-1);
	const cobertura = resultados.coberturas.find((item) => item.ferramenta === "wave");
	const geral = (medida) => wave.comparacoes.filter((item) => item.medida === medida).at(-1);
	const alertasPrototipo = wave.comparacoes.find((item) => item.medida === "Alerts");
	const [erros, alertas, aim] = ["Errors + Contrast Errors", "Alerts", "AIM Score (média)"].map(geral);
	const exibir = (id, titulo, converter = (linha) => linha) => {
		const tabela = tabelas.find((item) => item.id === id);
		return criarPainel(titulo, criar("p", {}, tabela.nota), criarTabela(tabela.titulo, tabela.colunas, tabela.linhas.map(converter)));
	};
	const comEstado = (posicao) => (linha) => linha.map((valor, i) => (i === posicao ? criarEstado(valor) : valor));

	return [
		criar(
			"dl",
			{ class: "indicadores" },
			criarIndicador("Erros e erros de contraste", `${erros.antes} para ${erros.depois}`, `Redução de ${formatarPercentual(erros.reducao)} entre as cinco páginas de cada versão`),
			criarIndicador("Alertas", `${alertas.antes} para ${alertas.depois}`, `Redução de ${formatarPercentual(alertas.reducao)} no conjunto completo e de ${formatarPercentual(alertasPrototipo.reducao)} no protótipo. Não são erros confirmados`),
			criarIndicador("AIM Score médio", `${formatarNumero(aim.antes, 2)} para ${formatarNumero(aim.depois, 2)}`, `Aumento de ${formatarNumero(aim.variacao, 2)} pontos, na escala de 1 a 10 do WAVE`),
			criarIndicador(
				"Cobertura estrita (principal)",
				formatarPercentual(cobertura.percentual),
				`${cobertura.detectadas} de ${cobertura.denominador} falhas. Ampliada: ${cobertura.detectadas + cobertura.parciais} de ${cobertura.denominador} (${formatarPercentual(cobertura.percentualComParciais)}). Classificação conservadora`
			)
		),
		exibir("wave-paginas", "Resultados por página"),
		exibir("wave-conjuntos", `Totais por conjunto: ${total.paginas} páginas`),
		exibir("wave-antes-depois", "Comparação entre as versões"),
		criarPainel("Comparação por par de páginas", ...obterGraficos(resultados, "wave-problemas", "wave-alertas", "wave-aim")),
		criarPainel("Distribuição de erros, contraste e alertas", ...obterGraficos(resultados, "wave-distribuicao-problemas")),
		criarPainel(
			"Distribuição de recursos, estrutura e ARIA",
			criar("p", {}, "Estas categorias descrevem o que o WAVE reconheceu na página. Elas não são violações."),
			...obterGraficos(resultados, "wave-distribuicao-recursos")
		),
		exibir("wave-falhas", "Matriz de detecção experimental", comEstado(5)),
		exibir("wave-alertas", "Alertas registrados"),
		exibir("wave-detalhes", "Detalhamento por tipo de item"),
		exibir("comparacao-ferramentas", "Comparação entre Lighthouse, axe-core, axe DevTools e WAVE"),
		exibir("wave-evidencias", "Evidências das auditorias", (linha) => [...linha.slice(0, -1), criarEvidencia(linha.at(-1))]),
		criarPainel("Cuidados na interpretação", criar("ul", {}, listarCuidados(wave, resultados.sessoes.wave).map((item) => criar("li", {}, item))))
	];
}
