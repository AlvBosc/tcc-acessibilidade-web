<!-- Arquivo gerado por npm run docs:generate. Não edite manualmente. -->

# Matriz de detecção

Dados processados em 04/12/2026, 18:59.

## Regras de classificação

- **Detecção completa:** a ferramenta aponta violação do critério correspondente em todos os elementos catalogados.
- **Detecção parcial:** aponta só parte dos elementos.
- **Alerta ou apontamento inconclusivo:** não aponta violação, mas emite um aviso relacionado à falha. É o caso de `incomplete` no axe-core, da auditoria informativa no Lighthouse e de Alerts no WAVE. Não conta nas coberturas.
- **Não sinalizada:** a página foi avaliada e a ferramenta não emitiu apontamento nem aviso relacionado à falha. Isso não comprova a inexistência da barreira nem é um falso negativo confirmado.

A matriz representa só a capacidade de sinalização das quatro ferramentas em relação às falhas previstas no catálogo. Ela não usa as páginas do W3C.

No axe DevTools, a contagem por elemento vem dos relatórios exportados pela extensão. No WAVE, vem do tipo e da quantidade de erros em cada página, pois as capturas não têm seletores.

## Resultado atual

**Matriz de detecção das falhas F1 a F11 do protótipo**

Sinalização das falhas previstas no catálogo, em cada ferramenta. Os números indicam quantos elementos catalogados foram apontados como violação. Não sinalizada descreve só a ausência de apontamento nesta coleta, e não um falso negativo confirmado.

| Falha | Nome | Critério | Lighthouse | WAVE | axe-core | axe DevTools |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | Ausência de texto alternativo | 1.1.1 | Detecção completa (4/4 elementos) | Detecção completa (4/4 elementos) | Detecção completa (4/4 elementos) | Detecção completa (4/4 elementos) |
| F2 | Ausência de identificação do idioma | 3.1.1 | Detecção completa (4/4 elementos) | Detecção completa (4/4 elementos) | Detecção completa (4/4 elementos) | Detecção completa (4/4 elementos) |
| F3 | Contraste insuficiente de texto | 1.4.3 | Detecção completa (12/12 elementos) | Detecção completa (12/12 elementos) | Detecção completa (12/12 elementos) | Detecção completa (12/12 elementos) |
| F4 | Campos sem identificação acessível | 4.1.2 | Detecção completa (4/4 elementos) | Detecção parcial (3/4 elementos, 1 em alerta) | Detecção completa (4/4 elementos) | Detecção completa (4/4 elementos) |
| F5 | Elementos inacessíveis por teclado | 2.1.1 | Não sinalizada (0/6 elementos) | Não sinalizada (0/6 elementos) | Não sinalizada (0/6 elementos) | Não sinalizada (0/6 elementos) |
| F6 | Ausência de indicação visual de foco | 2.4.7 | Não sinalizada (0/19 elementos) | Não sinalizada (0/19 elementos) | Não sinalizada (0/19 elementos) | Não sinalizada (0/19 elementos) |
| F7 | Relações semânticas inadequadas nos títulos | 1.3.1 | Não sinalizada (0/15 elementos) | Alerta ou apontamento inconclusivo (0/15 elementos) | Não sinalizada (0/15 elementos) | Detecção parcial (8/15 elementos) |
| F8 | Links com propósito insuficientemente identificado | 2.4.4 | Não sinalizada (0/3 elementos) | Alerta ou apontamento inconclusivo (0/3 elementos) | Não sinalizada (0/3 elementos) | Não sinalizada (0/3 elementos) |
| F9 | Ausência de mecanismo para ignorar blocos repetidos | 2.4.1 | Alerta ou apontamento inconclusivo (0/4 elementos) | Alerta ou apontamento inconclusivo (0/4 elementos) | Alerta ou apontamento inconclusivo (0/4 elementos) | Não sinalizada (0/4 elementos) |
| F10 | Tabelas sem relações semânticas adequadas | 1.3.1 | Detecção completa (1/1 elementos) | Alerta ou apontamento inconclusivo (0/1 elementos) | Não sinalizada (0/1 elementos) | Não sinalizada (0/1 elementos) |
| F11 | Mensagens de status não anunciadas | 4.1.3 | Não sinalizada (0/1 elementos) | Não sinalizada (0/1 elementos) | Não sinalizada (0/1 elementos) | Não sinalizada (0/1 elementos) |

