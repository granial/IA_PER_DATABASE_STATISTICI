// Rapporto statistico sul database gestionale (senza LLM: query SQL dirette).
//
//   node strumenti/statistiche.mjs [cartella-dati]
//
// Stampa il rapporto su stdout e lo salva in <cartella-dati>/statistiche.md
import Database from "better-sqlite3";
import path from "node:path";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { percorsoDb, RADICE_DB } from "../database/db.mjs";

const cartella = process.argv[2] || path.join(RADICE_DB, "server/dati");
const dbPath   = percorsoDb(cartella);
const db       = new Database(dbPath, { readonly: true });

const euro = (n) => `€${Number(n ?? 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct  = (n, tot) => tot ? `${Math.round(n / tot * 100)}%` : "-";

const righe = [];
const s = (r = "") => righe.push(r);

s("# Statistiche gestionale");
s(`_Generato il ${new Date().toLocaleDateString("it-IT", { dateStyle: "long" })}_`);
s();

// ── 1. Spesa per fornitore ─────────────────────────────────────────────────
s("## 1. Spesa totale per fornitore");
const spesaForn = db.prepare(`
  SELECT f.ragione_sociale, f.categoria,
         COUNT(DISTINCT fat.id) AS n_fatture,
         ROUND(SUM(fat.imponibile),2) AS imponibile,
         ROUND(SUM(fat.totale_iva),2) AS iva,
         ROUND(SUM(fat.totale),2) AS totale
  FROM fatture fat JOIN fornitori f ON f.id = fat.fornitore_id
  GROUP BY f.id ORDER BY totale DESC
`).all();
const totaleGenerale = spesaForn.reduce((s, r) => s + r.totale, 0);
s(`Totale complessivo: **${euro(totaleGenerale)}** (imponibile + IVA)`);
s();
s("| Fornitore | Categoria | Fatture | Imponibile | IVA | Totale | % |");
s("|---|---|---:|---:|---:|---:|---:|");
for (const r of spesaForn) {
  s(`| ${r.ragione_sociale} | ${r.categoria} | ${r.n_fatture} | ${euro(r.imponibile)} | ${euro(r.iva)} | ${euro(r.totale)} | ${pct(r.totale, totaleGenerale)} |`);
}
s();

// ── 2. Fatture da pagare ───────────────────────────────────────────────────
s("## 2. Fatture da pagare");
const daP = db.prepare(`
  SELECT fat.id, fat.numero_fattura, f.ragione_sociale, fat.data_fattura, fat.data_scadenza,
         fat.totale,
         CASE WHEN fat.data_scadenza < DATE('now') THEN 'scaduta'
              WHEN fat.data_scadenza <= DATE('now','+30 days') THEN 'in scadenza 30gg'
              ELSE 'nei termini' END AS urgenza
  FROM fatture fat JOIN fornitori f ON f.id = fat.fornitore_id
  WHERE fat.stato_pagamento = 'da pagare'
  ORDER BY fat.data_scadenza
`).all();

const totDaPag = daP.reduce((s, r) => s + r.totale, 0);
const scadute  = daP.filter(r => r.urgenza === "scaduta");
const inScad   = daP.filter(r => r.urgenza === "in scadenza 30gg");
s(`Totale da pagare: **${euro(totDaPag)}** · Scadute: ${euro(scadute.reduce((s,r)=>s+r.totale,0))} · In scadenza 30gg: ${euro(inScad.reduce((s,r)=>s+r.totale,0))}`);
s();
if (daP.length) {
  s("| N. fattura | Fornitore | Data | Scadenza | Totale | Stato |");
  s("|---|---|---|---|---:|---|");
  for (const r of daP) {
    s(`| ${r.numero_fattura} | ${r.ragione_sociale} | ${r.data_fattura} | ${r.data_scadenza} | ${euro(r.totale)} | ${r.urgenza} |`);
  }
} else {
  s("Nessuna fattura da pagare.");
}
s();

// ── 3. Spesa mensile (trend 2024) ──────────────────────────────────────────
s("## 3. Spesa mensile 2024");
const mensile = db.prepare(`
  SELECT strftime('%Y-%m', data_fattura) AS mese,
         ROUND(SUM(imponibile),2) AS imponibile,
         ROUND(SUM(totale),2) AS totale,
         COUNT(*) AS n
  FROM fatture
  WHERE strftime('%Y', data_fattura) = '2024'
  GROUP BY mese ORDER BY mese
`).all();
const nomiMese = ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];
s("| Mese | Fatture | Imponibile | Totale |");
s("|---|---:|---:|---:|");
for (const r of mensile) {
  const idx = parseInt(r.mese.slice(5), 10) - 1;
  s(`| ${nomiMese[idx]} 2024 | ${r.n} | ${euro(r.imponibile)} | ${euro(r.totale)} |`);
}
s();

// ── 4. Anomalie di prezzo ─────────────────────────────────────────────────
s("## 4. Anomalie di prezzo");
s("Articoli con almeno un acquisto che si discosta >20% dal prezzo medio storico.");
const anomalie = db.prepare(`
  WITH prezzi AS (
    SELECT a.descrizione, fat.data_fattura AS data,
           rf.prezzo_unitario AS prezzo,
           AVG(rf.prezzo_unitario) OVER (PARTITION BY rf.articolo_id) AS media,
           f.ragione_sociale AS fornitore
    FROM righe_fattura rf
    JOIN fatture fat ON fat.id = rf.fattura_id
    JOIN articoli a ON a.id = rf.articolo_id
    JOIN fornitori f ON f.id = fat.fornitore_id
  )
  SELECT descrizione, fornitore, data, prezzo, ROUND(media,2) AS media,
         ROUND((prezzo - media) / media * 100, 1) AS scostamento_pct
  FROM prezzi
  WHERE ABS(prezzo - media) / media > 0.20
  ORDER BY ABS(scostamento_pct) DESC
