/* Portas dos servidores locais: execuções simultâneas não podem interferir entre si. */

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { iniciarServidorLivre } from "../../lib/servidor.js";

test("porta ocupada: o segundo servidor usa outra porta e cada um entrega os próprios arquivos", async () => {
	const pastas = ["primeira", "segunda"].map((nome) => {
		const pasta = mkdtempSync(path.join(os.tmpdir(), "tcc-servidor-"));
		writeFileSync(path.join(pasta, "index.html"), nome);
		return pasta;
	});
	const ler = async ({ base }) => (await fetch(base)).text();

	const primeiro = await iniciarServidorLivre({ raiz: pastas[0] });
	const segundo = await iniciarServidorLivre({ raiz: pastas[1], porta: primeiro.porta });

	assert.notEqual(segundo.porta, primeiro.porta);
	assert.deepEqual([await ler(primeiro), await ler(segundo)], ["primeira", "segunda"]);

	// Depois do encerramento, a porta volta a ficar disponível.
	await primeiro.encerrar();
	const terceiro = await iniciarServidorLivre({ raiz: pastas[0], porta: primeiro.porta });
	assert.equal(terceiro.porta, primeiro.porta);

	await Promise.all([segundo.encerrar(), terceiro.encerrar()]);
	pastas.forEach((pasta) => rmSync(pasta, { recursive: true }));
});
