/* Formulário da versão acessível (envio apenas simulado). */

const formulario = document.getElementById("formulario-contato");
const mensagemStatus = document.getElementById("mensagem-status");

function mostrarErros(erros) {
	for (const [nome, texto] of Object.entries(erros)) {
		const campo = formulario.elements[nome];

		// Correção F11: o campo referencia o erro por aria-describedby (no HTML).
		document.getElementById(`erro-${nome}`).textContent = texto;
		campo.setAttribute("aria-invalid", texto ? "true" : "false");
	}
}

function focarPrimeiroErro(erros) {
	const nome = Object.keys(erros).find((chave) => erros[chave]);
	formulario.elements[nome].focus();
}

function enviar(evento) {
	evento.preventDefault();

	const erros = validarFormulario(formulario);
	const quantidade = contarErros(erros);

	mostrarErros(erros);

	// Correção F11: a região com role="status" anuncia a mudança de texto.
	if (quantidade > 0) {
		mensagemStatus.textContent = resumirErros(quantidade);
		focarPrimeiroErro(erros);
		return;
	}

	formulario.reset();
	mensagemStatus.textContent = MENSAGEM_SUCESSO;
}

// Correção F5: o botão nativo aciona o envio por mouse, Enter ou Espaço.
formulario.addEventListener("submit", enviar);
