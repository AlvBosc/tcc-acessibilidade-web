/* Formulário da versão não acessível (envio apenas simulado). */

const formulario = document.getElementById("formulario-contato");
const botaoEnviar = document.getElementById("botao-enviar");
const mensagemStatus = document.getElementById("mensagem-status");

function mostrarErros(erros) {
	for (const [nome, texto] of Object.entries(erros)) {
		// F11: o erro aparece na tela, mas não é associado ao campo nem anunciado.
		document.getElementById(`erro-${nome}`).textContent = texto;
	}
}

function enviar() {
	const erros = validarFormulario(formulario);
	const quantidade = contarErros(erros);

	mostrarErros(erros);

	// F11: a mensagem muda visualmente, sem região de status.
	if (quantidade > 0) {
		mensagemStatus.textContent = resumirErros(quantidade);
		return;
	}

	formulario.reset();
	mensagemStatus.textContent = MENSAGEM_SUCESSO;
}

// F5: o envio depende do clique do mouse em um elemento div.
botaoEnviar.addEventListener("click", enviar);
