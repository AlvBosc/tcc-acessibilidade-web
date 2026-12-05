/*
 * Liga cada elemento apontado por uma ferramenta às falhas do catálogo (F1 a F11)
 * e, nas páginas da BAD, informa se ele pertence à moldura do W3C.
 *
 * A ligação é feita no momento da auditoria, com a página aberta. O relatório
 * original da ferramenta não é alterado.
 */

/** Seletores do catálogo que se aplicam a uma página da versão não acessível. */
export function obterSeletores(pagina, falhas) {
	if (pagina.origem !== "prototipo" || pagina.versao !== "nao-acessivel") {
		return [];
	}

	return falhas.flatMap((falha) => falha.elementos
		.filter((item) => item.pagina === pagina.pagina)
		.map((item) => ({ falha: falha.id, seletor: item.seletor })));
}

/**
 * @param itens lista de { regra, tipo, seletor } (axe) ou { regra, tipo, caminho }
 *              (Lighthouse). Devolve a mesma lista com "falhas" e "regiao".
 */
export async function marcarElementos(paginaNavegador, pagina, falhas, itens) {
	const seletores = obterSeletores(pagina, falhas);

	return paginaNavegador.evaluate(({ seletores, itens, ehBad }) => {
		// Reproduz a numeração do Lighthouse: nós de texto vazios não contam.
		function ignorarNo(no) {
			return no.nodeType === Node.TEXT_NODE && no.nodeValue.trim() === "";
		}

		function localizarPorCaminho(texto) {
			const partes = texto.split(",");
			let no = document;

			for (let i = 0; i < partes.length && no; i += 2) {
				const filhos = [...no.childNodes].filter((filho) => !ignorarNo(filho));
				no = filhos[Number(partes[i])];

				if (no?.nodeName !== partes[i + 1]) {
					return null;
				}
			}

			return no;
		}

		function localizar(item) {
			if (item.caminho) {
				return localizarPorCaminho(item.caminho);
			}
			return document.querySelector(item.seletor);
		}

		function obterRegiao(elemento) {
			if (!ehBad) {
				return null;
			}
			if (elemento === document.documentElement) {
				return "pagina";
			}
			return elemento.closest("#meta-header, #meta-footer") ? "moldura" : "demonstracao";
		}

		const elementosPorFalha = {};

		for (const { falha, seletor } of seletores) {
			const total = document.querySelectorAll(seletor).length;
			elementosPorFalha[falha] = (elementosPorFalha[falha] ?? 0) + total;
		}

		const marcados = itens.map((item) => {
			const elemento = localizar(item);

			if (!elemento) {
				return { ...item, localizado: false, falhas: [], regiao: null };
			}

			return {
				...item,
				localizado: true,
				falhas: seletores
					.filter(({ seletor }) => elemento.matches(seletor))
					.map(({ falha }) => falha),
				regiao: obterRegiao(elemento)
			};
		});

		return { elementosPorFalha, itens: marcados };
	}, { seletores, itens, ehBad: pagina.origem === "w3c-bad" });
}
