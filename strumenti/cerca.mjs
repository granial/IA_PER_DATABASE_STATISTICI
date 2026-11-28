// Ricerca semantica su articoli, fornitori e clienti.
//
// Strategia a tre livelli (più veloce → più preciso):
//   1. FTS5  — full-text search nativa SQLite (istantanea, gestisce sinonimi e parole parziali)
//   2. LIKE  — fallback fuzzy se FTS non trova nulla
//   3. Claude — se ancora nulla, l'AI estrae i termini chiave dalla frase e ritenta FTS
//
// Uso interattivo:
//   node strumenti/cerca.mjs "disco usb"
//   node strumenti/cerca.mjs "bolletta luce"
//   node strumenti/cerca.mjs "qualcosa per pulire l'ufficio"
//
// Uso come modulo (dal server o da altri strumenti):
//   import { cercaArticoli, cercaFornitore, cercaCliente } from "./strumenti/cerca.mjs"
//   const risultati = await cercaArticoli(db, "carta stampante")
import Database from "better-sqlite3";
import path from "node:path";
import { percorsoDb, RADICE_DB } from "../database/db.mjs";

// ── Helper: query FTS5 con stop words e logica OR ────────────────────────────
const STOP_IT = new Set([
  "il","lo","la","i","gli","le","un","una","uno","dei","degli","delle",
  "di","da","in","a","ad","e","ed","che","per","con","su","ma","o","se",
  "ne","non","ho","ha","hanno","sono","è","era","fare","fai","fa","del",
  "al","dal","sul","nel","alla","dalla","sulla","nella","qualcosa","cosa",
  "come","quando","dove","perché","anche","già","poi","più","meno","tutto"
]);

export function tokenizza(testo) {
  return String(testo || "")
    .trim()
    .split(/\s+/)
    .map(t => t.toLowerCase().replace(/[^a-zàáèéìíòóùú0-9]/gi, ""))
    .filter(t => t.length > 1 && !STOP_IT.has(t));
}

// Query FTS: `join` = " AND " (tutte le parole, più preciso) o " OR " (basta una, più permissivo)
function ftsQuery(testo, join = " OR ") {
  const token = tokenizza(testo);
  if (!token.length) return null;
  return token.map(t => `"${t}"*`).join(join);
}

// ── Ricerca articoli ──────────────────────────────────────────────────────────
export function cercaArticoli(db, testo, { limite = 10 } = {}) {
  if (!testo?.trim()) return [];

  // 1. FTS5 — prima AND (tutte le parole, più preciso), poi OR (basta una)
  const stmtFts = db.prepare(`
    SELECT a.id, a.codice, a.descrizione, a.categoria, a.classe, a.sottoclasse,
           a.unita_misura, a.aliquota_iva, a.prezzo_vendita, a.prezzo_acquisto,
           a.codice_barre, a.parole_chiave, 'fts' AS metodo
    FROM articoli_fts f
    JOIN articoli a ON a.id = f.rowid
    WHERE articoli_fts MATCH ? AND a.attivo = 1
    ORDER BY rank
    LIMIT ?
  `);
  for (const join of [" AND ", " OR "]) {
    try {
      const q = ftsQuery(testo, join);
      if (!q) return [];
      const fts = stmtFts.all(q, limite);
      if (fts.length) return fts;
    } catch { /* query FTS malformata, prova il join successivo o il fallback */ }
  }

  // 2. LIKE — fallback: cerca ogni parola in descrizione o parole_chiave
  const parole = testo.trim().split(/\s+/).filter(Boolean);
  const condizioni = parole.map(() =>
    `(LOWER(a.descrizione) LIKE ? OR LOWER(a.parole_chiave) LIKE ? OR LOWER(a.categoria) LIKE ?)`
  ).join(" AND ");
  const valori = parole.flatMap(p => [`%${p.toLowerCase()}%`, `%${p.toLowerCase()}%`, `%${p.toLowerCase()}%`]);
  valori.push(limite);
  const like = db.prepare(`
    SELECT a.id, a.codice, a.descrizione, a.categoria, a.unita_misura,
           a.aliquota_iva, a.prezzo_vendita, a.parole_chiave,
           'like' AS metodo
    FROM articoli a
    WHERE a.attivo = 1 AND (${condizioni})
    LIMIT ?
  `).all(...valori);
  return like;
}

