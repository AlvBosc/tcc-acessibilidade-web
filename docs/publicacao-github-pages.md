# Versionamento e publicação no GitHub Pages

Nada foi publicado. O repositório Git local foi iniciado, sem commits e sem repositório remoto.

## 1. Primeiro commit

O Git ainda não tem identidade configurada neste computador. O nome e o e-mail ficam visíveis em repositórios públicos. O GitHub oferece um endereço `noreply` em Settings, Emails.

```bash
git config user.name "Seu nome"
git config user.email "ID+usuario@users.noreply.github.com"
git add .
git status
git commit -m "Versão inicial da prova de conceito"
```

Confira no `git status` se o PDF do TCC **não** aparece. Ele está no `.gitignore`. Confira também se os JSON de `reports/axe/devtools/` não aparecem: eles contêm o e-mail da conta usada na extensão. As cópias publicáveis estão em `data/processed/axe-devtools/`. As pastas `historico/` também ficam fora do Git.

## 2. O que fica visível

Em um repositório público, todos os arquivos versionados podem ser lidos, inclusive `docs/`, `data/raw/` e `reports/`. Os textos de `academic/`, os documentos internos `CLAUDE.md`, `TASKS.md` e `ENTREGA.md` e as pastas `historico/` estão no `.gitignore` e ficam só na cópia local.

O **site** publicado contém só a pasta `dist`: apresentação, protótipos e, se desejado, o dashboard com os dados processados.

## 3. Branches

| Branch | Uso |
|---|---|
| `main` | Versão estável, usada na publicação |
| `desenvolvimento` | Alterações em andamento |

As duas versões do protótipo ficam em **diretórios separados** na mesma branch, como prevê a seção 7.5 do TCC. Assim, elas são publicadas ao mesmo tempo e podem ser comparadas com:

```bash
git diff --no-index prototypes/non-accessible prototypes/accessible
```

Marque a versão avaliada com uma etiqueta, para ligar os resultados ao código:

```bash
git tag -a coleta-2026-12 -m "Código avaliado na coleta de dezembro de 2026"
```

## 4. Envio ao GitHub

Crie um repositório vazio no GitHub e execute:

```bash
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
git push --tags
```

## 5. Publicação

1. No repositório, abra **Settings**, **Pages** e escolha **GitHub Actions** em Source.
2. Abra **Actions**, selecione **Publicar no GitHub Pages** e clique em **Run workflow**.
3. Desmarque a opção do dashboard se quiser publicar só os protótipos.

O workflow é manual. Um push não publica nada.

Endereços resultantes:

- `https://USUARIO.github.io/REPOSITORIO/`: apresentação
- `https://USUARIO.github.io/REPOSITORIO/prototypes/non-accessible/`
- `https://USUARIO.github.io/REPOSITORIO/prototypes/accessible/`
- `https://USUARIO.github.io/REPOSITORIO/dashboard/`

O aviso sobre as falhas intencionais fica na página de apresentação, fora das páginas auditadas, para não interferir nos resultados.

## 6. Conferência

Antes de publicar, execute `npm run build`. O comando recusa PDFs, endereços de e-mail e caminhos locais na pasta `dist`. O teste `publicacao.spec.js` abre o site em um subcaminho, como no GitHub Pages.

Depois de publicar, percorra os links da apresentação e, se quiser, repita as auditorias com `TCC_BASE_URL`, conforme o [manual do pesquisador](manual-pesquisador.md).
