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

-- CICLO PASSIVO (acquisti) — ATTENZIONE: queste tabelle riguardano SOLO i FORNITORI.
-- "fatture" = fatture RICEVUTE dai fornitori: non contiene MAI fatture ai clienti e non si
-- unisce MAI alla tabella clienti. Fatture ai clienti → documenti WHERE tipo='fattura_cliente'.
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

-- ANAGRAFICHE ESTESE --
tecnici(id, nome, cognome, specializzazione, telefono, email, costo_orario)
vettori(id, ragione_sociale, citta, tipo_servizio)   agenti(id, nome, cognome, zona, provvigione_perc)
marche(id, nome, paese)   articoli.marca_id→marche.id, articoli.scorta_minima
apparecchi_cliente(id, cliente_id→clienti.id, marca_id, modello, matricola, data_installazione, scadenza_garanzia, ubicazione)

-- EVENTI --
interventi(id, numero, data, ora, durata_min, cliente_id, tecnico_id, apparecchio_id, commessa_id,
  tipo_evento_id→tipi_evento.id, categoria_evento_id→categorie_evento.id, stato_evento_id→stati_evento.id, descrizione, esito)
stati_evento(id, nome['Da pianificare'|'Pianificato'|'In corso'|'Completato'|'Annullato'], chiuso)
commesse(id, codice, cliente_id, descrizione, data_inizio, data_fine_prevista, budget, stato)
ferie(id, tecnico_id, tipo, data_inizio, data_fine, approvato)

-- CONTRATTI --
contratti(id, numero, cliente_id, pacchetto_id→pacchetti.id, data_inizio, data_fine, importo,
  stato_id→stati_contratto.id['Attivo'|'In scadenza'|'Scaduto'|'Disdetto'|'Bozza'], stato_fatturazione_id, rinnovo_automatico)
pacchetti(id, nome, ore_incluse, interventi_inclusi, durata_mesi, prezzo)

-- MAGAZZINO --
depositi(id, codice, nome, citta)   causali_trasporto(id, codice, descrizione, segno[+1 carico,-1 scarico])
movimenti_magazzino(id, data, articolo_id, deposito_id, causale_id, quantita[già con segno])
-- giacenza di un articolo = SUM(movimenti_magazzino.quantita) per articolo_id

-- DOCUMENTI DI VENDITA (ciclo attivo) --
documenti(id, tipo['offerta'|'ordine_cliente'|'ddt_cliente'|'ddt_da_cliente'|'proforma'|'fattura_cliente'|
  'nota_credito_cliente'|'autofattura'|'corrispettivo'|'ddt_a_fornitore'], numero, data, cliente_id, fornitore_id,
  imponibile, iva, totale, stato, agente_id→agenti.id, condizione_pagamento_id, da_fatturare)
righe_documento(id, documento_id→documenti.id, articolo_id, descrizione, quantita, prezzo_unitario, aliquota_iva, imponibile)
-- "fatturato" / "vendite" = documenti tipo 'fattura_cliente' (+ 'nota_credito_cliente', importi negativi)

-- CONTABILITÀ E SCADENZE --
piano_conti(id, codice, descrizione, tipo['attivo'|'passivo'|'costo'|'ricavo'])
movimenti_contabili(id, data, causale_id, conto_id→piano_conti.id, descrizione, dare, avere)
scadenze(id, tipo['cliente'|'fornitore'], cliente_id, fornitore_id, documento_rif, data_scadenza, importo, pagato[0/1], modalita)
condizioni_pagamento(id, codice, descrizione, rate, giorni, modalita)

-- TICKET --
ticket(id, numero, cliente_id, oggetto, priorita, stato_id→stati_ticket.id, tecnico_id, canale, aperto_il, chiuso_il)
stati_ticket(id, nome, chiuso[0/1])

-- UTILITÀ SQLITE --
strftime('%Y', col)        → anno '2024'
strftime('%m', col)        → mese '01'...'12'
strftime('%Y-%m', col)     → 'YYYY-MM'
DATE('now')                → oggi
DATE('now', '-30 days')    → 30 giorni fa
ROUND(x, 2)                → arrotonda a 2 decimali`;
}
