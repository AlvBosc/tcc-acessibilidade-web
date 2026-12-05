# Avaliação de acessibilidade em aplicações web com ferramentas automáticas

Ambiente experimental de um Trabalho de Conclusão de Curso em Análise e Desenvolvimento de Sistemas (UNISINOS). O projeto compara o que o Lighthouse, o axe-core, o axe DevTools e o WAVE sinalizam em páginas com e sem falhas de acessibilidade, tendo como referência a WCAG 2.1, níveis A e AA.

A avaliação é **exclusivamente automatizada**. O estudo discute o que essas ferramentas identificam e quais são os seus limites.

> A pasta `prototypes/non-accessible` contém **falhas intencionais**, para fins acadêmicos. Não a use como modelo.

## O que há no projeto

- **Protótipo em duas versões**, com o mesmo conteúdo: uma com 11 falhas previstas (F1 a F11) e outra corrigida.
- **Resultados de quatro ferramentas** em dez páginas: duas do W3C e oito do protótipo.
- **Processamento** com medianas, reduções, matriz de detecção e coberturas estrita e ampliada.
- **Dashboard**, planilha XLSX, relatórios e quadros.

As páginas externas são a [Before and After Demonstration](https://www.w3.org/WAI/demos/bad/), do W3C. Ela substitui as páginas do gov.br previstas no início do trabalho, que estavam indisponíveis. Veja [docs/substituicao-paginas.md](docs/substituicao-paginas.md).

## Coberturas

| Ferramenta | Cobertura estrita | Cobertura ampliada |
|---|---|---|
| Lighthouse | 5 de 11 (45,5%) | 5 de 11 (45,5%) |
| axe-core | 4 de 11 (36,4%) | 4 de 11 (36,4%) |
| axe DevTools | 4 de 11 (36,4%) | 5 de 11 (45,5%) |
| WAVE | 3 de 11 (27,3%) | 4 de 11 (36,4%) |

A estrita considera só as falhas sinalizadas por completo. A ampliada inclui as parciais. Alertas não contam.

## Início rápido

Requisitos: Node.js 22.19 ou superior e Google Chrome.

```bash
npm ci
npm run dev
```

| Página | Endereço |
|---|---|
| Apresentação | http://127.0.0.1:4173/site/ |
| Versão não acessível | http://127.0.0.1:4173/prototypes/non-accessible/ |
| Versão acessível | http://127.0.0.1:4173/prototypes/accessible/ |
| Dashboard | http://127.0.0.1:4173/dashboard/ |

## Processar os resultados existentes

As coletas estão concluídas. Os comandos abaixo refazem os cálculos e as saídas a partir dos relatórios preservados, sem nova auditoria:

```bash
npm run results:process
npm run reports:generate
npm run docs:generate
npm run spreadsheet:generate
```

`npm run audit:all` executa uma **nova** coleta com Lighthouse e axe-core, que passa a ser a usada no processamento. Ela só é necessária se o código dos protótipos mudar.

O WAVE e o axe DevTools são extensões do navegador. Seus resultados são lidos com `npm run import:wave` e `npm run import:axe-devtools`. O segundo comando precisa dos relatórios originais, que não são publicados. Sem eles, o processamento usa as cópias sem dados pessoais já incluídas no projeto.

## Testes

```bash
npm test
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [CHANGELOG.md](CHANGELOG.md) | Histórico de versões |
| [docs/manual-pesquisador.md](docs/manual-pesquisador.md) | Comandos, locais dos arquivos e problemas comuns |
| [docs/protocolo-testes.md](docs/protocolo-testes.md) | Aplicação das quatro ferramentas |
| [docs/metodologia.md](docs/metodologia.md) | Procedimentos, fórmulas e regras |
| [docs/catalogo-falhas.md](docs/catalogo-falhas.md) | Falhas F1 a F11 e correções |
| [docs/criterios-wcag.md](docs/criterios-wcag.md) | Critérios A e AA e sua relação com o catálogo |
| [docs/matriz-deteccao.md](docs/matriz-deteccao.md) | Matriz e coberturas |
| [docs/matriz-rastreabilidade.md](docs/matriz-rastreabilidade.md) | Requisitos do TCC e implementações |
| [docs/arquitetura.md](docs/arquitetura.md) | Organização, decisões e dependências |
| [docs/limitacoes.md](docs/limitacoes.md) | Limitações do estudo |
| [docs/publicacao-github-pages.md](docs/publicacao-github-pages.md) | Git, branches e publicação |
| `academic/` | Textos de apoio ao TCC, não publicados no repositório |

## Limites de interpretação

Zero erros ou pontuação máxima não comprovam conformidade com a WCAG. As coberturas se referem às 11 falhas do protótipo e a este experimento, e não à WCAG inteira nem à eficácia geral das ferramentas. O estudo não mede a experiência de pessoas com deficiência.
