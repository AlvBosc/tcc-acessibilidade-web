/*
 * Gera o relatório comparativo e os gráficos: npm run reports:generate
 * Depende de npm run results:process. Os arquivos de reports/comparison são
 * derivados e podem ser gerados de novo.
 */

import { caminho, gravarTexto, lerJson, relativo } from "../lib/arquivos.js";
import { criarGraficos, desenharGrafico } from "../lib/graficos.js";
import { gerarRelatorioComparativo } from "../lib/relatorio.js";

const resultados = await lerJson(caminho("data/processed/resultados.json"));
const relatorio = caminho("reports/comparison/relatorio-comparativo.html");

await gravarTexto(relatorio, gerarRelatorioComparativo(resultados));
console.log(relativo(relatorio));

for (const grafico of criarGraficos(resultados)) {
	const arquivo = caminho("reports/comparison/graficos", `${grafico.id}.svg`);
	await gravarTexto(arquivo, desenharGrafico(grafico));
	console.log(relativo(arquivo));
}
