/*
 * Gera os documentos derivados dos catálogos e dos resultados:
 * npm run docs:generate. Não edite os arquivos gerados; edite data/catalog.
 */

import { caminho, gravarTexto, lerJson } from "../lib/arquivos.js";
import { formatarDataHora } from "../lib/formato.js";
import { gerarTabelas } from "../lib/tabelas.js";

const ler = (nome) => lerJson(caminho("data/catalog", `${nome}.json`));
const [falhas, criterios] = await Promise.all(["falhas", "criterios"].map(ler));
const resultados = await lerJson(caminho("data/processed/resultados.json"));
const mapaCriterios = new Map(criterios.criterios.map((item) => [item.id, item]));
const AVISO = "<!-- Arquivo gerado por npm run docs:generate. Não edite manualmente. -->";

async function gravar(arquivo, linhas) {
	await gravarTexto(caminho(arquivo), `${[AVISO, "", ...linhas].join("\n").trimEnd()}\n`);
	console.log(arquivo);
}

function protegerCelula(valor) {
	return String(valor ?? "").replaceAll("|", "\\|").replaceAll("\n", "<br>");
}

function criarTabela(colunas, linhas) {
	return [colunas, colunas.map(() => "---"), ...linhas].map(
		(linha) => `| ${linha.map(protegerCelula).join(" | ")} |`
	);
}

function descreverCriterio(id) {
	const item = mapaCriterios.get(id);
	return `${id} ${item.nome} (nível ${item.nivel}, ${item.principio})`;
}

/* ---------- Catálogo de falhas ---------- */

function descreverFalha(falha) {
	const elementos = falha.elementos.map((item) => `- \`${item.pagina}.html\`: \`${item.seletor}\``);
	const campos = [
		["Critério principal", descreverCriterio(falha.criterioPrincipal)],
		["Critérios secundários", falha.criteriosSecundarios.map(descreverCriterio).join("; ") || "Nenhum"],
		["Condição normativa", falha.justificativaNormativa],
		["Impacto potencial", falha.impactoPotencial],
		["Detecção automática esperada", falha.deteccaoAutomatica],
		["Conferência da implementação por testes do projeto", falha.conferenciaAutomatizada]
	];

	return [
		`## ${falha.id}: ${falha.nome}`, "", falha.descricao, "",
		...criarTabela(["Campo", "Descrição"], campos), "",
		"Elementos afetados na versão não acessível:", "", ...elementos, "",
		"Versão não acessível:", "", "```", falha.codigoAntes, "```", "",
		"Versão acessível:", "", "```", falha.codigoDepois, "```", ""
	];
}

await gravar("docs/catalogo-falhas.md", [
	"# Catálogo de falhas experimentais (F1 a F11)", "", falhas.origem, "",
	"A detecção automática esperada é uma expectativa teórica. O resultado observado está em [matriz-deteccao.md](matriz-deteccao.md).", "",
	...falhas.falhas.flatMap(descreverFalha),
	"## Diferenças auxiliares", "",
	"Diferenças entre as versões que acompanham as correções e não são contadas como falhas.", "",
	...criarTabela(["ID", "Diferença", "Natureza"], falhas.diferencasAuxiliares.map(
		(item) => [item.id, item.descricao, item.natureza]
	))
]);

/* ---------- Critérios ---------- */

await gravar("docs/criterios-wcag.md", [
	"# Critérios da WCAG 2.1 (níveis A e AA) no estudo", "",
	`Fonte: ${criterios.fonte} (${criterios.versao}). ${criterios.observacao}`, "",
	"A tabela mostra os critérios relacionados às falhas previstas no protótipo. As ferramentas automatizadas examinam só parte dos critérios, então o estudo não declara conformidade integral com a WCAG. Os critérios apontados por cada ferramenta estão em [matriz-deteccao.md](matriz-deteccao.md).", "",
	"O critério 4.1.1 (parsing) é considerado sempre atendido em HTML pela edição atual da WCAG 2.1.", "",
	...criarTabela(
		["Critério", "Nome", "Nível", "Princípio", "Versão de origem", "Falhas"],
		criterios.criterios.map((item) => [
			item.id, item.nome, item.nivel, item.principio, `WCAG ${item.introduzidoNa}`,
			falhas.falhas.filter(
				(falha) => [falha.criterioPrincipal, ...falha.criteriosSecundarios].includes(item.id)
			).map((falha) => falha.id).join(", ") || "—"
		])
	)
]);

/* ---------- Matriz e quadros ---------- */

const tabelas = new Map(gerarTabelas(resultados).map((tabela) => [tabela.id, tabela]));

function inserirTabela(id) {
	const { titulo, nota, colunas, linhas } = tabelas.get(id);
	return [`**${titulo}**`, "", ...(nota ? [nota, ""] : []), ...criarTabela(colunas, linhas), ""];
}

await gravar("docs/matriz-deteccao.md", [
	"# Matriz de detecção", "",
	`Dados processados em ${formatarDataHora(resultados.geradoEm)}.`, "",
	"## Regras de classificação", "",
	"- **Detecção completa:** a ferramenta aponta violação do critério correspondente em todos os elementos catalogados.",
	"- **Detecção parcial:** aponta só parte dos elementos.",
	"- **Alerta ou apontamento inconclusivo:** não aponta violação, mas emite um aviso relacionado à falha. É o caso de `incomplete` no axe-core, da auditoria informativa no Lighthouse e de Alerts no WAVE. Não conta nas coberturas.",
	"- **Não sinalizada:** a página foi avaliada e a ferramenta não emitiu apontamento nem aviso relacionado à falha. Isso não comprova a inexistência da barreira nem é um falso negativo confirmado.", "",
	"A matriz representa só a capacidade de sinalização das quatro ferramentas em relação às falhas previstas no catálogo. Ela não usa as páginas do W3C.", "",
	"No axe DevTools, a contagem por elemento vem dos relatórios exportados pela extensão. No WAVE, vem do tipo e da quantidade de erros em cada página, pois as capturas não têm seletores.", "",
	"## Resultado atual", "", ...inserirTabela("matriz-deteccao"), ...inserirTabela("cobertura"),
	"## Resultado conjunto das ferramentas", "", ...inserirTabela("sinalizacao-conjunta"),
	"## Critérios apontados", "", ...inserirTabela("criterios-ferramentas"),
	"## Classificação do WAVE", "", ...inserirTabela("wave-falhas"), ...inserirTabela("wave-alertas"),
	"## Regras do axe DevTools", "", ...inserirTabela("axe-devtools-regras"),
	"## Cenário complementar do axe DevTools", "", "A matriz e as coberturas acima usam só a coleta original.", "",
	...inserirTabela("axe-devtools-cenarios"), ...inserirTabela("axe-devtools-reteste")
]);

await gravar("academic/quadros-comparativos.md", [
	"# Quadros comparativos", "",
	`Dados processados em ${formatarDataHora(resultados.geradoEm)}.`, "",
	...["lighthouse", "ferramentas-por-pagina", "axe-devtools-paginas", "axe-devtools-resumo", "axe-devtools-regras", "axe-devtools-cenarios", "axe-devtools-reteste", "axe-devtools-apontamentos", "wave-paginas", "wave-conjuntos", "wave-antes-depois", "wave-falhas", "wave-alertas", "wave-detalhes", "antes-depois", "matriz-deteccao", "cobertura", "sinalizacao-conjunta", "comparacao-ferramentas", "criterios-ferramentas"].flatMap(inserirTabela)
]);
