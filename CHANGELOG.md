# Histórico de alterações

## 2.0.0 (2026-12-04)

O documento do TCC passou a prever uma avaliação **exclusivamente automatizada**. A versão principal mudou porque o formato dos dados processados, os estados da matriz e os recursos de registro não são compatíveis com a 1.3.0. Os resultados das quatro ferramentas são os mesmos. A mudança de escopo ainda depende da aprovação da orientação.

### Removido

- As 25 fichas e suas 50 aplicações, o roteiro, os modelos de coleta e os dados demonstrativos.
- O registro, a importação e a exportação de dados manuais no dashboard, com o armazenamento no navegador.
- As colunas, as métricas, os gráficos e as pendências de verificação manual na matriz, na planilha, nos relatórios e nos textos.
- A importação avulsa de relatórios do Lighthouse e do axe-core pelo dashboard, que dependia do registro no navegador.

Não havia registros manuais reais no projeto. Os componentes foram copiados para `historico/`, fora do Git e da publicação.

### Alterado

- Estados da matriz: detecção completa, detecção parcial, alerta ou apontamento inconclusivo e não sinalizada.
- O denominador das coberturas é sempre o total de 11 falhas do catálogo. Os percentuais não mudaram.
- A comparação entre métodos passou a ser uma comparação entre as quatro ferramentas.
- Os testes e o cálculo de contraste do projeto são apresentados como conferência da implementação, fora das coberturas.
- Alertas aparecem como apontamentos não conclusivos, e não como pendências.
- A planilha é gerada em um arquivo novo, e as anteriores vão para `reports/comparison/historico/`.
- Documentação e textos acadêmicos revisados conforme `TCC_Acessibilidade_Avaliacao_Automatizada.pdf`.

### Adicionado

- Seções Ferramentas, Protótipos e Limitações no dashboard.
- Tabelas do resultado conjunto, dos critérios apontados por ferramenta e das limitações.
- Testes de integridade dos originais, de preservação dos resultados, das fórmulas de cobertura, da planilha, dos documentos e da ausência de dependências manuais.

### Corrigido na validação final

- Conflito de portas entre `npm run dev`, `npm test` e `npm run audit:all`.
- O controle experimental registrava as falhas como não confirmadas quando os testes nem chegavam a ser executados. Agora ele para com erro, sem gravar.
- Uma nova importação do axe DevTools trocava o SHA-256 dos originais que só foram indentados por um editor.
- O teste de integridade falhava depois de uma nova importação, por comparar o horário dela.

### Aprovação

- A orientação aprovou a substituição das páginas do gov.br pela demonstração do W3C. As demais aprovações continuam pendentes.

## 1.3.0 (2026-12-04)

### Adicionado

- Resultados do WAVE nas dez páginas, transcritos das 32 capturas (`npm run import:wave`), com conferência dos subtotais e do SHA-256 das capturas.
- Catálogo do WAVE, com tipos de item, critérios e classificação provisória das falhas.
- Seção WAVE no dashboard, sete abas na planilha, oito tabelas e cinco gráficos.
- Comparação geral entre Lighthouse, axe-core, axe DevTools e WAVE.
- Roteiro guiado das 50 aplicações manuais.

### Alterado

- O aviso de datas diferentes inclui o WAVE.
- As falhas identificadas só por verificação manual ficam pendentes até o fim das fichas. Antes, bastava concluir as ferramentas, e a lista apareceria vazia.
- O teste dos originais do axe DevTools aceita arquivos só reformatados, desde que a forma compacta reproduza o resumo da importação.

## 1.2.0 (2026-12-03)

### Adicionado

- Reteste complementar do Início não acessível no axe DevTools, guardado separadamente da coleta original.
- Cenário complementar, em que o reteste substitui o relatório original da mesma página, sem soma. Ele aparece no dashboard, na planilha e nos quadros.
- Proposta de flexibilização da exigência de mesma data, pendente de aprovação da orientação.

### Alterado

- A cobertura estrita passou a ser o indicador principal, e a ampliada, o complementar.

## 1.1.0 (2026-12-03)

### Adicionado

- Importação dos dez relatórios da extensão axe DevTools (`npm run import:axe-devtools`), com conferência dos totais e cópias sem dados pessoais.
- Seção axe DevTools no dashboard, duas abas na planilha, três tabelas e dois gráficos.
- Separação entre ocorrências, regras distintas e falhas sinalizadas, e entre regras convencionais e avançadas (IA).
- Aviso quando as ferramentas não são executadas na mesma data.
- Nova sessão de auditorias, `2026-12-03T23-14-10`. A anterior foi preservada.

### Alterado

- A cobertura é apresentada com e sem as detecções parciais, para todas as ferramentas.
- As datas são exibidas no horário de Brasília em todas as saídas.
- Os relatórios originais do axe DevTools foram incluídos no `.gitignore`.

## 1.0.0 (2026-12-02)

### Adicionado

- Protótipo fictício em duas versões, com quatro páginas cada.
- Catálogo das falhas F1 a F11, das páginas, dos critérios e das fichas manuais.
- Auditorias com Lighthouse e axe-core, cálculo de contraste e controle experimental.
- Coleta dos relatórios oficiais da Before and After Demonstration.
- Registro manual e importação de WAVE, axe DevTools e verificações.
- Processamento, dashboard, planilha XLSX, relatório comparativo e gráficos.
- Testes de unidade, funcionais, de equivalência e de acessibilidade.
- Documentação técnica, textos de apoio ao TCC e publicação manual no GitHub Pages.

### Alteração metodológica

- As páginas do gov.br responderam HTTP 404 em 02/12/2026. Com aprovação do pesquisador, foram substituídas pela demonstração do W3C.
