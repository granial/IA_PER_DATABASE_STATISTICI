// Generazione codici a barre EAN-13 per il negozio.
//
// Si usa il prefisso "20" (riservato da GS1 all'uso interno dei negozi: codici
// non registrati a livello mondiale, perfetti per il magazzino di un singolo
// punto vendita). Il codice è derivato in modo DETERMINISTICO dall'id articolo,
// così resta stabile tra una rigenerazione e l'altra.

/** Calcola la cifra di controllo EAN-13 su una stringa di 12 cifre. */
export function checkDigitEan13(dodici) {
  const d = String(dodici).padStart(12, "0").slice(0, 12);
  let somma = 0;
  for (let i = 0; i < 12; i++) somma += Number(d[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (somma % 10)) % 10;
}

/** EAN-13 valido a partire dall'id articolo: 20 + id(10 cifre) + check. */
export function ean13DaId(id) {
  const base = "20" + String(id).padStart(10, "0"); // 12 cifre
  return base + String(checkDigitEan13(base));
}

/** Assegna un codice a barre a ogni articolo che non ce l'ha. Ritorna quanti ne ha scritti. */
export function generaCodiciBarre(db) {
  const articoli = db.prepare("SELECT id FROM articoli WHERE codice_barre IS NULL OR codice_barre = ''").all();
  const upd = db.prepare("UPDATE articoli SET codice_barre = ? WHERE id = ?");
  const tx = db.transaction(() => { for (const a of articoli) upd.run(ean13DaId(a.id), a.id); });
  tx();
  return articoli.length;
}

// CLI: node strumenti/barcode.mjs  → genera i codici mancanti sul DB corrente
if (process.argv[1] === (await import("node:url")).fileURLToPath(import.meta.url)) {
  const { default: Database } = await import("better-sqlite3");
  const { percorsoDb } = await import("../database/db.mjs");
  const db = new Database(percorsoDb());
  const n = generaCodiciBarre(db);
  console.log(`Codici a barre generati: ${n}`);
  db.close();
}
