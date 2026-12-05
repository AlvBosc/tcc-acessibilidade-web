# Limitações

O escopo da pesquisa é restrito aos diagnósticos de quatro ferramentas automatizadas. Os itens abaixo são limites de interpretação do estudo, e não tarefas a cumprir. Os principais também aparecem no dashboard, no relatório e na planilha, a partir de `lib/limitacoes.js`.

## Das ferramentas automáticas

- Pontuação 100 no Lighthouse não representa conformidade integral com a WCAG. A nota é uma média ponderada das auditorias que a ferramenta consegue executar.
- Zero erros não significa acessibilidade integral. A ausência de violações detectadas não comprova a ausência de barreiras.
- Critérios sobre significado, ordem, foco, interação e mudança de estado são pouco alcançados pelas regras automatizadas.
- Cada ferramenta usa regras, categorias e unidades próprias. Os totais não são equivalentes nem podem ser somados.
- Alertas e itens inconclusivos não equivalem a violações.
- O Lighthouse usa o axe-core internamente. Os dois não são medições independentes, e a concordância entre eles é esperada.
- As regras ativas variam entre as ferramentas. O Lighthouse ativa `td-has-header`, que está entre as regras experimentais do axe-core e não é executada pelo filtro de etiquetas usado no estudo.
- O axe-core dos scripts (4.14.1) e o da extensão axe DevTools (4.13.0) têm versões diferentes e podem dar resultados diferentes.
- A regra `advanced/heading-markup` usa IA sobre a imagem da página. A própria ferramenta a identifica como não determinística. A confiança que ela informa não é uma medida de acerto deste estudo.
- Uma falha não sinalizada não é um falso negativo confirmado. O estudo não tem uma referência independente para essa conclusão.

## Do estudo

- A avaliação é só automatizada. Ela não mede a usabilidade nem a experiência de pessoas com deficiência.
- F5, F6 e F11 não foram sinalizadas por nenhuma das quatro ferramentas. O resultado ilustra os limites da automação, mas não comprova a inexistência das barreiras.
- As 11 falhas foram escolhidas e implementadas pelo próprio pesquisador. O catálogo é uma referência de implementação, e não uma comprovação independente de todas as barreiras.
- O quadro da seção 7.5 do TCC define os nomes de F1 a F11. A associação com critérios e elementos é uma operacionalização deste projeto, ainda não aprovada pela orientação. Outro conjunto de falhas daria outra cobertura.
- As coberturas são resultados deste experimento. Não são medidas validadas de sensibilidade nem de eficácia universal, e não representam a WCAG inteira. Com 11 itens, cada falha representa 9,1 pontos percentuais.
- As falhas F7 e F9 são dependentes: títulos semânticos já seriam um mecanismo aceito para ignorar blocos.
- A falha F5 atinge dois critérios, 2.1.1 e 4.1.2. A matriz conta a falha uma vez.
- A página inicial tem 8 das 11 falhas. F4, F10 e F11 dependem das páginas complementares.
- O protótipo é pequeno, estático e fictício. Não há vídeos, janelas modais nem componentes complexos.
- Os resultados valem para as páginas, versões, janela e data registradas.

## Das páginas do W3C

- A demonstração substitui as páginas do gov.br, que estavam indisponíveis. Veja [substituicao-paginas.md](substituicao-paginas.md).
- É um material didático em inglês, baseado na WCAG 2.0, e não uma aplicação real em uso.
- A moldura do W3C faz parte das páginas e afeta a pontuação.
- Os relatórios oficiais informam o resultado por critério, e não por elemento. A comparação com as ferramentas também é feita por critério: apontar um critério não significa encontrar todos os problemas dele.

## Da coleta com a extensão axe DevTools

