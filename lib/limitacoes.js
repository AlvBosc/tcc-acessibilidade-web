/*
 * Limites de interpretação do estudo. O dashboard, o relatório e a planilha usam a
 * mesma lista. São condições da pesquisa, e não tarefas a cumprir.
 */

export const LIMITACOES = [
	["Escopo", "A pesquisa se restringe aos diagnósticos do Lighthouse, do axe-core, do axe DevTools e do WAVE, nas páginas, versões e condições registradas."],
	["Zero erros", "Nenhum erro detectado não significa acessibilidade integral. Significa que as regras executadas não apontaram problemas."],
	["Pontuação máxima", "Pontuação 100 no Lighthouse ou AIM Score 10 no WAVE não comprova conformidade com a WCAG 2.1 AA. As duas escalas não são equivalentes."],
	["Experiência de uso", "A comparação não mede diretamente a experiência de pessoas com deficiência."],
	["Unidades diferentes", "Cada ferramenta tem regras, categorias e unidades próprias. Os totais de ferramentas diferentes não são somados nem comparados entre si."],
	["Mecanismos comuns", "O axe-core e o axe DevTools compartilham o mecanismo de avaliação, e o Lighthouse usa regras do axe-core. A concordância entre eles não é uma confirmação independente."],
	["Regras com IA", "As regras avançadas do axe DevTools analisam a imagem da página com IA. O resultado pode variar entre execuções e com as dimensões da janela."],
	["Alertas", "Alertas e itens inconclusivos não equivalem a violações confirmadas. Eles são mantidos como a ferramenta os registrou e não contam como detecção."],
	["Falhas não sinalizadas", "F5, F6 e F11 não foram sinalizadas por nenhuma das quatro ferramentas. Isso ilustra os limites da automação e não comprova a inexistência das barreiras nem um falso negativo confirmado."],
	["Catálogo experimental", "F1 a F11 são as falhas previstas na implementação do protótipo. O catálogo não é uma comprovação independente de todas as barreiras."],
	["Cobertura", "As coberturas são resultados observados neste experimento, com 11 falhas. Não são medidas validadas de sensibilidade nem de eficácia universal, e não representam a WCAG inteira."],
	["Condições da coleta", "O WAVE foi aplicado um dia depois das demais ferramentas. A janela do axe DevTools variou, uma análise não tem captura visual, e as capturas do WAVE não informam versão, navegador nem dimensões."]
];
