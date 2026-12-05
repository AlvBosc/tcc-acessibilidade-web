# Manual do pesquisador

## Pré-requisitos

- Windows 10 ou 11
- Node.js 22.19 ou superior (o projeto foi executado com a versão 24)
- Google Chrome instalado
- Visual Studio Code, para edição
- Excel ou LibreOffice, para a planilha

## Instalação

No terminal do Visual Studio Code, na pasta do projeto:

```bash
npm ci
```

O projeto usa o Chrome instalado, então não é preciso baixar navegadores do Playwright.

A pasta está no OneDrive. Se a instalação ficar lenta ou falhar por arquivo em uso, pause a sincronização durante o `npm ci`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre o servidor local em `http://127.0.0.1:4173` |
| `npm test` | Executa todos os testes |
| `npm run test:unit` | Testa fórmulas, normalização, integridade dos dados, planilha e documentos |
| `npm run test:functional` | Testa protótipos, equivalência, dashboard e publicação |
| `npm run test:accessibility` | Testa falhas, correções e interfaces |
| `npm run audit:all` | Nova coleta com Lighthouse e axe-core, conferências do protótipo e processamento, em uma sessão |
| `npm run audit:lighthouse` | Três execuções do Lighthouse por página |
| `npm run audit:axe` | axe-core nas dez páginas, com capturas |
| `npm run audit:contrast` | Cálculo do contraste dos protótipos, para conferir a implementação |
| `npm run audit:control` | Conferência automatizada da implementação das falhas e correções |
| `npm run audit:bad-reports` | Relatórios oficiais da demonstração do W3C |
| `npm run import:axe-devtools` | Importa os relatórios exportados pela extensão axe DevTools |
| `npm run import:wave` | Confere a transcrição das capturas do WAVE e grava os dados padronizados |
| `npm run check:urls` | Disponibilidade das páginas externas |
| `npm run results:process` | Processa os resultados das quatro ferramentas |
| `npm run reports:generate` | Relatório HTML comparativo e gráficos em SVG |
| `npm run spreadsheet:generate` | Planilha XLSX em um arquivo novo. As anteriores vão para `reports/comparison/historico/` |
| `npm run docs:generate` | Catálogo, critérios, matriz e quadros |
| `npm run build` | Monta a pasta `dist` para publicação |

`npm run audit:all` leva cerca de dez minutos. Ele **não** executa as extensões WAVE e axe DevTools, que têm importação própria. As coletas estão concluídas, então o comando só é necessário se o código dos protótipos mudar.

As auditorias, as importações e os testes podem ser executados com o `npm run dev` aberto. As auditorias preferem a porta 4173 e usam outra se ela estiver ocupada. Os testes usam uma porta livre a cada execução. Evite mudar arquivos do projeto durante uma auditoria.

## Onde estão os resultados

| Conteúdo | Local |
|---|---|
| Relatórios originais em JSON | `data/raw/<ferramenta>/<sessão>/` |
| Relatórios do Lighthouse em HTML | `reports/lighthouse/<sessão>/` |
| Relatórios do axe-core em HTML | `reports/axe/<sessão>/` |
| Capturas das páginas | `reports/screenshots/<sessão>/` |
| Dados consolidados | `data/processed/resultados.json` |
| Tabelas em CSV | `data/processed/csv/` |
| Relatório comparativo, gráficos e planilha atual | `reports/comparison/` |
| Planilhas e relatório de versões anteriores | `reports/comparison/historico/` |
| Capturas do WAVE e transcrição | `reports/wave/` |
| Dados padronizados do WAVE | `data/processed/wave/` |
| Relatórios originais do axe DevTools (não publicar) | `reports/axe/devtools/` |
| Cópias sem dados pessoais e ligação com as falhas | `data/processed/axe-devtools/` |

## Atualizar as saídas

Os comandos usam os relatórios preservados e não executam nova auditoria:

```bash
npm run results:process
npm run reports:generate
npm run docs:generate
npm run spreadsheet:generate
```

Depois, recarregue o dashboard. Se houver novos relatórios do axe DevTools, execute antes `npm run import:axe-devtools`. Se a transcrição do WAVE mudar, execute `npm run import:wave`. O dashboard só consulta os resultados e não guarda dados no navegador.

## Repetir uma auditoria

Cada execução cria uma sessão nova, e as anteriores são preservadas. O processamento usa a mais recente. Para analisar uma sessão específica, no PowerShell:

```powershell
$env:TCC_SESSAO_ANALISE = "2026-12-02T21-45-00"
npm run results:process
Remove-Item Env:TCC_SESSAO_ANALISE
```

Para auditar o protótipo publicado em vez do local:

```powershell
$env:TCC_BASE_URL = "https://usuario.github.io/repositorio/"
npm run audit:all
Remove-Item Env:TCC_BASE_URL
```

## Problemas comuns

| Sintoma | Solução |
|---|---|
| `EADDRINUSE` no `npm run dev` | Já há um servidor na porta 4173. Use-o ou encerre-o. Para outra porta, no PowerShell: `$env:PORT = "4180"; npm run dev`. |
| "Os testes não foram executados e nada foi registrado" | O ambiente impediu o controle experimental. Leia o motivo na mensagem e repita `npm run audit:control`. |
| O dashboard não carrega ao abrir o arquivo direto | Use `npm run dev`. O navegador bloqueia módulos em `file://`. |
| Execução inválida no Lighthouse | Confira a internet e repita a coleta completa. A execução fica registrada como inválida. |
| Aviso de código alterado | Os protótipos mudaram depois da coleta. Execute `npm run audit:all`. |
| A importação do WAVE para | Leia no terminal a categoria em que o subtotal diverge e confira a transcrição com a captura. |
| Teste de integridade reprovado | Um relatório, uma captura ou um arquivo de `prototypes/` mudou. Restaure o original. Se a mudança nos protótipos for intencional, refaça as coletas e atualize `tests/referencia/integridade.json`. |

## Cuidado com as falhas experimentais

A pasta `prototypes/non-accessible` tem erros de propósito. Não use formatadores com correção automática, sugestões de acessibilidade do editor ou agentes de revisão nessa pasta. Se algo mudar, `npm run test:accessibility` indica qual falha deixou de existir.
