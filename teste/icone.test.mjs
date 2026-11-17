// node teste/icone.test.mjs — U.icone (1.8.0): SVG de 16 px na cor do texto, nome desconhecido devolve "".
import { readFileSync } from "node:fs";
import vm from "node:vm";
const ctx = { window: { Nitron: {} }, document: { addEventListener() {} }, Object, String, JSON };
ctx.window.window = ctx.window;
vm.runInNewContext(readFileSync(new URL("../src/ui.js", import.meta.url), "utf8"), ctx);
const icone = ctx.window.Nitron.ui.icone;
const falhas = [];
const ver = (cond, msg) => { if (!cond) falhas.push(msg); };
for (const n of icone.nomes) {
  const s = icone(n);
  ver(/^<svg viewBox="0 0 24 24" width="16" height="16"[^>]*stroke="currentColor"[^>]*aria-hidden="true">/.test(s), n + ": cabeçalho do svg");
  ver(s.endsWith("</svg>") && (s.match(/<path d="[^"<>]+"\/>/g) || []).length >= 1, n + ": sem path válido");
}
ver(icone("nao-existe") === "", "nome desconhecido tem que voltar vazio");
ver(!icone.nomes.includes("mais"), "sem ícone de '+' (texto não é ícone)");
for (const n of ["ok", "x", "clipe", "arquivar", "abrir", "atualizar", "caminhao", "prancheta"]) ver(icone.nomes.includes(n), "falta " + n);
console.log(falhas.length ? falhas.join("\n") : `${icone.nomes.length} ícones ok`);
process.exit(falhas.length ? 1 : 0);
