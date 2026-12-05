<!-- Arquivo gerado por npm run docs:generate. Não edite manualmente. -->

# Catálogo de falhas experimentais (F1 a F11)

Falhas previstas na implementação do protótipo não acessível. Os identificadores F1 a F11 são os do quadro da seção 7.5 do TCC. A associação com critérios e elementos é uma operacionalização deste projeto, ainda não aprovada pela orientação. O catálogo é uma referência de implementação, e não uma comprovação independente de todas as barreiras.

A detecção automática esperada é uma expectativa teórica. O resultado observado está em [matriz-deteccao.md](matriz-deteccao.md).

## F1: Ausência de texto alternativo

Imagens informativas sem o atributo alt e sem outra alternativa textual.

| Campo | Descrição |
| --- | --- |
| Critério principal | 1.1.1 Conteúdo não textual (nível A, Perceptível) |
| Critérios secundários | Nenhum |
| Condição normativa | As imagens transmitem informação e não se enquadram nas exceções do critério. Não há alt, aria-label, aria-labelledby, title ou texto equivalente próximo. O logotipo não faz parte da falha: ele é decorativo, porque o nome da instituição está escrito ao lado. |
| Impacto potencial | Quem usa leitor de tela não recebe a informação da imagem e pode ouvir o nome do arquivo. |
| Detecção automática esperada | Presença do atributo: sim. Qualidade do texto: não. |
| Conferência da implementação por testes do projeto | O teste lê o atributo alt das imagens: ausente na versão não acessível e com mais de 20 caracteres na acessível. |

Elementos afetados na versão não acessível:

- `index.html`: `img.ilustracao`
- `sobre.html`: `img.ilustracao`

Versão não acessível:

```
<img
	class="ilustracao"
	src="../shared/images/atendimento.svg"
>
```

Versão acessível:

```
<img
	class="ilustracao"
	src="../shared/images/atendimento.svg"
	alt="Atendente atrás de um balcão entrega uma folha a uma cidadã"
>
```

## F2: Ausência de identificação do idioma

O elemento html não declara o idioma da página.

| Campo | Descrição |
| --- | --- |
| Critério principal | 3.1.1 Idioma da página (nível A, Compreensível) |
| Critérios secundários | Nenhum |
| Condição normativa | O idioma padrão não pode ser determinado por software, pois não há lang no elemento html nem outro mecanismo. |
| Impacto potencial | O leitor de tela pode usar a pronúncia de outro idioma. |
| Detecção automática esperada | Sim, por presença e validade do atributo. |
| Conferência da implementação por testes do projeto | O teste lê o atributo lang do elemento html: ausente na versão não acessível e pt-BR na acessível. |

Elementos afetados na versão não acessível:

- `index.html`: `html`
- `sobre.html`: `html`
- `dados.html`: `html`
- `contato.html`: `html`

Versão não acessível:

```
<html>
```

Versão acessível:

```
<html lang="pt-BR">
```

## F3: Contraste insuficiente de texto

Textos de apoio e do rodapé com razão de contraste abaixo de 4,5:1.

| Campo | Descrição |
| --- | --- |
| Critério principal | 1.4.3 Contraste (mínimo) (nível AA, Perceptível) |
| Critérios secundários | Nenhum |
| Condição normativa | São textos comuns (16 px, peso normal), sem as exceções de texto grande, incidental ou logotipo. |
| Impacto potencial | Dificulta a leitura para pessoas com baixa visão ou em telas com reflexo. |
| Detecção automática esperada | Sim, sobre fundos de cor sólida. |
| Conferência da implementação por testes do projeto | O teste calcula a razão de contraste a partir das cores do navegador: abaixo de 4,5:1 na versão não acessível e igual ou acima na acessível. |

Elementos afetados na versão não acessível:

- `index.html`: `.texto-apoio, .rodape__texto`
- `sobre.html`: `.texto-apoio, .rodape__texto`
- `dados.html`: `.texto-apoio, .rodape__texto`
- `contato.html`: `.texto-apoio, .rodape__texto`

Versão não acessível:

```
.texto-apoio {
	color: #93a3b3;
}
```

Versão acessível:

```
.texto-apoio {
	color: #51616f;
}
```

## F4: Campos sem identificação acessível

O rótulo é visível, mas não está associado ao campo.

| Campo | Descrição |
| --- | --- |
| Critério principal | 4.1.2 Nome, função, valor (nível A, Robusto) |
| Critérios secundários | 1.3.1 Informações e relações (nível A, Perceptível) |
| Condição normativa | O critério 3.3.2 não é violado, porque o rótulo está visível. São violados o 4.1.2, pois o campo não tem nome acessível, e o 1.3.1, pois a relação visual entre rótulo e campo não é determinável por software. Os campos não têm placeholder nem title, que poderiam fornecer um nome. |
| Impacto potencial | O leitor de tela anuncia o tipo do campo sem dizer o que deve ser preenchido. |
| Detecção automática esperada | Sim, pela ausência de nome acessível. |
| Conferência da implementação por testes do projeto | O teste lê o nome de cada campo na árvore de acessibilidade do Chrome: vazio na versão não acessível e igual ao rótulo na acessível. |

