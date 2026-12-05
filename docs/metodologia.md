# Metodologia operacional

Este documento descreve como os procedimentos das seções 4 e 7 do TCC foram transformados em rotinas reproduzíveis. O que foi executado está em `academic/metodologia-executada.md`.

## Desenho do estudo

A pesquisa é técnica, sem participantes, e tem quatro etapas:

1. revisão bibliográfica e documental;
2. seleção e avaliação automatizada das páginas de referência;
3. desenvolvimento e avaliação automatizada da prova de conceito;
4. análise comparativa dos dados.

A coleta se restringe aos diagnósticos de quatro ferramentas: Lighthouse, axe-core, axe DevTools e WAVE. São avaliadas dez páginas: duas da demonstração do W3C e quatro de cada versão do protótipo.

Quatro páginas são **principais**: as duas do W3C e o Início das duas versões do protótipo. Sobre, Dados e Contato são **complementares**, pois reúnem falhas que não cabem na página inicial.

## Procedimento por ferramenta

| Ferramenta | Forma de execução | Repetições | Configuração |
|---|---|---|---|
| Lighthouse | Script, Chrome sem interface, perfil novo a cada execução | 3 por página | Categoria Acessibilidade |
| axe-core | Script com Playwright, contexto novo por página | 1 por página | Etiquetas `wcag2a`, `wcag2aa`, `wcag21a` e `wcag21aa` |
| axe DevTools | Extensão do Chrome, com relatórios exportados em JSON | 1 por página | WCAG 2.1 AA, sem boas práticas e sem regras experimentais |
| WAVE | Extensão do Chrome, com registro por capturas | 1 por página | Página inteira |

As extensões são acionadas pelo pesquisador, mas o diagnóstico é automatizado: quem avalia a página é a ferramenta.

O perfil novo do navegador cumpre a limpeza de cache prevista no protocolo inicial. Nos scripts, a janela tem 1350 × 940 pixels.

O axe-core e o axe DevTools são instrumentos distintos da mesma família. O axe-core dos scripts não representa o uso da extensão.

### Relatórios da extensão axe DevTools

O comando `npm run import:axe-devtools` lê os JSON exportados pela extensão. Ele não executa nenhuma análise. Para cada relatório:

1. identifica a página pelo endereço, sem considerar parâmetros como `utm_source`;
2. confere a configuração e compara os totais do resumo com a lista de ocorrências;
3. grava uma cópia sem e-mail e sem endereços de captura em `data/processed/axe-devtools`, com o resumo SHA-256 do original;
4. liga cada elemento apontado às falhas do catálogo, com a mesma regra usada no axe-core.

Três medidas são apresentadas separadamente:

- **Ocorrências:** elementos apontados. É o Total Issues da extensão.
- **Regras distintas:** tipos de problema. Uma regra que aparece em várias páginas conta uma vez em cada conjunto.
- **Falhas experimentais sinalizadas:** quantas das 11 falhas do catálogo tiveram elementos apontados.

As regras se dividem em **convencionais**, do axe-core, e **avançadas**, identificadas no relatório por `isAdvanced`. As avançadas usam IA sobre a imagem da página e têm a etiqueta `non-deterministic`, isto é, podem dar resultados diferentes em outra execução.

### Capturas da extensão WAVE

Não há relatório exportado do WAVE. A evidência primária são as 32 capturas de `reports/wave/screenshots`, transcritas em `reports/wave/resultados-wave.json`. O comando `npm run import:wave` não executa análise. Ele:

1. confere se cada captura existe, não foi alterada e pertence a uma só página;
2. compara a soma dos subtipos com o total de cada categoria e para se houver diferença;
3. conta os elementos do catálogo nas páginas com falhas;
4. grava os dados padronizados em `data/processed/wave`.

Um subtipo que não aparece na evidência deve ser transcrito como `null`. O total é preservado, e a ausência é informada. Na coleta atual, todos os subtipos estão documentados.

As seis categorias têm três naturezas:

- **Erros:** Errors e Contrast Errors.
- **Alertas:** Alerts. São apontamentos não conclusivos, mantidos como a ferramenta os registrou.
- **Evidências da página:** Features, Structural Elements e ARIA. Não são violações, e a redução percentual não se aplica a elas.

O AIM Score tem escala de 1 a 10 e não equivale à pontuação do Lighthouse. As médias por conjunto são calculadas neste estudo.

### Lighthouse por script e pelo Chrome DevTools

O estudo usa o Lighthouse pela API do Node.js, para padronizar as execuções. Os resultados podem diferir dos obtidos no painel do Chrome DevTools porque:

- a versão do Lighthouse embutida no Chrome pode ser outra;
- no painel, extensões e o perfil do usuário podem interferir;
- o painel usa, por padrão, a emulação de celular, e os scripts usam a configuração de computador, sem limitação de rede.

## Métricas e fórmulas

| Indicador | Fórmula | Regras |
|---|---|---|
| Pontuação do Lighthouse | Mediana de 3 execuções válidas | Com menos de 3 válidas, fica pendente. Execução com erro é inválida e nunca vale zero. |
| Variação da pontuação | Depois − antes | Em pontos, e não em percentual. |
| Redução | ((antes − depois) ÷ antes) × 100 | Por ferramenta e métrica. Não se aplica se "antes" for zero. |
| Cobertura estrita (principal) | Falhas com detecção completa ÷ 11 × 100 | Alertas não contam. |
| Cobertura ampliada (complementar) | Falhas com detecção completa ou parcial ÷ 11 × 100 | Alertas não contam. |
| Concordância entre Lighthouse e axe-core | Falhas com o mesmo estado ÷ 11 × 100 | Não é confirmação independente. |

Regras adicionais:

