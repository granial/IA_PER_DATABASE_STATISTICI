// Verifica che tutto il necessario sia installato e configurato.
//
//   node strumenti/verifica-setup.mjs
//
// Controlla:
//   1. Versione Node.js (>= 18)
//   2. Dipendenze npm installate
//   3. Database SQLite esistente
//   4. Backend LLM disponibile (Ollama o Anthropic)
//   5. Test chiamata LLM reale (una domanda semplice)
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { percorsoDb } from "../database/db.mjs";
import { backendDisponibile, chiediLlm } from "../database/llm.mjs";

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OK  = "  ✓";
const KO  = "  ✗";
const ATT = "  ?";

let tuttoOk = true;

function riga(simbolo, testo) {
  if (simbolo === KO) tuttoOk = false;
  console.log(`${simbolo} ${testo}`);
}

console.log("\n── Verifica setup assistente gestionale ─────────────────────────\n");

// 1. Node.js >= 18
const [major] = process.versions.node.split(".").map(Number);
if (major >= 18) {
  riga(OK, `Node.js ${process.version}`);
} else {
  riga(KO, `Node.js ${process.version} — richiede >= 18. Scarica da https://nodejs.org`);
}

// 2. Dipendenze npm
const req = createRequire(import.meta.url);
for (const pkg of ["better-sqlite3"]) {
  try {
    req(pkg);
    riga(OK, `npm: ${pkg} installato`);
  } catch {
    riga(KO, `npm: ${pkg} mancante — esegui: npm install`);
  }
}
// @anthropic-ai/sdk è opzionale
try {
  req("@anthropic-ai/sdk");
  riga(OK, `npm: @anthropic-ai/sdk installato (opzionale, serve per backend Anthropic)`);
} catch {
  riga(ATT, `npm: @anthropic-ai/sdk non installato — OK se usi Ollama`);
}

// 3. Database
const dbPath = percorsoDb();
if (existsSync(dbPath)) {
  riga(OK, `Database: ${dbPath}`);

  // controlla alcune tabelle
  try {
    const { default: Database } = await import("better-sqlite3");
    const db = new Database(dbPath, { readonly: true });
    const tabelle = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name);
    const attese = ["fornitori", "articoli", "fatture", "clienti"];
    for (const t of attese) {
      if (tabelle.includes(t)) riga(OK, `  Tabella '${t}' presente`);
      else riga(KO, `  Tabella '${t}' mancante — esegui: npm run crea-db`);
    }
    const fts = tabelle.filter(t => t.endsWith("_fts"));
    if (fts.length >= 3) riga(OK, `  FTS5: ${fts.join(", ")}`);
    else riga(KO, `  FTS5 mancanti — esegui: npm run crea-db`);
    db.close();
  } catch (e) {
    riga(KO, `  Lettura DB fallita: ${e.message}`);
  }
} else {
  riga(KO, `Database non trovato: ${dbPath}`);
  console.log(`     → Crealo con: npm run crea-db`);
}

// 4. Backend LLM
console.log();
const backend = await backendDisponibile();
if (backend === "anthropic") {
  riga(OK, `LLM: Anthropic (chiave API trovata)`);
} else if (backend === "ollama") {
  const host = process.env.OLLAMA_HOST || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "qwen2.5:7b";
  riga(OK, `LLM: Ollama su ${host} (modello: ${model})`);

  // verifica che il modello sia scaricato
  try {
    const r = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(3000) });
    const { models } = await r.json();
    const trovato = (models || []).some(m => m.name.startsWith(model.split(":")[0]));
    if (trovato) riga(OK, `  Modello '${model}' disponibile`);
    else {
      riga(KO, `  Modello '${model}' non trovato`);
      console.log(`     → Scaricalo con: ollama pull ${model}`);
    }
  } catch {
    riga(ATT, `  Impossibile verificare i modelli Ollama`);
  }
} else {
  riga(KO, `LLM: nessun backend disponibile`);
  console.log(`     → Opzione A (gratuita): installa Ollama da https://ollama.com`);
  console.log(`       poi esegui: ollama pull qwen2.5:7b`);
  console.log(`     → Opzione B (cloud): imposta ANTHROPIC_API_KEY nel file .env`);
}

// 5. Test LLM reale
if (backend) {
  console.log();
  console.log("  Test chiamata LLM...");
  try {
    const { testo, backend: b } = await chiediLlm({
      sistema: "Rispondi con una sola parola in italiano.",
      utente: "Di' 'ciao'.",
    });
    if (testo.toLowerCase().includes("ciao")) {
      riga(OK, `Risposta LLM (${b}): "${testo.trim()}"`);
    } else {
      riga(OK, `Risposta LLM (${b}): "${testo.slice(0, 60).trim()}"`);
    }
  } catch (e) {
    riga(KO, `Chiamata LLM fallita: ${e.message}`);
  }
}

// Riepilogo
console.log("\n" + "─".repeat(60));
if (tuttoOk) {
  console.log("Tutto pronto! Avvia il server con: node server/server.mjs");
  console.log("Poi apri: http://localhost:8787/");
} else {
  console.log("Alcuni problemi da risolvere (vedi ✗ sopra).");
}
console.log();
process.exitCode = tuttoOk ? 0 : 1;
