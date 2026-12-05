# Protocolo das avaliações automatizadas

O protocolo descreve como aplicar as quatro ferramentas nas dez páginas. **Todas as coletas estão concluídas.** Os passos documentam o procedimento e servem para uma eventual repetição, que não deve ser feita para buscar resultados mais favoráveis. Não há participantes, cronômetros ou questionários.

## 1. Preparação comum

1. Execute `npm run dev` e mantenha o terminal aberto.
2. Nas extensões, use o Google Chrome com zoom de 100% e a mesma janela em todas as páginas.
3. Anote a versão do Chrome em `chrome://version`.
4. Abra as páginas pelos endereços abaixo. Não use a página de apresentação como página avaliada.
5. Entre uma avaliação e outra, limpe o cache: abra o DevTools (F12), clique com o botão direito em Recarregar e escolha **Esvaziar cache e atualização forçada**.
6. Faça todas as coletas na mesma data. O TCC prevê o registro de eventuais desvios. O WAVE foi aplicado um dia depois das demais, e a proposta de flexibilização (`academic/atualizacao-tcc.md`) ainda depende da orientação.

| Identificador | Endereço |
|---|---|
| `bad-antes` | `https://www.w3.org/WAI/demos/bad/before/home.html` |
| `bad-depois` | `https://www.w3.org/WAI/demos/bad/after/home.html` |
| `prot-nao-acessivel-index` | `http://127.0.0.1:4173/prototypes/non-accessible/index.html` |
| `prot-nao-acessivel-sobre` | `http://127.0.0.1:4173/prototypes/non-accessible/sobre.html` |
| `prot-nao-acessivel-dados` | `http://127.0.0.1:4173/prototypes/non-accessible/dados.html` |
| `prot-nao-acessivel-contato` | `http://127.0.0.1:4173/prototypes/non-accessible/contato.html` |
| `prot-acessivel-index` | `http://127.0.0.1:4173/prototypes/accessible/index.html` |
| `prot-acessivel-sobre` | `http://127.0.0.1:4173/prototypes/accessible/sobre.html` |
| `prot-acessivel-dados` | `http://127.0.0.1:4173/prototypes/accessible/dados.html` |
| `prot-acessivel-contato` | `http://127.0.0.1:4173/prototypes/accessible/contato.html` |

As quatro páginas principais são `bad-antes`, `bad-depois`, `prot-nao-acessivel-index` e `prot-acessivel-index`.

## 2. Lighthouse e axe-core

1. Execute `npm run audit:all`.
2. O comando verifica as páginas externas, confere a implementação dos protótipos, executa o axe-core uma vez e o Lighthouse três vezes em cada página e processa os dados.
3. Confira no terminal se houve execução inválida. Ela é registrada sem pontuação, e nunca como zero.
4. Cada execução cria uma sessão nova em `data/raw`. As anteriores são preservadas.

## 3. WAVE

> Coleta concluída em 4 de dezembro de 2026, nas dez páginas. A versão da extensão e a do navegador não ficaram registradas.

1. Instale a extensão **WAVE Evaluation Tool** pela Chrome Web Store, a partir de `https://wave.webaim.org/extension/`.
2. Anote a versão em `chrome://extensions`.
3. Abra a página, espere o carregamento e clique no ícone do WAVE.
4. Na aba **Summary**, anote Errors, Contrast Errors, Alerts, Features, Structural Elements e ARIA. Se uma categoria não aparecer no resumo, confira a aba **Details** antes de registrar zero.
5. Na aba **Details**, anote os tipos de item encontrados.
6. Faça as capturas: a página inteira com os ícones e o painel Summary; o painel Details expandido.
7. Salve em `reports/wave/screenshots/`. Inclua em uma das capturas o endereço da página e a data. Não substitua as capturas existentes.
8. Transcreva os valores em `reports/wave/resultados-wave.json` e execute `npm run import:wave` e `npm run results:process`. Use `null` nos detalhes de uma categoria cujos subtipos não aparecem na evidência.

Não some as categorias do WAVE nem as converta em impacto do axe. Preserve os nomes originais.

A importação liga os itens ao [catálogo de falhas](catalogo-falhas.md). Só Errors e Contrast Errors contam como detecção. Um item que aparece só em Alerts é um apontamento inconclusivo e é mantido assim.

## 4. axe DevTools

> Coleta concluída em 3 de dezembro de 2026, nas dez páginas, com um reteste complementar do Início não acessível.

1. Instale a extensão **axe DevTools** pela Chrome Web Store. Anote se as regras avançadas, baseadas em IA, estão ativas.
2. Anote a versão em `chrome://extensions`. No painel, confira nas configurações o padrão de teste e selecione **WCAG 2.1 AA**. Deixe as boas práticas desativadas, como no axe-core dos scripts.
3. Abra a página, o DevTools (F12) e a aba **axe DevTools**. Mantenha a mesma janela e a mesma posição do painel em todas as páginas, porque as regras avançadas analisam a imagem. Execute a análise da página inteira.
4. Anote Total Issues e a quantidade por impacto: Critical, Serious, Moderate e Minor. Anote também a categoria Needs Review.
5. Exporte o relatório em JSON para `reports/axe/devtools/`, um arquivo por página. Os originais contêm o e-mail da conta e não devem ser publicados.
6. Execute `npm run import:axe-devtools` e `npm run results:process`. A importação confere os totais e liga os elementos às falhas F1 a F11. Cada página aceita um relatório original e um reteste. No reteste, termine o nome do arquivo com `-reteste.json`. Ele é apresentado em separado e não altera o resultado principal.

Na extensão, o total conta ocorrências por elemento. Ele se compara com os **elementos afetados** do axe-core, e não com as regras violadas.

## 5. Processamento

```bash
npm run results:process
npm run reports:generate
npm run docs:generate
npm run spreadsheet:generate
```

Regras:

- um dado que não foi coletado fica ausente; zero só é usado quando a ferramenta informa zero;
- um metadado que não aparece na evidência é registrado como não informado;
- nenhum relatório ou captura é alterado. Uma repetição é registrada como nova sessão, com a justificativa.