// ── Scelta del singolo articolo migliore (preventivi, ordini) ────────────────
// La ricerca FTS ordina per pertinenza testuale, che non basta: "notebook" trova
// anche "Alimentatore universale notebook". Qui si rivalutano i candidati:
//  +2 se la descrizione INIZIA con la prima parola cercata (il sostantivo principale)
//  +1 per ogni parola cercata presente nel prodotto
//  +0.5 per ogni altra parola del messaggio originale presente (es. "i7" perso dal modello)
export function scegliArticolo(db, testo, { messaggio = "" } = {}) {
  const candidati = cercaArticoli(db, testo, { limite: 25 }).filter((a) => a.prezzo_vendita != null);
  if (candidati.length <= 1) return candidati[0] || null;
  const q = tokenizza(testo);
  const extra = tokenizza(messaggio).filter((t) => !q.includes(t) && !/^(preventiv|offert|quotazion)/.test(t));
  const norm = (s) => String(s || "").toLowerCase();
  let migliore = null, best = -Infinity;
  candidati.forEach((a, pos) => {
    const descr = norm(a.descrizione);
    const tutto = descr + " " + norm(a.parole_chiave) + " " + norm(a.sottoclasse);
    let s = 0;
    if (q[0] && descr.startsWith(q[0])) s += 2;
    if (q.length > 1 && descr.startsWith(q.join(" "))) s += 1; // "carta a4" → "Carta A4 80gr", non "Carta fotografica A4"
    for (const t of q) if (tutto.includes(t)) s += 1;
    for (const t of extra) if (descr.includes(t)) s += 0.5;
    s -= pos * 0.001; // a parità, conta l'ordine di pertinenza FTS
    if (s > best) { best = s; migliore = a; }
  });
  return migliore;
}

// ── Ricerca fornitori ─────────────────────────────────────────────────────────
export function cercaFornitore(db, testo, { limite = 5 } = {}) {
  if (!testo?.trim()) return [];

  const stmtFts = db.prepare(`
    SELECT f.id, f.ragione_sociale, f.partita_iva, f.citta, f.provincia,
           f.categoria, f.telefono, f.email, f.parole_chiave,
           'fts' AS metodo
    FROM fornitori_fts ff
    JOIN fornitori f ON f.id = ff.rowid
    WHERE fornitori_fts MATCH ? AND f.attivo = 1
    ORDER BY rank
    LIMIT ?
  `);
  for (const join of [" AND ", " OR "]) {
    try {
      const q = ftsQuery(testo, join);
      if (!q) return [];
      const fts = stmtFts.all(q, limite);
      if (fts.length) return fts;
    } catch {}
  }

  const parole = testo.trim().split(/\s+/).filter(Boolean);
  const cond = parole.map(() =>
    `(LOWER(f.ragione_sociale) LIKE ? OR LOWER(f.parole_chiave) LIKE ? OR LOWER(f.categoria) LIKE ?)`
  ).join(" AND ");
  const vals = parole.flatMap(p => [`%${p.toLowerCase()}%`, `%${p.toLowerCase()}%`, `%${p.toLowerCase()}%`]);
  vals.push(limite);
  return db.prepare(`
    SELECT f.id, f.ragione_sociale, f.partita_iva, f.citta, f.provincia,
           f.categoria, f.telefono, f.email, f.parole_chiave,
           'like' AS metodo
    FROM fornitori f
    WHERE f.attivo = 1 AND (${cond})
    LIMIT ?
  `).all(...vals);
}