**Cobertura das falhas F1 a F11 por ferramenta**

Estrita: detecções completas ÷ 11 falhas. Ampliada: detecções completas ou parciais ÷ 11 falhas. Alertas não contam. São resultados observados neste experimento, e não medidas validadas de sensibilidade ou de eficácia universal.

| Ferramenta | Detecções completas | Detecções parciais | Só alerta ou inconclusivas | Não sinalizadas | Total de falhas | Cobertura estrita (principal) | Cobertura ampliada (complementar) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lighthouse | 5 | 0 | 1 | 5 | 11 | 45,5% | 45,5% |
| WAVE | 3 | 1 | 4 | 3 | 11 | 27,3% | 36,4% |
| axe-core | 4 | 0 | 1 | 6 | 11 | 36,4% | 36,4% |
| axe DevTools | 4 | 1 | 0 | 6 | 11 | 36,4% | 45,5% |

## Resultado conjunto das ferramentas

**Falhas F1 a F11 pelo melhor resultado entre as quatro ferramentas**

Cada falha aparece em um só dos quatro primeiros grupos. O último mostra em quais falhas as ferramentas tiveram resultados diferentes.

| Grupo | Quantidade | Falhas |
| --- | --- | --- |
| Detecção completa em ao menos uma ferramenta | 5 | F1; F2; F3; F4; F10 |
| Só detecção parcial | 1 | F7 |
| Só alerta ou apontamento inconclusivo | 2 | F8; F9 |
| Não sinalizada por nenhuma ferramenta | 3 | F5; F6; F11 |
| Com resultados diferentes entre as ferramentas | 5 | F4; F7; F8; F9; F10 |

## Critérios apontados

**Critérios da WCAG 2.1 apontados por ferramenta**

Quantidade de páginas, entre as dez, em que a ferramenta apontou violação do critério. Alertas não entram. Um mesmo problema pode ser associado a mais de um critério.

| Critério | Lighthouse | WAVE | axe-core | axe DevTools | Falhas do catálogo com este critério principal |
| --- | --- | --- | --- | --- | --- |
| 1.1.1 | 3 | 4 | 3 | 3 | F1 |
| 1.3.1 | 1 | 1 | 0 | 4 | F7; F10 |
| 1.4.3 | 5 | 5 | 5 | 5 | F3 |
| 2.1.1 | 0 | 0 | 0 | 0 | F5 |
| 2.4.1 | 0 | 0 | 0 | 0 | F9 |
| 2.4.4 | 1 | 1 | 1 | 1 | F8 |
| 2.4.6 | 0 | 1 | 0 | 0 | Nenhuma |
| 2.4.7 | 0 | 0 | 0 | 0 | F6 |
| 3.1.1 | 5 | 5 | 5 | 5 | F2 |
| 3.3.2 | 0 | 1 | 0 | 0 | Nenhuma |
| 4.1.2 | 2 | 0 | 2 | 2 | F4 |
| 4.1.3 | 0 | 0 | 0 | 0 | F11 |

## Classificação do WAVE

**Extensão WAVE: classificação das falhas F1 a F11**

A classificação se refere só ao protótipo e é conservadora: só erros contam como detecção. As capturas não têm seletores, então a ligação usa o tipo de item e a quantidade por página.

