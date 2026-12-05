# Substituição das páginas do gov.br pela demonstração do W3C

## O que aconteceu

O planejamento inicial do TCC previa duas páginas do gov.br. Em 02/12/2026, as duas responderam **HTTP 404**:

| Página prevista | Endereço | Resposta |
|---|---|---|
| Exemplo acessível | `https://www.gov.br/gestaodeconteudo/pt-br/modelo-de-capa/exemplo-de-pagina-acessivel` | HTTP 404 |
| Exemplo não acessível | `https://www.gov.br/gestaodeconteudo/pt-br/modelo-de-capa/exemplo-de-pagina-nao-acessivel` | HTTP 404 |

O registro original, com data e hora, está em `data/raw/disponibilidade/`. Uma busca pública não encontrou um novo endereço para as páginas. Não houve tentativa de contornar restrições de acesso.

## Decisão

O pesquisador aprovou, em 02/12/2026, a substituição pela **Before and After Demonstration (BAD)**, do W3C/WAI:

| Papel no estudo | Endereço |
|---|---|
| Versão não acessível | `https://www.w3.org/WAI/demos/bad/before/home.html` |
| Versão acessível | `https://www.w3.org/WAI/demos/bad/after/home.html` |
| Relatório oficial da versão não acessível | `https://www.w3.org/WAI/demos/bad/before/reports/home.html` |
| Relatório oficial da versão acessível | `https://www.w3.org/WAI/demos/bad/after/reports/home.html` |

A mudança já consta da seção 7.2 do documento atual e foi aprovada pela orientação, conforme informado pelo pesquisador em 04/12/2026.

## Justificativa metodológica

1. **Mesma função no estudo.** As páginas do gov.br eram exemplos didáticos de página acessível e não acessível. A BAD tem o mesmo propósito.
2. **Par equivalente.** A demonstração apresenta o mesmo site antes e depois das correções, o que favorece a comparação.
3. **Fonte reconhecida.** O material é publicado pelo W3C, responsável pela WCAG.
4. **Referência disponível.** Há um relatório oficial por critério para cada página, o que permite conferir os apontamentos das ferramentas.
5. **Acesso público e estável.** As quatro páginas responderam HTTP 200 na data da coleta.

## Cuidados de interpretação

- **WCAG 2.0 e 2.1.** A BAD foi desenvolvida e avaliada com base na WCAG 2.0. O TCC continua usando a WCAG 2.1, níveis A e AA. A WCAG 2.1 mantém os critérios da 2.0 e acrescenta 12 critérios A e AA, que não têm avaliação oficial na BAD.
- **Relatórios oficiais como apoio.** Eles são usados por critério, como referência complementar. Eles não entram na matriz nem nas coberturas e não certificam conformidade com a WCAG 2.1.
- **Moldura do W3C.** As páginas têm um cabeçalho e um rodapé do W3C (`#meta-header` e `#meta-footer`) em torno do site demonstrativo. A contagem principal considera a página inteira, como fazem as extensões. O dashboard informa quantos elementos pertencem à moldura.
- **Idioma.** As páginas estão em inglês e não foram traduzidas nem modificadas.
- **Validade externa.** A BAD é uma demonstração didática antiga, com atualização registrada em 2012, e não uma aplicação em produção. Os resultados não devem ser generalizados para portais brasileiros nem para sites atuais.
- **Matriz F1 a F11.** A matriz e a cobertura valem só para o protótipo próprio, cujas falhas foram previstas elemento a elemento.

## Efeito no TCC

A seção 7.2 do documento atual já descreve a substituição. Sugestões de complemento, com a justificativa e a diferença entre a WCAG 2.0 e a 2.1, estão em `academic/atualizacao-tcc.md`. O PDF não foi alterado.
