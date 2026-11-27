// Testa il modello LLM sulla generazione di SQL (text-to-SQL) sul database gestionale.
// Per ogni domanda: chiede a Claude il SQL, lo esegue sul DB, mostra i risultati.
//
//   ANTHROPIC_API_KEY=... node strumenti/testa-llm.mjs [percorso-db]
//
// Richiede: npm install (nella root del progetto)
import Anthropic from "@anthropic-ai/sdk";
import Database from "better-sqlite3";
import { existsSync } from "node:fs";
import { percorsoDb, schemaPerLlm } from "../database/db.mjs";

const dbPath = process.argv[2] || percorsoDb();
if (!existsSync(dbPath)) {
  console.error(`Database non trovato: ${dbPath}`);
  console.error("Crealo prima con: npm run crea-db");
  process.exit(1);
}

const db = new Database(dbPath, { readonly: true });
const client = new Anthropic();
const MODELLO = process.env.AG_MODELLO || "claude-opus-5-5";

const SISTEMA = `Sei un assistente SQL per un gestionale italiano. Converti le domande in query SQLite.

Rispondi ESCLUSIVAMENTE con JSON in questo formato:
{ "sql": "...", "spiegazione": "..." }

- sql: una sola query SELECT valida per SQLite, oppure null se non traducibile
- spiegazione: frase breve in italiano che spiega cosa fa la query
- Usa SOLO SELECT (mai DROP/DELETE/UPDATE/INSERT/ALTER/CREATE/ATTACH/PRAGMA write)
- Usa solo tabelle e colonne dello schema
- Aggiungi LIMIT 100 se la query può restituire molte righe
- ROUND(x,2) per gli importi; strftime('%Y', col) per l'anno`;

const SCHEMA_TESTO = schemaPerLlm();

function sqlSicuro(sql) {
  if (!sql || typeof sql !== "string") return false;
  const u = sql.trim().toUpperCase();
  if (!u.startsWith("SELECT")) return false;
  return !/\b(DROP|DELETE|UPDATE|INSERT|ALTER|CREATE|ATTACH|DETACH|PRAGMA|VACUUM)\b/.test(u);
}

function formataRisultato(colonne, righe) {
  if (!righe.length) return "  (nessun risultato)";
  const larghe = colonne.map((c, i) =>
    Math.max(c.length, ...righe.map((r) => String(r[i] ?? "").length), 4)
  );
  const sep  = "+-" + larghe.map((l) => "-".repeat(l)).join("-+-") + "-+";
  const riga = (vals) => "| " + vals.map((v, i) => String(v ?? "").padStart(larghe[i])).join(" | ") + " |";
  return [sep, riga(colonne), sep, ...righe.map(riga), sep].join("\n  ");
}

const DOMANDE = [
  "Quali sono i 5 fornitori a cui ho speso di più nel 2024?",
  "Quanto devo ancora pagare di fatture non saldate?",
  "Quali fatture sono già scadute (non pagate e data scadenza passata)?",
  "Mostrami l'andamento del prezzo unitario della carta A4 mese per mese.",
  "Ci sono articoli con prezzi anomali? (scostamento >20% rispetto alla media storica)",
  "Qual è la spesa totale per categoria di fornitore nel 2024?",
  "Qual è l'IVA totale che ho pagato per trimestre nel 2024?",
  "Quali fornitori non hanno fatturato negli ultimi 60 giorni?",
  "Per quali articoli acquisto da più di un fornitore? Mostrami il confronto prezzi medi.",
  "Quali ordini sono ancora in sospeso (non consegnati né annullati)?",
];

console.log(`Modello: ${MODELLO}`);
console.log(`Database: ${dbPath}`);
console.log("─".repeat(70));

let ok = 0, ko = 0;

for (let i = 0; i < DOMANDE.length; i++) {
  const domanda = DOMANDE[i];
  console.log(`\n[${i + 1}/${DOMANDE.length}] ${domanda}`);

  let risposta;
  try {
    risposta = await client.messages.create({
      model: MODELLO,
      max_tokens: 2000,
      system: [
        { type: "text", text: SISTEMA, cache_control: { type: "ephemeral" } },
        { type: "text", text: `Schema:\n${SCHEMA_TESTO}`, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: domanda }],
    });
  } catch (e) {
    console.log(`  ✗ Errore API: ${e.message}`);
    ko++;
    continue;
  }

  let parsed;
  try {
    const testo = risposta.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const match = testo.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(match?.[0] ?? testo);
  } catch {
    console.log("  ✗ Risposta non JSON valida");
    ko++;
    continue;
  }

  console.log(`  Spiegazione: ${parsed.spiegazione}`);

  if (!parsed.sql) {
    console.log("  → Domanda non traducibile in SQL (atteso per alcune domande).");
    ok++;
    continue;
  }

  if (!sqlSicuro(parsed.sql)) {
    console.log(`  ✗ SQL non sicuro: ${parsed.sql.slice(0, 80)}`);
    ko++;
    continue;
  }

  console.log(`  SQL: ${parsed.sql.replace(/\s+/g, " ").slice(0, 100)}${parsed.sql.length > 100 ? "…" : ""}`);

  try {
    const stmt = db.prepare(parsed.sql);
    const colonne = stmt.columns().map((c) => c.name);
    const righe = stmt.all().map((r) => colonne.map((c) => r[c]));
    console.log(`  Righe: ${righe.length}`);
    if (righe.length) console.log("  " + formataRisultato(colonne, righe.slice(0, 8)));
    if (righe.length > 8) console.log(`  … e altre ${righe.length - 8} righe`);
    ok++;
  } catch (e) {
    console.log(`  ✗ Errore SQL: ${e.message}`);
    ko++;
  }
}

console.log("\n" + "─".repeat(70));
console.log(`Risultato: ${ok} corrette, ${ko} fallite su ${DOMANDE.length} domande`);
db.close();
process.exitCode = ko > 0 ? 1 : 0;
