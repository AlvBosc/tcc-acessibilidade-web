# Arquitetura

O projeto é formado por arquivos estáticos e scripts Node.js. Não há banco de dados, servidor de aplicação, autenticação ou serviço pago.

```mermaid
flowchart LR
	C[data/catalog<br>falhas, páginas, critérios, WAVE]
	P[prototypes]
	W[Páginas do W3C]
	S[scripts de auditoria]
	R[data/raw e reports<br>relatórios originais]
	A[reports/axe/devtools<br>originais da extensão]
	I[import-axe-devtools.js]
	V[reports/wave<br>capturas e transcrição]
	J[import-wave.js]
	X[process-results.js]
	D[data/processed]
	H[Dashboard]
	E[Planilha, relatórios e quadros]

	C --> S
	P --> S
	W --> S
	S --> R
	R --> X
	A --> I
	C --> I
	I -->|cópias sem dados pessoais| X
	V --> J
	C --> J
	J -->|valores conferidos| X
	C --> X
	X --> D
	D --> H
	D --> E
```

## Diretórios

| Diretório | Responsabilidade |
|---|---|
| `prototypes/` | As duas versões do site e os arquivos compartilhados |
| `data/catalog/` | Fonte única de falhas, páginas, critérios e tipos de item do WAVE |
| `data/raw/` | Dados originais das auditorias, um diretório por sessão |
| `data/processed/` | Dados derivados, em JSON e CSV |
| `lib/` | Cálculos e formatos comuns |
| `scripts/` | Comandos npm |
| `dashboard/` | Interface de resultados |
| `tests/` | Testes de unidade, testes com Playwright e resumos de integridade |
| `reports/` | Relatórios HTML, capturas, planilhas e gráficos |
| `historico/` | Cópia local dos componentes retirados na versão 2.0.0. Fica fora do Git e da publicação, e nenhum script a lê |
| `site/` | Página de apresentação para publicação |
| `docs/` e `academic/` | Documentação técnica e textos de apoio ao TCC |

## Decisões

1. **Catálogo único.** Testes, scripts, dashboard, planilha e documentos leem os mesmos arquivos de `data/catalog`. Isso evita descrições divergentes da mesma falha.
2. **Cálculo em um só lugar.** `lib/indicadores.js` e `lib/consolidacao.js` são usados pelo Node.js e pelo dashboard. Os números são os mesmos em todas as saídas.
3. **Estilo compartilhado.** `prototypes/shared/assets/base.css` define o layout das duas versões. As diferenças de contraste e foco ficam no `css/estilo.css` de cada uma.
4. **Servidor e gráficos próprios.** São pequenos, legíveis e dispensam bibliotecas.
5. **Importação separada.** Os relatórios da extensão axe DevTools contêm o e-mail da conta. Os originais ficam fora do Git, e o processamento lê as cópias de `data/processed/axe-devtools`. Assim, o repositório público permite refazer os cálculos sem expor dados pessoais.
6. **Transcrição conferida.** Não há relatório exportado do WAVE. A transcrição fica junto das capturas, com o SHA-256 de cada uma, e a importação para se um subtotal não bater. Os tipos, os critérios e a classificação das falhas ficam em `data/catalog/wave.json`.
7. **Chrome instalado.** Lighthouse e Playwright usam o mesmo navegador.
8. **Dashboard só de consulta.** Ele não tem formulários de registro nem guarda dados no navegador. Todos os números vêm dos relatórios das ferramentas.
9. **Limitações em um só lugar.** O dashboard, o relatório e a planilha leem `lib/limitacoes.js`.
10. **Integridade testada.** `tests/referencia/integridade.json` guarda o SHA-256 dos relatórios, das evidências e dos protótipos. Um teste falha se algum mudar.
11. **Portas sem conflito.** `iniciarServidorLivre`, em `lib/servidor.js`, evita que auditorias, importações e testes simultâneos disputem a mesma porta ou leiam o servidor de outro processo.

## Adaptações da estrutura de referência

| Previsto | Adotado | Motivo |
|---|---|---|
| `tests/lighthouse`, `tests/axe`, `tests/contrast` | `scripts/` | São coletas de dados, e não testes com aprovação ou reprovação. |
| `collect-results.js` e `normalize-results.js` | `process-results.js` e `lib/normalizacao.js` | As duas etapas são executadas em conjunto. |
| — | `lib/`, `site/` e `data/catalog/` | Reúnem cálculos comuns, a página de apresentação e o catálogo. |

## Dependências

Todas são de desenvolvimento e têm versão fixa. Os protótipos e o dashboard não usam bibliotecas.

| Pacote | Versão | Finalidade | Licença |
|---|---|---|---|
| `lighthouse` | 13.7.0 | Auditoria de acessibilidade | Apache-2.0 |
| `chrome-launcher` | 1.2.3 | Abrir o Chrome com perfil novo | Apache-2.0 |
| `@playwright/test` | 1.65.2 | Testes e controle do navegador | Apache-2.0 |
| `axe-core` | 4.14.1 | Motor de regras de acessibilidade | MPL-2.0 |
| `@axe-core/playwright` | 4.14.1 | Integração do axe-core com o Playwright | MPL-2.0 |
| `exceljs` | 4.4.0 | Geração da planilha XLSX | MIT |

O Lighthouse 13.7.0 depende da mesma versão do axe-core usada no projeto. Na instalação, o `npm audit` informou duas vulnerabilidades moderadas, ligadas ao pacote `uuid`, usado pelo `exceljs`. Elas não fazem parte dos arquivos publicados. Não use `npm audit fix --force`, que trocaria as versões fixadas.
