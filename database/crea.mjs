// Crea il database e lo popola con dati di esempio realistici (gestionale italiano 2024).
// Prima esecuzione: node database/crea.mjs
// Riesecuzione: node database/crea.mjs --reset   (cancella e ricrea tutto)
import Database from "better-sqlite3";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { percorsoDb, preparaDir, RADICE_DB } from "./db.mjs";

const reset = process.argv.includes("--reset");
const dbPath = process.env.AG_DB || percorsoDb();

if (existsSync(dbPath) && !reset) {
  console.log(`Database già esistente in ${dbPath}`);
  console.log("Usa --reset per ricrearlo da zero.");
  process.exit(0);
}

if (existsSync(dbPath) && reset) {
  const { unlinkSync } = await import("node:fs");
  unlinkSync(dbPath);
  console.log("Database precedente rimosso.");
}

preparaDir(dbPath);
const db = new Database(dbPath);
const schema = readFileSync(path.join(RADICE_DB, "database/schema.sql"), "utf8");
db.exec(schema);
console.log("Schema creato.");

// ── Fornitori ────────────────────────────────────────────────────────────────
// [ragione_sociale, partita_iva, codice_sdi, indirizzo, cap, citta, provincia, telefono, email, categoria]
const FORNITORI = [
  ["Tecno Office SRL",      "02345678901", "T2YDB3A", "Via delle Industrie 12", "20100", "Milano",  "MI", "02 1234567",  "ordini@tecnooffice.it",    "forniture ufficio"],
  ["Ferramenta Rossi SNC",  "03456789012", "ABC12DE", "Via Emilia 45",          "40100", "Bologna", "BO", "051 2345678", "info@ferramentarossi.it",  "ferramenta"],
  ["Web Solutions SRL",     "04567890123", "WEB45FG", "Via Nazionale 100",      "00184", "Roma",    "RM", "06 3456789",  "fatture@websolutions.it",  "servizi IT"],
  ["Carta & Stampa SPA",    "05678901234", "CRT78HI", "Corso Unità 23",         "10100", "Torino",  "TO", "011 4567890", "admin@cartastampa.it",     "cancelleria"],
  ["Fast Transport SRL",    "06789012345", "FT890JK", "Via Napoli 55",          "80100", "Napoli",  "NA", "081 5678901", "doc@fasttransport.it",     "trasporti"],
  ["CleanPro SRL",          "07890123456", "CP123LM", "Viale Toscana 8",        "50100", "Firenze", "FI", "055 6789012", "admin@cleanpro.it",        "pulizie"],
  ["SoftData SRL",          "08901234567", "SD456NO", "Via Innovazione 3",      "20100", "Milano",  "MI", "02 7890123",  "contratti@softdata.it",    "software"],
  ["Energia24 SRL",         "09012345678", "EN789PQ", "Via dell'Energia 7",     "00144", "Roma",    "RM", "06 8901234",  "bollette@energia24.it",    "energia"],
];
const insF = db.prepare(
  `INSERT INTO fornitori (ragione_sociale, partita_iva, codice_sdi, indirizzo, cap, citta, provincia, telefono, email, categoria)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
for (const f of FORNITORI) insF.run(...f);
console.log(`${FORNITORI.length} fornitori inseriti.`);

// ── Articoli ─────────────────────────────────────────────────────────────────
// [codice, descrizione, unita_misura, categoria, aliquota_iva]
const ARTICOLI = [
  ["CART-A4-500",  "Carta A4 80gr 500 fogli",           "risma",   "cancelleria",  22],
  ["TON-HP26A",    "Toner HP LaserJet 26A",             "pz",      "informatica",  22],
  ["PC-I5-16G",    "PC Desktop Intel i5 16GB RAM",      "pz",      "informatica",  22],
  ["MON-24FHD",    "Monitor 24\" Full HD IPS",          "pz",      "informatica",  22],
  ["MOUSE-WL",     "Mouse wireless ergonomico",         "pz",      "informatica",  22],
  ["TAST-IT",      "Tastiera USB layout italiano",      "pz",      "informatica",  22],
  ["MAN-IT-ORA",   "Manutenzione IT (tariffa oraria)",  "ora",     "servizi",      22],
  ["LIC-M365",     "Licenza Microsoft 365 Business",    "anno",    "software",     22],
  ["TRASP-MERC",   "Trasporto merci nazionali",         "viaggio", "trasporti",    22],
  ["PULIZIA-UFF",  "Servizio pulizie ufficio mensile",  "mese",    "pulizie",      22],
  ["HD-EXT-1TB",   "Hard disk esterno USB 1TB",         "pz",      "informatica",  22],
  ["VIT-4X40",     "Viti inox 4x40 conf.100 pz",        "conf",    "ferramenta",   22],
  ["BOLL-ENERGIA", "Bolletta energia elettrica",         "mese",    "energia",      22],
];
const insA = db.prepare(
  `INSERT INTO articoli (codice, descrizione, unita_misura, categoria, aliquota_iva)
   VALUES (?, ?, ?, ?, ?)`
);
for (const a of ARTICOLI) insA.run(...a);
console.log(`${ARTICOLI.length} articoli inseriti.`);

// ── Fatture ───────────────────────────────────────────────────────────────────
// Ogni riga genera 1 fattura con 1 riga.
// [data, forn_id(1-based), art_id(1-based), qty, prezzo_unit, stato_pag, gg_scadenza]
// NOTA: a maggio il prezzo carta A4 sale a 7.00 (anomalia +55%) poi scende a 4.80
const ACQUISTI = [
  // Gennaio 2024 ─────────────────────────────────────────────────────────────
  ["2024-01-10", 4, 1, 10, 4.50, "pagata", 30],  // Carta & Stampa: carta A4 × 10
  ["2024-01-15", 1, 2,  2, 28.00,"pagata", 30],  // Tecno Office: toner
  ["2024-01-20", 3, 7,  8, 95.00,"pagata", 30],  // Web Solutions: manuten. IT 8h
  ["2024-01-25", 7, 8,  5,180.00,"pagata", 30],  // SoftData: Microsoft 365 × 5
  ["2024-01-31", 6,10,  1,650.00,"pagata", 30],  // CleanPro: pulizie gennaio
  // Febbraio 2024 ─────────────────────────────────────────────────────────────
  ["2024-02-05", 4, 1,  5, 4.50, "pagata", 30],
  ["2024-02-10", 3, 7, 10, 95.00,"pagata", 30],
  ["2024-02-15", 5, 9,  3,120.00,"pagata", 30],  // Fast Transport: spedizioni
  ["2024-02-20", 6,10,  1,650.00,"pagata", 30],
  ["2024-02-28", 8,13,  1,850.00,"pagata", 30],  // Energia24: bolletta feb
  // Marzo 2024 ────────────────────────────────────────────────────────────────
  ["2024-03-05", 4, 1, 15, 4.50, "pagata", 30],
  ["2024-03-10", 1, 3,  2,750.00,"pagata", 60],  // Tecno: PC Desktop × 2
  ["2024-03-10", 1, 4,  2,180.00,"pagata", 60],  // Tecno: Monitor × 2
  ["2024-03-15", 3, 7, 12, 95.00,"pagata", 30],
  ["2024-03-25", 6,10,  1,650.00,"pagata", 30],
  // Aprile 2024 ───────────────────────────────────────────────────────────────
  ["2024-04-05", 4, 1, 10, 4.50, "pagata", 30],
  ["2024-04-08", 1, 2,  3, 28.00,"pagata", 30],
  ["2024-04-15", 3, 7,  8, 95.00,"pagata", 30],
  ["2024-04-20", 5, 9,  2,120.00,"pagata", 30],
  ["2024-04-25", 6,10,  1,650.00,"pagata", 30],
  ["2024-04-30", 8,13,  1,920.00,"pagata", 30],  // bolletta apr
  // Maggio 2024 ─── ANOMALIA: carta A4 fatturata a 7.00 (+55%) ───────────────
  ["2024-05-06", 4, 1, 10, 7.00, "pagata", 30],  // ⚠ prezzo anomalo
  ["2024-05-12", 3, 7, 10, 95.00,"pagata", 30],
  ["2024-05-20", 7, 8,  5,180.00,"pagata", 30],
  ["2024-05-28", 6,10,  1,650.00,"pagata", 30],
  // Giugno 2024 ─── prezzi in leggero aumento stabile ────────────────────────
  ["2024-06-03", 4, 1, 10, 4.80, "pagata", 30],  // carta A4: +6%
  ["2024-06-05", 1, 2,  2, 30.00,"pagata", 30],  // toner: +7%
  ["2024-06-10", 3, 7, 10, 95.00,"pagata", 30],
  ["2024-06-15", 5, 9,  4,120.00,"pagata", 30],
  ["2024-06-25", 6,10,  1,680.00,"pagata", 30],  // pulizie: +4.6%
  ["2024-06-30", 8,13,  1,780.00,"pagata", 30],  // bolletta giu
  // Luglio 2024 ───────────────────────────────────────────────────────────────
  ["2024-07-04", 4, 1, 15, 4.80, "pagata", 30],
  ["2024-07-08", 3, 7,  8, 95.00,"pagata", 30],
  ["2024-07-15", 1,11,  1, 85.00,"pagata", 30],  // hard disk
  ["2024-07-25", 6,10,  1,680.00,"pagata", 30],
  // Agosto 2024 ─── estate, meno attività ─────────────────────────────────────
  ["2024-08-05", 4, 1,  5, 4.80, "pagata", 30],
  ["2024-08-10", 3, 7,  6, 95.00,"pagata", 30],
  ["2024-08-25", 6,10,  1,680.00,"pagata", 30],
  // Settembre 2024 ─────────────────────────────────────────────────────────────
  ["2024-09-03", 4, 1, 10, 4.80, "pagata", 30],
  ["2024-09-05", 1, 2,  4, 30.00,"pagata", 30],
  ["2024-09-10", 3, 7, 12,100.00,"pagata", 30],  // manuten: +5%
  ["2024-09-15", 5, 9,  3,130.00,"pagata", 30],  // trasporti: +8%
  ["2024-09-25", 6,10,  1,680.00,"pagata", 30],
  ["2024-09-30", 8,13,  1,890.00,"pagata", 30],
  // Ottobre 2024 ──────────────────────────────────────────────────────────────
  ["2024-10-03", 4, 1, 10, 4.80, "pagata", 30],
  ["2024-10-07", 7, 8,  5,185.00,"da pagare", 30],
  ["2024-10-10", 3, 7, 10,100.00,"da pagare", 30],
  ["2024-10-25", 6,10,  1,680.00,"da pagare", 30],
  // Novembre 2024 ─────────────────────────────────────────────────────────────
  ["2024-11-04", 4, 1, 15, 5.00, "pagata", 30],  // carta: altro aumento
  ["2024-11-05", 1, 4,  3,185.00,"pagata", 60],  // Monitor × 3
  ["2024-11-10", 3, 7,  8,100.00,"da pagare", 30],
  ["2024-11-15", 5, 9,  2,130.00,"da pagare", 30],
  ["2024-11-25", 6,10,  1,700.00,"da pagare", 30],
  ["2024-11-30", 8,13,  1,920.00,"da pagare", 30],
  // Dicembre 2024 ─────────────────────────────────────────────────────────────
  ["2024-12-02", 4, 1, 20, 5.00, "da pagare", 30],
  ["2024-12-05", 1, 2,  3, 32.00,"da pagare", 30],
  ["2024-12-08", 3, 7, 10,100.00,"da pagare", 30],
  ["2024-12-10", 7, 8,  5,185.00,"da pagare", 30],
  ["2024-12-15", 6,10,  1,700.00,"da pagare", 30],
  ["2024-12-18", 2,12,  5,  8.50,"da pagare", 30],  // Ferramenta Rossi: viti
];

function aggiungiGiorni(dataIso, gg) {
  const d = new Date(dataIso);
  d.setDate(d.getDate() + gg);
  return d.toISOString().slice(0, 10);
}

const insF2 = db.prepare(
  `INSERT INTO fatture (numero_fattura, fornitore_id, data_fattura, data_ricezione, data_scadenza,
     imponibile, totale_iva, totale, stato_pagamento, data_pagamento, metodo_pagamento)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
const insRF = db.prepare(
  `INSERT INTO righe_fattura (fattura_id, articolo_id, descrizione, quantita, prezzo_unitario,
     aliquota_iva, imponibile, importo_iva)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);

// Mappa fornitore → numero progressivo fattura per anno
const progForn = {};

const insFatture = db.transaction(() => {
  for (const [data, fornId, artId, qty, prezzoUnit, stato, ggScad] of ACQUISTI) {
    const anno = data.slice(0, 4);
    progForn[fornId] ??= {};
    progForn[fornId][anno] ??= 0;
    progForn[fornId][anno]++;
    const numFattura = `${anno}/${String(progForn[fornId][anno]).padStart(3, "0")}`;

    const aliquota = ARTICOLI[artId - 1][4];
    const imponibile = Math.round(qty * prezzoUnit * 100) / 100;
    const totaleIva  = Math.round(imponibile * aliquota / 100 * 100) / 100;
    const totale     = Math.round((imponibile + totaleIva) * 100) / 100;
    const dataScad   = aggiungiGiorni(data, ggScad);
    const dataPag    = stato === "pagata" ? aggiungiGiorni(data, Math.floor(ggScad * 0.8)) : null;
    const metodoPag  = stato === "pagata" ? "bonifico" : null;

    const { lastInsertRowid: fatId } = insF2.run(
      numFattura, fornId, data, data, dataScad,
      imponibile, totaleIva, totale, stato, dataPag, metodoPag
    );
    insRF.run(fatId, artId, ARTICOLI[artId - 1][1], qty, prezzoUnit, aliquota, imponibile, totaleIva);
  }
});
insFatture();
console.log(`${ACQUISTI.length} fatture + righe inserite.`);

// ── Ordini e DDT campione ─────────────────────────────────────────────────────
const insO = db.prepare(
  `INSERT INTO ordini (numero, fornitore_id, data_ordine, data_consegna_prevista, stato, note)
   VALUES (?, ?, ?, ?, ?, ?)`
);
const insRO = db.prepare(
  `INSERT INTO righe_ordine (ordine_id, articolo_id, descrizione, quantita, prezzo_unitario, aliquota_iva)
   VALUES (?, ?, ?, ?, ?, ?)`
);
const insDDT  = db.prepare(
  `INSERT INTO ddt (numero, fornitore_id, data_ddt, data_ricevimento, ordine_id)
   VALUES (?, ?, ?, ?, ?)`
);
const insRDDT = db.prepare(
  `INSERT INTO righe_ddt (ddt_id, articolo_id, descrizione, quantita, unita_misura)
   VALUES (?, ?, ?, ?, ?)`
);

const insOrdini = db.transaction(() => {
  // Ordine 1: PC + Monitor a marzo (già evaso)
  const o1 = insO.run("ORD-2024-001", 1, "2024-03-01", "2024-03-10", "consegnato", "Rinnovo postazioni").lastInsertRowid;
  insRO.run(o1, 3, "PC Desktop Intel i5 16GB RAM", 2, 750.00, 22);
  insRO.run(o1, 4, 'Monitor 24" Full HD IPS', 2, 180.00, 22);
  const d1 = insDDT.run("DDT-2024-001", 1, "2024-03-09", "2024-03-10", o1).lastInsertRowid;
  insRDDT.run(d1, 3, "PC Desktop Intel i5 16GB RAM", 2, "pz");
  insRDDT.run(d1, 4, 'Monitor 24" Full HD IPS', 2, "pz");

  // Ordine 2: carta A4 a luglio (evaso)
  const o2 = insO.run("ORD-2024-002", 4, "2024-06-28", "2024-07-05", "consegnato", null).lastInsertRowid;
  insRO.run(o2, 1, "Carta A4 80gr 500 fogli", 15, 4.80, 22);
  const d2 = insDDT.run("DDT-2024-002", 4, "2024-07-04", "2024-07-04", o2).lastInsertRowid;
  insRDDT.run(d2, 1, "Carta A4 80gr 500 fogli", 15, "risma");

  // Ordine 3: Monitor a novembre (evaso)
  const o3 = insO.run("ORD-2024-003", 1, "2024-11-01", "2024-11-07", "consegnato", "Ampliamento sala riunioni").lastInsertRowid;
  insRO.run(o3, 4, 'Monitor 24" Full HD IPS', 3, 185.00, 22);
  const d3 = insDDT.run("DDT-2024-003", 1, "2024-11-05", "2024-11-05", o3).lastInsertRowid;
  insRDDT.run(d3, 4, 'Monitor 24" Full HD IPS', 3, "pz");

  // Ordine 4: viti a dicembre (DDT ricevuto, non ancora fatturato)
  const o4 = insO.run("ORD-2024-004", 2, "2024-12-10", "2024-12-20", "consegnato parziale", null).lastInsertRowid;
  insRO.run(o4, 12, "Viti inox 4x40 conf.100 pz", 10, 8.50, 22);
  const d4 = insDDT.run("DDT-2024-004", 2, "2024-12-18", "2024-12-19", o4).lastInsertRowid;
  insRDDT.run(d4, 12, "Viti inox 4x40 conf.100 pz", 5, "conf");  // consegnate solo 5 su 10

  // Ordine 5: PC in attesa (nessun DDT ancora)
  const o5 = insO.run("ORD-2024-005", 1, "2024-12-20", "2025-01-15", "confermato", "Urgente per nuovo dipendente").lastInsertRowid;
  insRO.run(o5, 3, "PC Desktop Intel i5 16GB RAM", 1, 760.00, 22);
  insRO.run(o5, 5, "Mouse wireless ergonomico",    1,  25.00, 22);
  insRO.run(o5, 6, "Tastiera USB layout italiano", 1,  18.00, 22);
});
insOrdini();
console.log("5 ordini + DDT inseriti.");

// ── Note di credito ───────────────────────────────────────────────────────────
const insNC = db.prepare(
  `INSERT INTO note_credito (numero, fornitore_id, fattura_riferimento_id, data, imponibile, totale_iva, totale, motivo)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);
// Web Solutions: nota di credito per ore fatturate in eccesso (rif. fattura di settembre)
const fattSetId = db.prepare(
  `SELECT id FROM fatture WHERE fornitore_id=3 AND data_fattura='2024-09-10'`
).get()?.id;
insNC.run("NC-2024-001", 3, fattSetId ?? null, "2024-10-02", 200.00, 44.00, 244.00, "Rettifica ore fatturate in eccesso - settembre 2024");
// CleanPro: nota di credito per mese parziale
const fattAgoId = db.prepare(
  `SELECT id FROM fatture WHERE fornitore_id=6 AND data_fattura='2024-08-25'`
).get()?.id;
insNC.run("NC-2024-002", 6, fattAgoId ?? null, "2024-08-30", 150.00, 33.00, 183.00, "Servizio parziale agosto per chiusura aziendale");
console.log("2 note di credito inserite.");

// ── Riepilogo ─────────────────────────────────────────────────────────────────
const totForn  = db.prepare("SELECT COUNT(*) AS n FROM fornitori").get().n;
const totArt   = db.prepare("SELECT COUNT(*) AS n FROM articoli").get().n;
const totFatt  = db.prepare("SELECT COUNT(*) AS n FROM fatture").get().n;
const totDaPag = db.prepare("SELECT ROUND(SUM(totale),2) AS t FROM fatture WHERE stato_pagamento='da pagare'").get().t;
console.log(`\nDatabase pronto: ${totForn} fornitori, ${totArt} articoli, ${totFatt} fatture`);
console.log(`Fatture da pagare: €${totDaPag?.toLocaleString("it-IT") ?? "0"}`);
console.log(`Percorso: ${dbPath}`);
db.close();