- **Regras e elementos** são contagens distintas. Uma regra violada pode afetar vários elementos.
- **Execução representativa.** Os detalhes do Lighthouse vêm da primeira execução com pontuação igual à mediana.
- **Natureza da regra.** O Lighthouse também reprova boas práticas e itens da WCAG 2.2. O estudo apresenta o total da ferramenta e, à parte, só as auditorias ligadas a critérios A e AA da WCAG 2.1.
- **Contagem por princípio.** Cada falha conta uma vez, pelo critério principal. Cada regra conta uma vez por página, pelo primeiro critério A ou AA associado.
- **Arredondamento.** Percentuais com uma casa decimal.
- **Datas.** Os relatórios originais guardam data e hora em UTC. A exibição, os nomes das sessões e a comparação de datas usam o horário de Brasília.
- **Dados ausentes** aparecem como pendentes e nunca como zero.
- **Sensibilidade, especificidade, precisão e acurácia** não são calculadas. O estudo não tem uma referência completa e independente de todos os elementos.

## Matriz de detecção

A matriz representa **só a capacidade de sinalização das ferramentas** em relação às falhas previstas no catálogo do protótipo. As páginas do W3C são analisadas em separado e não entram nela.

| Situação | Regra |
|---|---|
| Detecção completa | Todos os elementos catalogados foram apontados como violação |
| Detecção parcial | Só parte dos elementos foi apontada |
| Alerta ou apontamento inconclusivo | Nenhum elemento apontado como violação, mas há um aviso relacionado à falha |
| Não sinalizada | Nenhum apontamento nem aviso relacionado |

O catálogo é uma referência de implementação, e não uma comprovação independente de todas as barreiras. Por isso, uma falha não sinalizada não é chamada de falso negativo confirmado.

### Ligação entre apontamento e falha

Uma falha é considerada apontada quando o elemento informado pela ferramenta corresponde ao seletor do catálogo **e** a regra se refere a um critério da falha. A ligação é feita na auditoria ou na importação e gravada em `sessao.json`, sem alterar o relatório original.

O WAVE é a exceção, porque as capturas não têm seletores. A ligação usa o tipo de item, o critério e a quantidade por página. A importação para se houver mais erros do que elementos catalogados.

### Classificação do WAVE

A classificação é conservadora e está em `data/catalog/wave.json`.

| Falhas | Situação | Efeito na cobertura |
|---|---|---|
| F1, F2, F3 | Detecção completa | Estrita e ampliada |
| F4 | Três campos como erro e um como alerta: detecção parcial | Só ampliada |
| F7 | Alerta geral de estrutura de títulos | Nenhum |
| F8, F9 | Apontamentos inconclusivos | Nenhum |
| F10 | Alerta de tabela de layout, associado a evidência estrutural complementar na versão corrigida | Nenhum |
| F5, F6, F11 | Não sinalizadas | Nenhum |

Pontos que exigiram interpretação:

1. **Critérios.** Eles não aparecem nas capturas e vêm da documentação pública do WebAIM.
2. **F4.** Se alertas contassem como detecção, a F4 seria completa. A regra foi mantida.
3. **F8.** O alerta de links redundantes se refere ao critério 2.4.4, mas descreve outro problema e aparece cinco vezes em cada versão.
4. **F9.** A ausência de regiões não comprova a ausência de um mecanismo para ignorar blocos.
5. **Versão e navegador.** Não constam das capturas e aparecem como não informados.

### Reteste e cenário complementar

Um reteste é uma segunda avaliação da mesma página na extensão axe DevTools, com o sufixo `-reteste` no nome do arquivo. Regras:

1. A coleta original é o resultado principal. O reteste não altera a matriz, as coberturas, os gráficos nem os totais.
2. No cenário complementar, o reteste **substitui** o relatório original da mesma página. Os dois nunca são somados.
3. Os dois relatórios são preservados e comparados lado a lado.
4. A diferença entre eles não é atribuída a uma causa única, porque as condições não foram controladas isoladamente.

O único reteste é o do Início não acessível. O cenário complementar tem 82 ocorrências, contra 78 na coleta original. Os elementos apontados da F7 passam de 8 de 15 (53,3%) para 12 de 15 (80,0%), e a detecção continua parcial.

## Conferência da implementação

Dois scripts do projeto conferem, por código, se o protótipo foi construído como previsto:

- `npm run audit:control` executa testes do Playwright, que verificam cada falha na versão não acessível e cada correção na acessível;
- `npm run audit:contrast` calcula a razão de contraste das cores pela fórmula da WCAG. A razão é truncada na segunda casa, e a comparação com o limite usa o valor completo.

Eles são apoio ao desenvolvimento. Não são ferramentas do estudo, não comprovam as barreiras de forma independente e não alteram a matriz nem as coberturas.

## Tratamento dos dados

1. `data/raw`: relatórios originais, um diretório por sessão. Os scripts falham se o arquivo já existir.
2. `reports/axe/devtools`: relatórios originais da extensão, mantidos só na máquina do pesquisador.
3. `reports/wave`: capturas do WAVE e a transcrição delas.
4. `data/processed`: dados derivados, que podem ser gerados de novo. As cópias dos relatórios da extensão dependem dos originais.

O processamento usa a sessão mais recente de cada ferramenta e guarda um resumo SHA-256 do código dos protótipos. Se o código mudar depois da coleta, um aviso pede nova auditoria. Outro aviso aparece se as quatro ferramentas não tiverem sido executadas na mesma data. É o caso atual: o WAVE foi aplicado em 4 de dezembro de 2026, e as demais, em 3 de dezembro. A flexibilização dessa exigência está proposta em `academic/atualizacao-tcc.md` e depende da aprovação da orientação.