`).all();
if (!anomalie.length) {
  s("Nessuna anomalia rilevata.");
} else {
  s("| Articolo | Fornitore | Data | Prezzo | Media | Scostamento |");
  s("|---|---|---|---:|---:|---:|");
  for (const r of anomalie) {
    const segno = r.scostamento_pct > 0 ? "+" : "";
    s(`| ${r.descrizione} | ${r.fornitore} | ${r.data} | ${euro(r.prezzo)} | ${euro(r.media)} | **${segno}${r.scostamento_pct}%** |`);
  }
}
s();

// ── 5. Confronto prezzi tra fornitori ─────────────────────────────────────
s("## 5. Confronto prezzi tra fornitori (stesso articolo)");
const confronto = db.prepare(`
  SELECT a.descrizione, f.ragione_sociale AS fornitore,
         ROUND(AVG(rf.prezzo_unitario),2) AS prezzo_medio,
         COUNT(*) AS acquisti,
         a.unita_misura
  FROM righe_fattura rf
  JOIN articoli a ON a.id = rf.articolo_id
  JOIN fatture fat ON fat.id = rf.fattura_id
  JOIN fornitori f ON f.id = fat.fornitore_id
  GROUP BY a.id, f.id
  HAVING COUNT(DISTINCT fat.fornitore_id) >= 1
  ORDER BY a.descrizione, prezzo_medio
`).all();
// Mostra solo articoli acquistati da più di un fornitore
const perArticolo = new Map();
for (const r of confronto) {
  if (!perArticolo.has(r.descrizione)) perArticolo.set(r.descrizione, []);
  perArticolo.get(r.descrizione).push(r);
}
let trovati = false;
for (const [art, fornitori] of perArticolo) {
  if (fornitori.length < 2) continue;
  trovati = true;
  s(`**${art}** (${fornitori[0].unita_misura})`);
  for (const r of fornitori) {
    s(`- ${r.fornitore}: ${euro(r.prezzo_medio)} (media su ${r.acquisti} acquisti)`);
  }
}
if (!trovati) s("Nessun articolo acquistato da più fornitori.");
s();

// ── 6. IVA detraibile per trimestre ──────────────────────────────────────
s("## 6. IVA detraibile per trimestre 2024");
const ivaTrim = db.prepare(`
  SELECT
    CASE
      WHEN strftime('%m', data_fattura) IN ('01','02','03') THEN '1° trim'
      WHEN strftime('%m', data_fattura) IN ('04','05','06') THEN '2° trim'
      WHEN strftime('%m', data_fattura) IN ('07','08','09') THEN '3° trim'
      ELSE '4° trim'
    END AS trimestre,
    ROUND(SUM(imponibile),2) AS imponibile,
    ROUND(SUM(totale_iva),2) AS iva_detraibile,
    COUNT(*) AS fatture
  FROM fatture
  WHERE strftime('%Y', data_fattura) = '2024'
  GROUP BY trimestre ORDER BY trimestre
`).all();
s("| Trimestre | Fatture | Imponibile | IVA detraibile |");
s("|---|---:|---:|---:|");
for (const r of ivaTrim) {
  s(`| ${r.trimestre} | ${r.fatture} | ${euro(r.imponibile)} | ${euro(r.iva_detraibile)} |`);
}
const totIva = ivaTrim.reduce((s, r) => s + r.iva_detraibile, 0);
s(`| **Totale 2024** | | | **${euro(totIva)}** |`);
s();

// ── 7. Ordini aperti ──────────────────────────────────────────────────────
s("## 7. Ordini in sospeso");
const ordAperti = db.prepare(`
  SELECT o.numero, f.ragione_sociale, o.data_ordine, o.data_consegna_prevista, o.stato, o.note,
         ROUND(SUM(ro.quantita * ro.prezzo_unitario * (1 + ro.aliquota_iva/100)),2) AS valore
  FROM ordini o
  JOIN fornitori f ON f.id = o.fornitore_id
  LEFT JOIN righe_ordine ro ON ro.ordine_id = o.id
  WHERE o.stato NOT IN ('consegnato', 'annullato')
  GROUP BY o.id ORDER BY o.data_consegna_prevista
`).all();
if (!ordAperti.length) {
  s("Nessun ordine aperto.");
} else {
  s("| Numero | Fornitore | Ordinato | Consegna prevista | Stato | Valore |");
  s("|---|---|---|---|---|---:|");
  for (const r of ordAperti) {
    s(`| ${r.numero} | ${r.ragione_sociale} | ${r.data_ordine} | ${r.data_consegna_prevista ?? "—"} | ${r.stato} | ${euro(r.valore)} |`);
  }
}
s();

// ── Output ─────────────────────────────────────────────────────────────────
const testo = righe.join("\n");
console.log(testo);
const fileOut = path.join(cartella, "statistiche.md");
try {
  const { mkdirSync } = await import("node:fs");
  mkdirSync(cartella, { recursive: true });
  writeFileSync(fileOut, testo + "\n");
  console.log(`\nRapporto salvato in ${fileOut}`);
} catch {}
db.close();