- **Dimensões diferentes.** A área analisada tinha 1365 pixels de largura no Início não acessível, na coleta original, e 887 pixels em Sobre, Dados, Contato e na página não acessível do W3C. No reteste do Início, a largura foi de 967 pixels, ainda diferente das demais. Os scripts usam 1350 × 940. As regras convencionais leem o código, mas as avançadas analisam a imagem da página e podem ser afetadas.
- **Início sem captura visual.** Na coleta original, as ocorrências do Início não acessível não têm endereço de captura, ao contrário das outras quatro páginas com ocorrências. A regra avançada não apontou nenhum dos cinco títulos dessa página. Não é possível saber, pelo relatório, se ela foi executada. Por isso, a falta de apontamento da F7 no relatório original do Início é inconclusiva.
- **Reteste do Início.** Feito às 23h54 do mesmo dia, com 967 pixels de largura e com captura visual. As seis ocorrências convencionais permaneceram inalteradas. A regra avançada apontou quatro dos cinco títulos.
- **Causa não isolada.** Entre o original e o reteste, mudaram ao menos a largura e a presença da captura visual, e a regra não é determinística. Sem controle isolado das variáveis, a diferença não pode ser atribuída só às dimensões da janela.
- **Reteste em uma só página.** As outras páginas não foram reavaliadas. O cenário complementar, portanto, reúne condições diferentes e não substitui o resultado principal.
- **Relatórios sem ocorrências.** A extensão só informa as dimensões e a captura junto das ocorrências. Nas cinco páginas com zero ocorrências, não se sabe se as regras avançadas foram executadas.
- **Sem repetições nas mesmas condições.** Não foi medida a variação das regras avançadas entre execuções.
- **Versão do Chrome.** Os relatórios da extensão não a informam.
- **Parâmetro no endereço.** As páginas do W3C foram abertas com `?utm_source=chatgpt.com`. Em 3 de dezembro de 2026, o HTML recebido com e sem o parâmetro era idêntico nas duas páginas.
- **Código avaliado.** A importação registra o resumo do código dos protótipos. Ele é igual ao das auditorias de 2 e de 3 de dezembro.

## Da coleta com a extensão WAVE

- **Data diferente.** O WAVE foi aplicado na madrugada de 4 de dezembro de 2026, e as demais ferramentas, em 3 de dezembro. O TCC prevê a mesma data. A flexibilização está proposta, sem aprovação, e o requisito não está atendido.
- **Metadados ausentes.** As capturas não mostram a versão da extensão, a do navegador, a janela, o endereço da página nem o horário. A página é identificada só pelo nome do arquivo. Os arquivos foram gravados entre 0h25 e 2h23, mas esses não são os horários das análises.
- **Transcrição.** Os valores foram transcritos das imagens. A conferência com as capturas e a soma dos subtipos reduzem o risco de erro, mas não há relatório exportado para comparar.
- **Sem seletores.** Não é possível confirmar, pela evidência, quais elementos foram apontados. A ligação com as falhas usa o tipo e a quantidade.
- **Alertas.** Os 62 alertas são apresentados como a ferramenta os registrou, 20 no protótipo e 42 no W3C. O estudo não conclui se cada um corresponde a uma barreira.
- **Recursos não listados.** O protótipo acessível tem link para pular o menu e uma região de status. O WAVE não listou os tipos "Skip link" e "ARIA alert or live region" nessas páginas. A causa não foi investigada. A ausência de um tipo não prova a ausência do recurso.
- **ARIA e estrutura.** Mais itens reconhecidos não significam, por si, maior acessibilidade.
- **AIM Score.** É um índice próprio da ferramenta. As médias gerais deste estudo reúnem quatro páginas do protótipo e uma do W3C por versão.
- **Uma execução por página.** Não foi medida a variação entre execuções.

## Do ambiente

- Os protótipos foram auditados em servidor local. A versão publicada pode ser auditada com a variável `TCC_BASE_URL`.
- O LibreOffice não estava instalado. A planilha foi recalculada só no Excel.
- As extensões WAVE e axe DevTools não são executadas pelos scripts. Elas foram acionadas pelo pesquisador, e o diagnóstico é das ferramentas.
- O Chrome se atualiza sozinho. A versão usada fica registrada em cada sessão.

## Pendências de aprovação

Três decisões dependem da orientação: a mudança de escopo para avaliação exclusivamente automatizada, o catálogo F1 a F11 e a flexibilização da exigência de mesma data. Nenhuma delas tem aprovação registrada até o momento. A substituição das páginas do gov.br já foi aprovada.
