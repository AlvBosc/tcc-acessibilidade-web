# Evidências do WAVE

- `screenshots/`: 32 capturas feitas pelo pesquisador na madrugada de 4 de dezembro de 2026. São a evidência primária e não devem ser alteradas nem substituídas.
- `resultados-wave.json`: transcrição das capturas, com o SHA-256 de cada uma.

As capturas não mostram a versão da extensão, o navegador, o endereço, o horário nem os seletores. O campo `gravadoEm` é o horário em que o arquivo foi gravado no computador.

Para conferir a transcrição e gerar os dados padronizados:

```bash
npm run import:wave
npm run results:process
```

O procedimento está em `docs/protocolo-testes.md`.