Elementos afetados na versão não acessível:

- `contato.html`: `.campo__controle`

Versão não acessível:

```
<span class="campo__rotulo">
	Nome
</span>
<input id="nome" type="text">
```

Versão acessível:

```
<label class="campo__rotulo" for="nome">
	Nome
</label>
<input id="nome" type="text">
```

## F5: Elementos inacessíveis por teclado

Um item de menu, um botão de chamada e o botão de envio são div ou span acionados só pelo clique.

| Campo | Descrição |
| --- | --- |
| Critério principal | 2.1.1 Teclado (nível A, Operável) |
| Critérios secundários | 4.1.2 Nome, função, valor (nível A, Robusto) |
| Condição normativa | A função não pode ser operada pelo teclado: os elementos não recebem foco e não tratam teclas. Também não expõem função (4.1.2). O formulário tem mais de um campo de texto e nenhum botão nativo, então Enter não o envia. |
| Impacto potencial | Quem não usa mouse não chega à página Contato pelo menu e não envia o formulário. |
| Detecção automática esperada | Limitada: o evento de clique é registrado por JavaScript, e um div não revela sua função. |
| Conferência da implementação por testes do projeto | O teste aciona a tecla Tab por script e confere se o item Contato e o botão de envio recebem foco. Também aciona Enter e Espaço no envio. |

Elementos afetados na versão não acessível:

- `index.html`: `span.menu__link`
- `sobre.html`: `span.menu__link`
- `dados.html`: `span.menu__link`
- `contato.html`: `span.menu__link`
- `index.html`: `div.botao`
- `contato.html`: `div.botao`

Versão não acessível:

```
<div class="botao" data-destino="contato.html">
	Falar com a Central
</div>
```

Versão acessível:

```
<a class="botao" href="contato.html">
	Falar com a Central
</a>
```

## F6: Ausência de indicação visual de foco

O contorno de foco foi removido sem substituto.

| Campo | Descrição |
| --- | --- |
| Critério principal | 2.4.7 Foco visível (nível AA, Operável) |
| Critérios secundários | Nenhum |
| Condição normativa | Remover o outline só viola o critério quando não há outro indicador. Nos links, nenhum outro estilo muda com o foco. Nos campos de texto, o cursor de digitação ainda é visível, por isso a falha é catalogada somente nos links. |
| Impacto potencial | Quem navega pelo teclado não sabe em que ponto da página está. |
| Detecção automática esperada | Limitada: depende de comparar a aparência com e sem foco. |
| Conferência da implementação por testes do projeto | O teste aciona a tecla Tab por script e lê a espessura do contorno de cada elemento focado: zero na versão não acessível e ao menos 2 px na acessível. |

Elementos afetados na versão não acessível:

- `index.html`: `a[href]`
- `sobre.html`: `a[href]`
- `dados.html`: `a[href]`
- `contato.html`: `a[href]`

Versão não acessível:

```
*:focus {
	outline: none;
}
```

Versão acessível:

```
:focus-visible {
	outline: 3px solid #b34700;
	outline-offset: 3px;
}
```

## F7: Relações semânticas inadequadas nos títulos

Textos com aparência e função de título são elementos div.

| Campo | Descrição |
| --- | --- |
| Critério principal | 1.3.1 Informações e relações (nível A, Perceptível) |
| Critérios secundários | Nenhum |
| Condição normativa | A estrutura transmitida pela apresentação visual não é determinável por software. A falha não consiste em pular níveis de título, o que isoladamente é só uma recomendação. |
| Impacto potencial | O leitor de tela não lista os títulos nem permite saltar entre as seções. |
| Detecção automática esperada | Limitada: exige interpretar a função visual do texto. |
| Conferência da implementação por testes do projeto | O teste conta os títulos visuais e os elementos de título: nenhum elemento de título na versão não acessível e a mesma quantidade, em níveis coerentes, na acessível. |

Elementos afetados na versão não acessível:

- `index.html`: `.titulo-1, .titulo-2, .titulo-3`
- `sobre.html`: `.titulo-1, .titulo-2, .titulo-3`
- `dados.html`: `.titulo-1, .titulo-2, .titulo-3`
- `contato.html`: `.titulo-1, .titulo-2, .titulo-3`

Versão não acessível:

```
<div class="titulo-1">
	Serviços e informações para a população
</div>
```

Versão acessível:

```
<h1 class="titulo-1">
	Serviços e informações para a população
</h1>
```

## F8: Links com propósito insuficientemente identificado

Links com o texto "Clique aqui", isolados em um bloco próprio.

| Campo | Descrição |
| --- | --- |
| Critério principal | 2.4.4 Finalidade do link (em contexto) (nível A, Operável) |
| Critérios secundários | Nenhum |
| Condição normativa | Texto genérico só viola o critério quando o contexto determinável por software também não esclarece o destino. Aqui o link não está na mesma frase, parágrafo, item de lista ou célula que o descreve, e não há título semântico, aria-label ou aria-describedby. |
| Impacto potencial | Na lista de links do leitor de tela, os destinos não se distinguem. |
| Detecção automática esperada | Limitada: algumas ferramentas comparam o texto com listas de termos genéricos. |
| Conferência da implementação por testes do projeto | O teste lê o texto dos links e confere se há um contexto determinável por software. |

