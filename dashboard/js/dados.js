/* Leitura dos arquivos de resultados. O dashboard só consulta os dados e não guarda nada no navegador. */

import { consolidar } from "../../lib/consolidacao.js";

async function lerJson(caminho) {
	const resposta = await fetch(new URL(caminho, import.meta.url), { cache: "no-store" });

	if (!resposta.ok) {
		throw new Error(`Não foi possível ler ${caminho} (HTTP ${resposta.status}).`);
	}
	return resposta.json();
}

export async function carregarResultados() {
	const nomes = ["paginas", "falhas", "criterios"];
	const catalogos = Object.fromEntries(await Promise.all(
		nomes.map(async (nome) => [nome, await lerJson(`../../data/catalog/${nome}.json`)])
	));
	const coleta = await lerJson("../../data/processed/coleta.json");

	return { catalogos, resultados: consolidar({ catalogos, coleta }) };
}
