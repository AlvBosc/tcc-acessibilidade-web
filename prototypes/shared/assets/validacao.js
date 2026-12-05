/*
 * Regras de validação compartilhadas pelas duas versões do protótipo.
 * Nenhum dado digitado é enviado pela rede ou armazenado.
 */

const MENSAGEM_SUCESSO = "Mensagem registrada na demonstração. Nenhum dado foi enviado.";

const REGRAS = {
	nome: (valor) => (valor ? "" : "Informe o seu nome."),
	email: validarEmail,
	assunto: (valor) => (valor ? "" : "Selecione um assunto."),
	mensagem: (valor) => (valor ? "" : "Escreva a mensagem.")
};

function validarEmail(valor) {
	if (!valor) {
		return "Informe o seu e-mail.";
	}

	const formatoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
	return formatoValido ? "" : "Informe um e-mail no formato nome@exemplo.com.";
}

/** Devolve um objeto com a mensagem de erro de cada campo ("" quando válido). */
function validarFormulario(formulario) {
	const erros = {};

	for (const [nome, regra] of Object.entries(REGRAS)) {
		erros[nome] = regra(formulario.elements[nome].value.trim());
	}

	return erros;
}

function contarErros(erros) {
	return Object.values(erros).filter(Boolean).length;
}

function resumirErros(quantidade) {
	const campos = quantidade === 1 ? "1 campo" : `${quantidade} campos`;
	return `O formulário não foi enviado: revise ${campos}.`;
}