Elementos afetados na versão não acessível:

- `index.html`: `.card__acao a`
- `sobre.html`: `.card__acao a`

Versão não acessível:

```
<a href="sobre.html">
	Clique aqui
</a>
```

Versão acessível:

```
<a href="sobre.html">
	Conhecer a instituição
</a>
```

## F9: Ausência de mecanismo para ignorar blocos repetidos

Não há link para pular o menu, regiões semânticas nem títulos.

| Campo | Descrição |
| --- | --- |
| Critério principal | 2.4.1 Ignorar blocos (nível A, Operável) |
| Critérios secundários | Nenhum |
| Condição normativa | Títulos ou regiões já são técnicas aceitas para este critério. Por isso a falha só existe porque nenhum deles está presente, o que a torna dependente da F7. |
| Impacto potencial | Quem usa teclado ou leitor de tela percorre o menu de novo em cada página. |
| Detecção automática esperada | Sim, pela ausência conjunta dos mecanismos conhecidos. |
| Conferência da implementação por testes do projeto | O teste procura regiões e links internos na versão não acessível. Na acessível, aciona o link de pular por script e confere o destino do foco. |

Elementos afetados na versão não acessível:

- `index.html`: `html`
- `sobre.html`: `html`
- `dados.html`: `html`
- `contato.html`: `html`

Versão não acessível:

```
<div class="cabecalho">
	<!-- menu -->
</div>
<div>
	<!-- conteúdo -->
</div>
```

Versão acessível:

```
<a class="pular" href="#conteudo">
	Ir para o conteúdo principal
</a>
<header class="cabecalho">
	<!-- menu -->
</header>
<main id="conteudo" tabindex="-1">
	<!-- conteúdo -->
</main>
```

## F10: Tabelas sem relações semânticas adequadas

Cabeçalhos de linha e coluna são células comuns, e a legenda está fora da tabela.

| Campo | Descrição |
| --- | --- |
| Critério principal | 1.3.1 Informações e relações (nível A, Perceptível) |
| Critérios secundários | Nenhum |
| Condição normativa | A relação entre célula e cabeçalho, transmitida por cor e negrito, não é determinável por software. A falta de caption, isoladamente, não seria uma violação. |
| Impacto potencial | O leitor de tela lê o número sem informar o serviço e o mês. |
| Detecção automática esperada | Limitada: depende de reconhecer uma tabela de dados sem cabeçalhos. |
| Conferência da implementação por testes do projeto | O teste conta caption, th e scope: ausentes na versão não acessível e presentes na acessível. |

Elementos afetados na versão não acessível:

- `dados.html`: `table.tabela`

Versão não acessível:

```
<td class="tabela__celula">
	Serviço
</td>
```

Versão acessível:

```
<th scope="col" class="tabela__celula">
	Serviço
</th>
```

## F11: Mensagens de status não anunciadas

Resumo de erros e confirmação mudam na tela sem região de status.

| Campo | Descrição |
| --- | --- |
| Critério principal | 4.1.3 Mensagens de status (nível AA, Robusto) |
| Critérios secundários | Nenhum |
| Condição normativa | São mensagens de status: informam erro ou resultado sem mudança de contexto. Nenhuma função ou propriedade permite que sejam apresentadas sem receber foco. Os erros estão em texto, por isso o critério 3.3.1 não é violado. |
| Impacto potencial | Quem usa leitor de tela não sabe se o envio deu certo ou falhou. |
| Detecção automática esperada | Limitada: a mensagem só existe depois da interação. |
| Conferência da implementação por testes do projeto | O teste procura uma região de status em torno da mensagem: ausente na versão não acessível e presente na acessível. |

Elementos afetados na versão não acessível:

- `contato.html`: `#mensagem-status`

Versão não acessível:

```
<div id="mensagem-status"></div>
```

Versão acessível:

```
<div id="mensagem-status" role="status"></div>
```

## Diferenças auxiliares

Diferenças entre as versões que acompanham as correções e não são contadas como falhas.

| ID | Diferença | Natureza |
| --- | --- | --- |
| D1 | aria-current="page" no item de menu da página atual, só na versão acessível. | Boa prática associada ao critério 1.3.1; não é contada como falha experimental. |
| D2 | Menu em lista (ul/li) e cards em article na versão acessível; div na não acessível. | Marcação semântica prevista na seção 7.5 do TCC; não é contada como falha. |
| D3 | Na versão acessível, aria-describedby, aria-invalid e foco no primeiro campo com erro. | Complemento da correção F11, associado aos critérios 1.3.1 e 4.1.2. |
| D4 | O texto do link de pular existe somente na versão acessível. | Consequência da correção F9. |
| D5 | O texto dos links da falha F8 é diferente nas duas versões. | Consequência da correção F8. |
