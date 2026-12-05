/* Servidor de desenvolvimento: npm run dev */

import { iniciarServidor } from "../lib/servidor.js";
import { RAIZ } from "../lib/arquivos.js";

const porta = Number(process.env.PORT ?? 4173);

await iniciarServidor({ raiz: RAIZ, porta });

console.log(`Servidor iniciado em http://127.0.0.1:${porta}`);
console.log(`  Apresentação:          http://127.0.0.1:${porta}/site/`);
console.log(`  Versão não acessível:  http://127.0.0.1:${porta}/prototypes/non-accessible/`);
console.log(`  Versão acessível:      http://127.0.0.1:${porta}/prototypes/accessible/`);
console.log(`  Dashboard:             http://127.0.0.1:${porta}/dashboard/`);
console.log("Pressione Ctrl+C para encerrar.");
