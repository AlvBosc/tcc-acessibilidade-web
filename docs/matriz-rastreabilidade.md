# Matriz de rastreabilidade

Relaciona os requisitos do TCC às implementações. A numeração é a do documento atual, `TCC_Acessibilidade_Avaliacao_Automatizada.pdf`. Estados: **Implementado** (pronto e testado), **Executado** (há dados reais) e **Pendente** (aprovação, redação ou publicação).

## Requisitos do documento acadêmico

| Seção | Requisito | Onde está | Estado |
|---|---|---|---|
| 4 | Coleta restrita às ferramentas automatizadas | Todo o projeto; teste `escopo.test.js` | Implementado. Mudança de escopo pendente de aprovação |
| 4.2, 7.2 | Duas páginas de referência do W3C | `data/catalog/paginas.json`, [substituicao-paginas.md](substituicao-paginas.md) | Executado. Substituição do gov.br aprovada pela orientação |
| 7.3 | Lighthouse | `scripts/audit-lighthouse.js` | Executado nas dez páginas |
| 7.3 | axe-core | `scripts/audit-axe.js` | Executado nas dez páginas |
| 7.3 | axe DevTools | `scripts/import-axe-devtools.js`, `data/processed/axe-devtools/` | Executado nas dez páginas, com reteste complementar do Início |
| 7.3 | WAVE | `scripts/import-wave.js`, `data/catalog/wave.json`, `reports/wave/` | Executado nas dez páginas |
| 4.3, 7.3 | Quadros, planilha e dashboard comparativos | `scripts/generate-spreadsheet.js`, `academic/quadros-comparativos.md`, `dashboard/` | Implementado |
| 4.4, 7.4 | Protótipo em duas versões, com quatro páginas equivalentes | `prototypes/`, `tests/playwright/funcional/equivalencia.spec.js` | Implementado e testado |
| 7.5 | HTML5, CSS3 e JavaScript sem frameworks, em diretórios próprios | `prototypes/` | Implementado |
| 7.5 | Catálogo F1 a F11 | `data/catalog/falhas.json`, [catalogo-falhas.md](catalogo-falhas.md) | Implementado. Aprovação pendente |
| 7.5 | Publicação no GitHub Pages | `.github/workflows/pages.yml`, [publicacao-github-pages.md](publicacao-github-pages.md) | Preparado. Publicação pendente |
| 7.6.1 | Condições equivalentes, com registro dos desvios | `lib/sessao.js`, `scripts/process-results.js`, [limitacoes.md](limitacoes.md) | Executado. O WAVE foi aplicado no dia seguinte, e a janela do axe DevTools variou. Flexibilização da data pendente de aprovação |
| 7.6.1 | Versões, data e configurações; ausências como "não informadas" | `sessao.json` de cada coleta | Executado |
| 7.6.1 | Três execuções do Lighthouse e mediana | `lib/indicadores.js` | Executado |
| 7.6.1 | Relatórios e capturas preservados; reteste em separado | `data/raw/`, `reports/`, `tests/referencia/integridade.json` | Executado e testado |
| 7.6.1 | Campos do quadro de registro | `data/processed/csv/registro-coleta.csv`, planilha | Implementado |
| 7.6.2 | Pontuação, erros, regras e ocorrências antes e depois | Dashboard, Páginas; planilha, Comparação antes e depois | Executado |
| 7.6.2 | Distribuição por princípio e nível | Dashboard, Distribuição | Executado |
| 7.6.2 | Alertas e recursos estruturais do WAVE | Dashboard, WAVE | Executado |
| 7.6.2 | Matriz F1 a F11 e coberturas estrita e ampliada | [matriz-deteccao.md](matriz-deteccao.md), dashboard | Executado |
| 7.6.2 | Comparação complementar do reteste | Dashboard, axe DevTools; planilha | Executado |
| 7.6.3 | Limitações da avaliação automatizada | `lib/limitacoes.js`, [limitacoes.md](limitacoes.md) | Implementado |
| 7.7 | Objetivos e instrumentos | Tabela seguinte | Implementado |

## Objetivos específicos

| Objetivo | Estratégia | Instrumento ou evidência |
|---|---|---|
| Investigar os princípios da WCAG e sua aplicação prática | Revisão bibliográfica e documental | [criterios-wcag.md](criterios-wcag.md), [catalogo-falhas.md](catalogo-falhas.md) |
| Identificar e classificar falhas conforme a WCAG | Avaliação automatizada | Relatórios das ferramentas; critérios apontados no dashboard e nos CSV |
| Desenvolver uma aplicação web de teste | Prova de conceito | `prototypes/` |
| Comparar os resultados antes e depois das correções | Avaliação automatizada e análise comparativa | Comparação por par de páginas e por ferramenta |
| Refletir sobre a acessibilidade desde o início | Discussão dos resultados | `academic/resultados-e-discussao.md`, matriz de detecção e limitações |

## Diferenças experimentais entre as versões

Toda diferença entre as versões corresponde a uma falha ou a uma diferença auxiliar do catálogo.

| ID | Arquivos | Teste que confirma |
|---|---|---|
| F1 | `index.html`, `sobre.html` | `F1 em …: texto alternativo` |
| F2 | Todas as páginas | `F2 em …: idioma` |
| F3 | `css/estilo.css` | `F3 em …: contraste` |
| F4 | `contato.html` | `F4: nome acessível dos campos` |
| F5 | Todas as páginas, `js/navegacao-mouse.js`, `js/contato.js` | `F5 e F6 em …`, `F5: …` |
| F6 | `css/estilo.css` | `F5 e F6 em …` |
| F7 | Todas as páginas | `F7 em …: títulos` |
| F8 | `index.html`, `sobre.html` | `F8 em …: propósito dos links` |
| F9 | Todas as páginas, `css/estilo.css` | `F9 em …: ignorar blocos` |
| F10 | `dados.html` | `F10: cabeçalhos da tabela` |
| F11 | `contato.html`, `js/contato.js` | `F11: mensagens de status` |
| D1 a D5 | Descritas em [catalogo-falhas.md](catalogo-falhas.md) | `equivalencia.spec.js` |

## Requisitos da implementação

| Requisito | Onde está |
|---|---|
| Importação dos relatórios do axe DevTools e das capturas do WAVE | `scripts/import-axe-devtools.js`, `scripts/import-wave.js` |
| Preservação dos dados brutos | `gravarBruto` em `lib/arquivos.js`, `tests/unit/escopo.test.js` |
| Cópias sem dados pessoais | `removerDadosPessoais` em `lib/axe-devtools.js` |
| Exportação em CSV, JSON, HTML, SVG, PNG e XLSX | `dashboard/js/exportar.js`, `scripts/generate-spreadsheet.js` |
| Relatórios oficiais da BAD | `scripts/collect-bad-reports.js`, dashboard, aba Referência W3C BAD |
| Textos para o TCC | `academic/` |