| Falha | Nome | Situação no WAVE | Elementos apontados como erro | Alertas relacionados | Estado na matriz | Justificativa |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | Ausência de texto alternativo | Detecção completa | 4 de 4 | Nenhum | Detecção completa | Quantidade de erros igual à de imagens informativas sem texto alternativo. |
| F2 | Ausência de identificação do idioma | Detecção completa | 4 de 4 | Nenhum | Detecção completa | Um erro em cada uma das quatro páginas. |
| F3 | Contraste insuficiente de texto | Detecção completa | 12 de 12 | Nenhum | Detecção completa | Três erros de contraste em cada página, a mesma quantidade de textos catalogados. |
| F4 | Campos sem identificação acessível | Três erros e um alerta | 3 de 4 | Select missing label: 1 | Detecção parcial | Três campos apontados como erro e um, o campo de seleção, só como alerta. Alertas não contam como detecção. |
| F5 | Elementos inacessíveis por teclado | Não sinalizada | 0 de 6 | Nenhum | Não sinalizada | Nenhum item sobre acesso por teclado. |
| F6 | Ausência de indicação visual de foco | Não sinalizada | 0 de 19 | Nenhum | Não sinalizada | Nenhum item sobre a indicação visual do foco. |
| F7 | Relações semânticas inadequadas nos títulos | Alerta geral de estrutura de títulos | 0 de 15 | No heading structure: 4 | Alerta ou apontamento inconclusivo | O alerta é geral, um por página, e não identifica os títulos visuais. |
| F8 | Links com propósito insuficientemente identificado | Apontamento inconclusivo | 0 de 3 | Redundant link: 3 | Alerta ou apontamento inconclusivo | O alerta indica links vizinhos com o mesmo destino, e não propósito insuficiente. Ele também aparece na versão acessível. |
| F9 | Ausência de mecanismo para ignorar blocos repetidos | Apontamento inconclusivo | 0 de 4 | No page regions: 4 | Alerta ou apontamento inconclusivo | A ausência de regiões não comprova a ausência de um mecanismo para ignorar blocos. |
| F10 | Tabelas sem relações semânticas adequadas | Alerta associado a evidência estrutural complementar | 0 de 1 | Layout table: 1 | Alerta ou apontamento inconclusivo | A tabela de dados foi tratada como tabela de layout. Na versão acessível, o WAVE reconheceu a tabela de dados, a legenda e os cabeçalhos. |
| F11 | Mensagens de status não anunciadas | Não sinalizada | 0 de 1 | Nenhum | Não sinalizada | Auditoria estática. A mensagem só aparece depois do envio do formulário. |

**Extensão WAVE: alertas registrados**

Um alerta não é uma violação confirmada. Os alertas são mantidos como a ferramenta os registrou e constituem um limite do estudo.

| Alerta | Protótipo não acessível | Protótipo acessível | W3C não acessível | W3C acessível | Total | Critérios associados | Falha relacionada | Natureza |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Select missing label | 1 | 0 | 1 | 0 | 2 | 1.3.1; 2.4.6; 3.3.2 | F4 | Apontamento não conclusivo |
| Suspicious alternative text | 0 | 0 | 2 | 0 | 2 | 1.1.1 | Nenhuma | Apontamento não conclusivo |
| Long alternative text | 0 | 0 | 1 | 0 | 1 | 1.1.1 | Nenhuma | Apontamento não conclusivo |
| No page regions | 4 | 0 | 1 | 1 | 6 | 1.3.1; 2.4.1 | F9 | Apontamento não conclusivo |
| Possible heading | 0 | 0 | 1 | 0 | 1 | 1.3.1; 2.4.1; 2.4.6 | Nenhuma | Apontamento não conclusivo |
| Suspicious link text | 0 | 0 | 2 | 0 | 2 | 2.4.4 | Nenhuma | Apontamento não conclusivo |
| Redundant link | 5 | 5 | 6 | 4 | 20 | 2.4.4 | F8 | Apontamento não conclusivo |
| Noscript element | 0 | 0 | 2 | 1 | 3 | Nenhum | Nenhuma | Apontamento não conclusivo |
| Device dependent event handler | 0 | 0 | 7 | 0 | 7 | 2.1.1 | Nenhuma | Apontamento não conclusivo |
| JavaScript jump menu | 0 | 0 | 1 | 0 | 1 | 2.1.1; 3.2.2 | Nenhuma | Apontamento não conclusivo |
| Very small text | 0 | 0 | 1 | 1 | 2 | Nenhum | Nenhuma | Apontamento não conclusivo |
| Layout table | 1 | 0 | 10 | 0 | 11 | 1.3.1; 1.3.2 | F10 | Apontamento não conclusivo |
| No heading structure | 4 | 0 | 0 | 0 | 4 | 1.3.1; 2.4.6 | F7 | Apontamento não conclusivo |

