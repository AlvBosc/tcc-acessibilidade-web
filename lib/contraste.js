/*
 * Cálculo da razão de contraste conforme as definições de "relative luminance"
 * e "contrast ratio" da WCAG 2.1.
 */

/** Converte "#rrggbb", "rgb(...)" ou "rgba(...)" opaco em [r, g, b]. */
export function lerCor(texto) {
	const hexadecimal = /^#([0-9a-f]{6})$/i.exec(texto.trim());

	if (hexadecimal) {
		return [0, 2, 4].map((inicio) => parseInt(hexadecimal[1].slice(inicio, inicio + 2), 16));
	}

	const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(texto.trim());

	if (!rgb) {
		throw new Error(`Cor em formato não reconhecido: ${texto}`);
	}

	if (rgb[4] !== undefined && Number(rgb[4]) !== 1) {
		throw new Error(`Cor com transparência não é calculável: ${texto}`);
	}

	return rgb.slice(1, 4).map(Number);
}

export function paraHexadecimal(cor) {
	return `#${lerCor(cor).map((canal) => canal.toString(16).padStart(2, "0")).join("")}`;
}

export function calcularLuminancia(cor) {
	const [r, g, b] = lerCor(cor).map((canal) => {
		const valor = canal / 255;
		return valor <= 0.04045 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4;
	});

	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste sem arredondamento, entre 1 e 21. */
export function calcularContraste(corA, corB) {
	const luminancias = [calcularLuminancia(corA), calcularLuminancia(corB)];
	return (Math.max(...luminancias) + 0.05) / (Math.min(...luminancias) + 0.05);
}

/** Texto grande: 18 pt (24 px), ou 14 pt (18,66 px) em negrito. */
export function ehTextoGrande(tamanhoPx, peso) {
	return tamanhoPx >= 24 || (tamanhoPx >= 18.66 && peso >= 700);
}

export function obterLimite(tamanhoPx, peso) {
	return ehTextoGrande(tamanhoPx, peso) ? 3 : 4.5;
}
