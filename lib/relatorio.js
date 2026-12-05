/* Relatório comparativo em HTML, gerado pelos scripts e pelo dashboard. */

import { formatarDataHora } from "./formato.js";
import { criarGraficos, desenharGrafico } from "./graficos.js";
import { criarDocumento, criarTabela, escapar } from "./html.js";
import { LIMITACOES } from "./limitacoes.js";
import { gerarTabelas } from "./tabelas.js";

function listarSessoes(resultados) {
	return Object.entries(resultados.sessoes)
		.filter(([, sessao]) => sessao)
		.map(([nome, sessao]) => [
			nome,
			sessao.sessao,
			formatarDataHora(sessao.inicio),
			sessao.versoesFerramenta.join(", "),
			sessao.navegadores.join(", "),
			sessao.ambiente?.sistema ?? ""
		]);
}

export function gerarRelatorioComparativo(resultados) {
	const tabelas = gerarTabelas(resultados)
		// As limitações já abrem o relatório.
		.filter((tabela) => tabela.id !== "limitacoes")
		.map((tabela) => `<h3>${escapar(tabela.titulo)}</h3>
${tabela.nota ? `<p>${escapar(tabela.nota)}</p>` : ""}
${criarTabela(tabela.titulo, tabela.colunas, tabela.linhas)}`)
		.join("\n");
	const graficos = criarGraficos(resultados)
		.map((grafico) => `<figure class="rolagem" role="region" tabindex="0" aria-label="${escapar(grafico.titulo)}">
${desenharGrafico(grafico)}</figure>`)
		.join("\n");
	const avisos = resultados.avisos.map((aviso) => `<li>${escapar(aviso)}</li>`).join("\n");

	return criarDocumento("Relatório comparativo das avaliações de acessibilidade", `<p>Dados processados em ${escapar(formatarDataHora(resultados.geradoEm))}. Datas e horas no horário de Brasília.</p>
<h2>Limites de interpretação</h2>
<ul>
${LIMITACOES.map(([tema, texto]) => `<li><strong>${escapar(tema)}.</strong> ${escapar(texto)}</li>`).join("\n")}
</ul>
${avisos ? `<h2>Avisos do processamento</h2>\n<ul>\n${avisos}\n</ul>` : ""}
<h2>Ambiente e sessões de coleta</h2>
${criarTabela("Sessões de coleta utilizadas", ["Coleta", "Sessão", "Início", "Versão da ferramenta", "Navegador", "Sistema"], listarSessoes(resultados))}
<h2>Gráficos</h2>
${graficos}
<h2>Tabelas</h2>
${tabelas}`);
}