## Regras do axe DevTools

**Extensão axe DevTools: regras convencionais e avançadas**

As regras avançadas usam IA sobre a imagem da página e são identificadas pela própria ferramenta como não determinísticas. A coluna de falhas se refere só ao protótipo.

| Regra | Tipo de regra | Impacto | Critérios | Ocorrências no protótipo | Ocorrências no W3C | Páginas com a regra | Falhas experimentais sinalizadas |
| --- | --- | --- | --- | --- | --- | --- | --- |
| color-contrast | Convencional | Sério | 1.4.3 | 12 | 2 | 5 | F3 |
| html-has-lang | Convencional | Sério | 3.1.1 | 4 | 1 | 5 | F2 |
| image-alt | Convencional | Crítico | 1.1.1 | 4 | 33 | 3 | F1 |
| link-name | Convencional | Sério | 2.4.4; 4.1.2 | 0 | 7 | 1 | Nenhuma |
| select-name | Convencional | Crítico | 4.1.2 | 1 | 1 | 2 | F4 |
| advanced/heading-markup | Avançada (IA) | Sério | 1.3.1 | 8 | 2 | 4 | F7 |
| label | Convencional | Crítico | 4.1.2 | 3 | 0 | 1 | F4 |

## Cenário complementar do axe DevTools

A matriz e as coberturas acima usam só a coleta original.

**Extensão axe DevTools: coleta original e cenário complementar**

A coleta original é o resultado principal. No cenário complementar, o reteste substitui só o relatório original da mesma página. Os dois relatórios não são somados.

| Medida | Coleta original (principal) | Cenário complementar |
| --- | --- | --- |
| Ocorrências | 78 | 82 |
| Críticas | 42 | 42 |
| Sérias | 36 | 40 |
| Ocorrências convencionais | 68 | 68 |
| Ocorrências avançadas (IA) | 10 | 14 |
| Regras distintas | 7 | 7 |
| Ocorrências no protótipo não acessível | 32 | 36 |
| F7: elementos apontados (detecção parcial) | 8/15 (53,3%) | 12/15 (80,0%) |
| Cobertura estrita (principal) | 4/11 (36,4%) | 4/11 (36,4%) |
| Cobertura ampliada (complementar) | 5/11 (45,5%) | 5/11 (45,5%) |

**Extensão axe DevTools: relatório original e reteste da mesma página**

O reteste é complementar e não altera o resultado principal. As condições não foram controladas isoladamente, então a diferença não pode ser atribuída só à largura da janela.

| Medida | Página | Original | Reteste |
| --- | --- | --- | --- |
| Ocorrências | Protótipo não acessível – Início | 6 | 10 |
| Críticas | Protótipo não acessível – Início | 2 | 2 |
| Sérias | Protótipo não acessível – Início | 4 | 8 |
| Ocorrências convencionais | Protótipo não acessível – Início | 6 | 6 |
| Ocorrências avançadas (IA) | Protótipo não acessível – Início | 0 | 4 |
| Regras distintas | Protótipo não acessível – Início | 3 | 4 |
| Elementos da F7 apontados na página | Protótipo não acessível – Início | 0 de 5 | 4 de 5 |
| Data e hora (Brasília) | Protótipo não acessível – Início | 03/12/2026, 22:19 | 03/12/2026, 23:54 |
| Área analisada (pixels) | Protótipo não acessível – Início | 1365 × 1333 | 967 × 1228 |
| Captura visual | Protótipo não acessível – Início | Não | Sim |
| Ocorrências convencionais idênticas | Protótipo não acessível – Início | Referência | Sim |
