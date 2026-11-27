// Legge i dati d'uso raccolti dal server e dice cosa migliorare:
// domande senza risposta, risposte bocciate, passi dove la gente si perde, guide rotte.
//
//   node strumenti/analizza.mjs [cartella-dati]      (predefinita: server/dati)
//
// Scrive anche candidati.json nella cartella dei dati: le domande reali da trasformare in casi di prova
// (si rilegge, si compila il campo "atteso" e si copiano in valutazione/domande.json).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { RADICE, caricaWidget } from "./carica.mjs";

const cartella = process.argv[2] || path.join(RADICE, "server/dati");
const widget = caricaWidget();

function leggi(nome) {
  const file = path.join(cartella, nome);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).flatMap((riga) => {
    try { return [JSON.parse(riga)]; } catch { return []; }
  });
}

const eventi = leggi("eventi.jsonl");
const ticket = leggi("ticket.jsonl");
const guideNuove = leggi("guide-registrate.jsonl");
if (!eventi.length) {
  console.log(`Nessun dato in ${cartella}. Avvia il server e usa l'assistente per raccoglierne.`);
  process.exit(0);
}

// Ricostruisce ogni conversazione: domanda -> risposta -> feedback -> esito del tour.
const conv = new Map();
const di = (id) => { if (!conv.has(id)) conv.set(id, { id }); return conv.get(id); };
for (const e of eventi) {
  if (!e.id) continue;
  const c = di(e.id);
  if (e.tipo === "domanda") c.domanda = e.domanda;
  if (e.tipo === "risposta") { c.fonte = e.fonte; c.riferimento = e.riferimento; }
  if (e.tipo === "feedback") c.utile = e.utile;
  if (e.tipo === "tour_completato") c.tour = "completato";
  if (e.tipo === "tour_abbandonato") c.tour = { passo: e.passo, di: e.di, etichetta: e.etichetta };
  if (e.tipo === "ticket") c.ticket = true;
}
const tutte = [...conv.values()].filter((c) => c.domanda);

const conta = (lista, chiave) => {
  const m = new Map();
  for (const x of lista) { const k = chiave(x); if (k != null) m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const pct = (n, tot) => (tot ? Math.round((n / tot) * 100) + "%" : "-");

// Raggruppa domande simili usando le stesse radici del widget ("fatture fornitori" = "fattura fornitore").
const chiaveDomanda = (d) => [...new Set(widget.parole(d))].sort().join(" ") || d;
function gruppi(lista) {
  const m = new Map();
  for (const c of lista) {
    const k = chiaveDomanda(c.domanda);
    if (!m.has(k)) m.set(k, { esempio: c.domanda, volte: 0 });
    m.get(k).volte++;
  }
  return [...m.values()].sort((a, b) => b.volte - a.volte);
}

const out = [];
const scrivi = (s = "") => out.push(s);

const senzaRisposta = tutte.filter((c) => c.fonte === "nessuna");
const bocciate = tutte.filter((c) => c.utile === false);
const conFeedback = tutte.filter((c) => typeof c.utile === "boolean");
const conTour = tutte.filter((c) => c.fonte === "guida" || c.fonte === "elemento" || c.tour);

scrivi("# Rapporto d'uso dell'assistente");
scrivi();
scrivi(`Domande: ${tutte.length} · Sessioni: ${new Set(eventi.map((e) => e.sessione)).size} · Ticket all'assistenza: ${ticket.length}`);
scrivi();
scrivi("## Da dove arrivano le risposte");
for (const [fonte, n] of conta(tutte, (c) => c.fonte || "senza esito")) scrivi(`- ${fonte}: ${n} (${pct(n, tutte.length)})`);
scrivi();
scrivi(`Valutate utili: ${conFeedback.filter((c) => c.utile).length} su ${conFeedback.length} con un voto (${pct(conFeedback.filter((c) => c.utile).length, conFeedback.length)})`);
scrivi(`Tour completati: ${conTour.filter((c) => c.tour === "completato").length} su ${conTour.length}`);

scrivi();
scrivi("## 1. Domande senza risposta → nuove guide o schede");
if (!senzaRisposta.length) scrivi("Nessuna.");
for (const g of gruppi(senzaRisposta).slice(0, 15)) scrivi(`- ${g.volte}× «${g.esempio}»`);

scrivi();
scrivi("## 2. Risposte bocciate (👎) → guida sbagliata o sinonimo mancante");
if (!bocciate.length) scrivi("Nessuna.");
for (const [rif, n] of conta(bocciate, (c) => `${c.fonte}: ${c.riferimento ?? "-"}`)) {
  const esempi = bocciate.filter((c) => `${c.fonte}: ${c.riferimento ?? "-"}` === rif).slice(0, 3).map((c) => `«${c.domanda}»`);
  scrivi(`- ${n}× ${rif} — es. ${esempi.join(", ")}`);
}

scrivi();
scrivi("## 3. Dove ci si perde nei tour → passo da spiegare meglio");
const abbandoni = tutte.filter((c) => c.tour && c.tour !== "completato");
if (!abbandoni.length) scrivi("Nessun abbandono.");
for (const [k, n] of conta(abbandoni, (c) => `${c.riferimento ?? "?"} → passo ${c.tour.passo}/${c.tour.di} «${c.tour.etichetta}»`)) {
  scrivi(`- ${n}× ${k}`);
}

scrivi();
scrivi("## 4. Elementi non trovati → il gestionale è cambiato, guida da aggiornare");
const nonTrovati = conta(eventi.filter((e) => e.tipo === "elemento_non_trovato"), (e) => `«${e.etichetta}» (schermata ${e.schermata || "-"})`);
if (!nonTrovati.length) scrivi("Nessuno.");
for (const [k, n] of nonTrovati) scrivi(`- ${n}× ${k}`);

scrivi();
scrivi("## 5. Guide registrate da rivedere e attivare");
if (!guideNuove.length) scrivi("Nessuna.");
for (const g of guideNuove) scrivi(`- «${g.titolo}»: ${g.passi.map((p) => p.testo).join(" › ")}`);

scrivi();
scrivi("## 6. Ticket: cosa l'assistente non ha saputo risolvere");
if (!ticket.length) scrivi("Nessuno.");
for (const t of ticket.slice(-10)) scrivi(`- «${t.domanda}» (risposta: ${t.risposta_assistente}${t.fermato_al_passo ? `, fermato al passo ${t.fermato_al_passo}` : ""})`);

const rapporto = out.join("\n");
console.log(rapporto);
writeFileSync(path.join(cartella, "rapporto.md"), rapporto + "\n");

// Le domande reali che non sono andate bene diventano nuovi casi di prova.
const candidati = gruppi([...senzaRisposta, ...bocciate]).map((g) => ({
  domanda: g.esempio, volte: g.volte, atteso: "DA COMPILARE: guida:<titolo> | scheda:<titolo> | null",
}));
// Resta nella cartella dei dati (fuori dal repository): sono domande vere degli utenti, vanno rilette prima di copiarle.
const fileCandidati = path.join(cartella, "candidati.json");
writeFileSync(fileCandidati, JSON.stringify(candidati, null, 2) + "\n");
console.log(`\nRapporto salvato in ${path.join(cartella, "rapporto.md")}`);
console.log(`${candidati.length} domande da trasformare in casi di prova in ${fileCandidati}`);
