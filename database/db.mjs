// Utilità condivise per il database gestionale.
// Non importa better-sqlite3 direttamente: ogni consumer lo importa nel proprio contesto
// (così la risoluzione del modulo usa il node_modules corretto: root o server/).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";

export const RADICE_DB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Percorso del file SQLite. Usa AG_DB se impostato, altrimenti server/dati/gestionale.db */
export function percorsoDb(dir) {
  return process.env.AG_DB || path.join(dir || path.join(RADICE_DB, "server/dati"), "gestionale.db");
}

/** Crea la cartella del DB se non esiste. */
export function preparaDir(percorso) {
  mkdirSync(path.dirname(percorso), { recursive: true });
}

/** Schema compatto da inviare al modello linguistico per la generazione di SQL. */
export function schemaPerLlm() {
  return `Tabelle disponibili (SQLite, date 'YYYY-MM-DD', importi in euro):

-- ANAGRAFICA --
fornitori(id, ragione_sociale, partita_iva, citta, provincia, categoria, parole_chiave, attivo[1=sì])
clienti(id, ragione_sociale, partita_iva, citta, provincia, tipo['azienda'|'privato'|'pa'], parole_chiave, attivo[1=sì])

-- CATALOGO --
articoli(id, codice, descrizione, descrizione_estesa, unita_misura, categoria,
  classe, sottoclasse,   -- gerarchia merceologica (es. classe='Informatica', sottoclasse='Monitor')
  aliquota_iva,
  prezzo_vendita[netto], prezzo_acquisto[netto],
  prezzo_vendita_ivato[IVA inclusa], prezzo_acquisto_ivato[IVA inclusa],
  margine_unitario[vendita netto - acquisto netto], codice_barre[EAN-13], parole_chiave)
-- Per contare/raggruppare prodotti per categoria usa classe e/o sottoclasse.
-- "monitor", "stampanti", ecc. corrispondono spesso a una sottoclasse: puoi filtrare
-- sia su sottoclasse sia su descrizione/parole_chiave con LIKE.
-- NB: *_ivato e margine_unitario sono calcolati dal DB, sempre coerenti.
-- Per il prezzo "ivato"/"IVA inclusa"/"al pubblico" usa le colonne *_ivato.
-- Ricerca full-text articoli (tokenizzazione italiana, rimuove accenti):
--   SELECT a.* FROM articoli_fts f JOIN articoli a ON a.id=f.rowid
--   WHERE articoli_fts MATCH 'disco usb' ORDER BY rank
-- Stessa sintassi per fornitori_fts e clienti_fts.

-- CICLO PASSIVO (acquisti) --
ordini(id, numero, fornitore_id→fornitori.id, data_ordine, data_consegna_prevista,
  stato['in attesa'|'confermato'|'consegnato parziale'|'consegnato'|'annullato'])
righe_ordine(id, ordine_id→ordini.id, articolo_id→articoli.id, descrizione, quantita, prezzo_unitario, aliquota_iva)
ddt(id, numero, fornitore_id→fornitori.id, data_ddt, data_ricevimento, ordine_id→ordini.id)
righe_ddt(id, ddt_id→ddt.id, articolo_id→articoli.id, descrizione, quantita, unita_misura)
fatture(id, numero_fattura, fornitore_id→fornitori.id, data_fattura, data_ricezione, data_scadenza,
  imponibile, totale_iva, totale,
  stato_pagamento['da pagare'|'pagata parziale'|'pagata'], data_pagamento, metodo_pagamento)
righe_fattura(id, fattura_id→fatture.id, articolo_id→articoli.id, descrizione, quantita,
  prezzo_unitario, aliquota_iva, imponibile, importo_iva, natura_iva)
note_credito(id, numero, fornitore_id→fornitori.id, fattura_riferimento_id→fatture.id,
  data, imponibile, totale_iva, totale, motivo)

-- UTILITÀ SQLITE --
strftime('%Y', col)        → anno '2024'
strftime('%m', col)        → mese '01'...'12'
strftime('%Y-%m', col)     → 'YYYY-MM'
DATE('now')                → oggi
DATE('now', '-30 days')    → 30 giorni fa
ROUND(x, 2)                → arrotonda a 2 decimali`;
}