// ── Ricerca clienti ───────────────────────────────────────────────────────────
export function cercaCliente(db, testo, { limite = 5 } = {}) {
  if (!testo?.trim()) return [];

  const stmtFts = db.prepare(`
    SELECT c.id, c.ragione_sociale, c.partita_iva, c.citta, c.tipo,
           c.telefono, c.email, c.parole_chiave,
           'fts' AS metodo
    FROM clienti_fts cf
    JOIN clienti c ON c.id = cf.rowid
    WHERE clienti_fts MATCH ? AND c.attivo = 1
    ORDER BY rank
    LIMIT ?
  `);
  for (const join of [" AND ", " OR "]) {
    try {
      const q = ftsQuery(testo, join);
      if (!q) return [];
      const fts = stmtFts.all(q, limite);
      if (fts.length) return fts;
    } catch {}
  }

  const parole = testo.trim().split(/\s+/).filter(Boolean);
  const cond = parole.map(() =>
    `(LOWER(c.ragione_sociale) LIKE ? OR LOWER(c.parole_chiave) LIKE ?)`
  ).join(" AND ");
  const vals = parole.flatMap(p => [`%${p.toLowerCase()}%`, `%${p.toLowerCase()}%`]);
  vals.push(limite);
  return db.prepare(`
    SELECT c.id, c.ragione_sociale, c.partita_iva, c.citta, c.tipo,
           c.telefono, c.email, c.parole_chiave,
           'like' AS metodo
    FROM clienti c
    WHERE c.attivo = 1 AND (${cond})
    LIMIT ?
  `).all(...vals);
}

// ── Ricerca combinata (articoli + fornitori + clienti) ────────────────────────
export function cercaTutto(db, testo) {
  return {
    articoli:  cercaArticoli(db, testo),
    fornitori: cercaFornitore(db, testo),
    clienti:   cercaCliente(db, testo),
  };
}

// ── CLI interattivo ───────────────────────────────────────────────────────────
if (process.argv[1] === (await import("node:url")).fileURLToPath(import.meta.url)) {
  const query = process.argv.slice(2).join(" ");
  if (!query) {
    console.error("Uso: node strumenti/cerca.mjs <query>");
    console.error('Esempio: node strumenti/cerca.mjs "disco usb"');
    process.exit(1);
  }

  const dbPath = percorsoDb();
  const db = new Database(dbPath, { readonly: true });

  console.log(`\nRicerca: "${query}"\n${"─".repeat(50)}`);

  const arti = cercaArticoli(db, query);
  if (arti.length) {
    console.log(`\n📦 Articoli trovati (${arti.length}):`);
    for (const r of arti) {
      const prezzo = r.prezzo_vendita ? ` · €${r.prezzo_vendita}/${r.unita_misura}` : "";
      console.log(`  [${r.metodo.toUpperCase()}] ${r.codice} — ${r.descrizione}${prezzo}`);
      console.log(`        Categoria: ${r.categoria} · IVA ${r.aliquota_iva}%`);
    }
  } else {
    console.log("\n📦 Articoli: nessun risultato");
  }

  const forn = cercaFornitore(db, query);
  if (forn.length) {
    console.log(`\n🏢 Fornitori trovati (${forn.length}):`);
    for (const r of forn) {
      console.log(`  [${r.metodo.toUpperCase()}] ${r.ragione_sociale} · ${r.categoria} · ${r.citta}`);
    }
  }

  const cli = cercaCliente(db, query);
  if (cli.length) {
    console.log(`\n👤 Clienti trovati (${cli.length}):`);
    for (const r of cli) {
      console.log(`  [${r.metodo.toUpperCase()}] ${r.ragione_sociale} · ${r.tipo} · ${r.citta}`);
    }
  }

  if (!arti.length && !forn.length && !cli.length) {
    console.log("\n⚠  Nessun risultato. Prova con termini più semplici.");
    console.log("   Esempio: 'carta', 'pc', 'pulizie', 'luce', 'trasporti'");
  }

  db.close();
}
