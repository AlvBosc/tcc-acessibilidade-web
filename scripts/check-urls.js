/*
 * Verifica a disponibilidade das páginas externas: npm run check:urls
 * As páginas do gov.br previstas no TCC continuam sendo verificadas, para manter
 * o registro da indisponibilidade que motivou a substituição.
 */

import { caminho, carregarCatalogos, gravarBruto, relativo } from "../lib/arquivos.js";
import { obterIdSessao } from "../lib/sessao.js";

async function verificar(item, url) {
	const registro = { id: item.id, nome: item.nome, url, dataHora: new Date().toISOString() };

	try {
		const resposta = await fetch(url, { signal: AbortSignal.timeout(30000) });
		return {
			...registro,
			disponivel: resposta.ok,
			statusHttp: resposta.status,
			urlFinal: resposta.url,
			erro: resposta.ok ? null : `HTTP ${resposta.status}`
		};
	} catch (erro) {
		const detalhe = erro.cause?.code ?? erro.message;
		return { ...registro, disponivel: false, statusHttp: null, urlFinal: null, erro: detalhe };
	}
}

const { paginas } = await carregarCatalogos();
const verificacoes = [];

for (const pagina of paginas.paginas.filter((item) => item.url)) {
	verificacoes.push(await verificar(pagina, pagina.url));
	verificacoes.push(await verificar({
		id: `${pagina.id}-relatorio`,
		nome: `${pagina.nome} – relatório oficial`
	}, pagina.relatorioOficial));
}

for (const pagina of paginas.indisponiveis) {
	verificacoes.push(await verificar(pagina, pagina.url));
}

const sessao = obterIdSessao();
const arquivo = caminho("data/raw/disponibilidade", `${sessao}.json`);
await gravarBruto(arquivo, { sessao, metodo: "GET com redirecionamentos", verificacoes });

for (const item of verificacoes) {
	console.log(`${item.disponivel ? "disponível  " : "indisponível"} ${item.statusHttp ?? item.erro}  ${item.url}`);
}

console.log(`\nRegistro: ${relativo(arquivo)}`);
