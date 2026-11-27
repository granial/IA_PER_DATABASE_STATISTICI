// Valuta l'assistente su un elenco di domande con la risposta attesa.
// Va lanciato ogni volta che si cambiano guide, schede o sinonimi: dice se si è migliorato o peggiorato.
//
//   node strumenti/valuta.mjs [config] [domande]
//   (predefiniti: demo/config-demo.js e valutazione/domande.json)
//
// Formato di una domanda: { "domanda": "...", "atteso": "guida:<titolo>" | "scheda:<titolo>" | null }
// null significa che l'assistente NON deve rispondere (meglio "non lo so" che una risposta sbagliata).
import { readFileSync } from "node:fs";
import path from "node:path";
import { RADICE, caricaWidget, caricaConfig } from "./carica.mjs";

const fileConfig = process.argv[2] || path.join(RADICE, "demo/config-demo.js");
const fileDomande = process.argv[3] || path.join(RADICE, "valutazione/domande.json");

const widget = caricaWidget();
const config = caricaConfig(fileConfig);
const domande = JSON.parse(readFileSync(fileDomande, "utf8"));

const titoli = new Set([
  ...(config.guide || []).map((g) => "guida:" + g.titolo),
  ...(config.conoscenze || []).map((c) => "scheda:" + c.titolo),
]);

let giuste = 0;
const errori = [];
for (const { domanda, atteso } of domande) {
  if (atteso && !titoli.has(atteso)) {
    errori.push({ domanda, atteso, ottenuto: "(la risposta attesa non esiste nella configurazione)" });
    continue;
  }
  const r = widget.provaConfig(domanda, config);
  const ottenuto = r.fonte === "nessuna" ? null : `${r.fonte}:${r.riferimento}`;
  if (ottenuto === atteso) giuste++;
  else errori.push({ domanda, atteso, ottenuto });
}

const percentuale = Math.round((giuste / domande.length) * 100);
console.log(`Risposte giuste: ${giuste} su ${domande.length} (${percentuale}%)`);
for (const e of errori) {
  console.log(`\n✗ «${e.domanda}»\n   attesa:   ${e.atteso ?? "nessuna risposta"}\n   ottenuta: ${e.ottenuto ?? "nessuna risposta"}`);
}
process.exitCode = errori.length ? 1 : 0;
