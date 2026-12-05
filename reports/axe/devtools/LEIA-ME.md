# Relatórios originais do axe DevTools

Os arquivos JSON desta pasta foram exportados pela extensão e são a fonte primária dos resultados. Não os edite nem renomeie.

Eles contêm o e-mail da conta usada na extensão e endereços de capturas no serviço da Deque. Por isso, estão no `.gitignore` e **não devem ser publicados**. Guarde uma cópia de segurança fora do repositório.

O arquivo `axe-devtools-prototipo-nao-acessivel-reteste.json` é a segunda avaliação do Início não acessível. O sufixo `-reteste` faz a importação tratá-lo como complementar, sem somar suas ocorrências às do original.

As cópias sem esses dados, com os mesmos resultados, ficam em `data/processed/axe-devtools`. Para gerá-las de novo:

```bash
npm run import:axe-devtools
npm run results:process
```

O arquivo `sessao.json` daquela pasta guarda o resumo SHA-256 de cada original.
