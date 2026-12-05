/*
 * F5: elementos div e span funcionam como links somente com o mouse.
 * A ausência de tabindex, de papel semântico e de eventos de teclado é proposital.
 */

document.querySelectorAll("[data-destino]").forEach((elemento) => {
	elemento.addEventListener("click", () => {
		window.location.href = elemento.dataset.destino;
	});
});
