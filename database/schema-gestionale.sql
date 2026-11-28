-- Schema esteso del gestionale: anagrafiche, prodotti, eventi, contratti, magazzino,
-- documenti di vendita/acquisto, prima nota, scadenze, ticket.
-- Caricato da crea.mjs dopo schema.sql.

-- ── Anagrafiche ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categorie_anagrafiche (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, tipo TEXT NOT NULL, descrizione TEXT
);
CREATE TABLE IF NOT EXISTS tecnici (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, cognome TEXT NOT NULL,
  specializzazione TEXT, telefono TEXT, email TEXT, costo_orario REAL, attivo INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS vettori (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ragione_sociale TEXT NOT NULL, partita_iva TEXT,
  citta TEXT, telefono TEXT, email TEXT, tipo_servizio TEXT
);
CREATE TABLE IF NOT EXISTS agenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, cognome TEXT NOT NULL,
  zona TEXT, provvigione_perc REAL, telefono TEXT, email TEXT
);

-- ── Prodotti e servizi ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marche (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL UNIQUE, paese TEXT, sito TEXT
);
CREATE TABLE IF NOT EXISTS aliquote_iva (
  id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, aliquota REAL NOT NULL,
  descrizione TEXT, natura TEXT
);
CREATE TABLE IF NOT EXISTS unita_misura (
  id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, descrizione TEXT
);
CREATE TABLE IF NOT EXISTS apparecchi_cliente (
  id INTEGER PRIMARY KEY AUTOINCREMENT, cliente_id INTEGER REFERENCES clienti(id),
  marca_id INTEGER REFERENCES marche(id), modello TEXT, matricola TEXT,
  data_installazione TEXT, scadenza_garanzia TEXT, ubicazione TEXT
);

-- ── Eventi ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stati_evento (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, colore TEXT, chiuso INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS categorie_evento ( id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL );
CREATE TABLE IF NOT EXISTS tipi_evento ( id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, durata_min INTEGER );
CREATE TABLE IF NOT EXISTS tipi_manutenzione ( id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, periodicita_mesi INTEGER );
CREATE TABLE IF NOT EXISTS commesse (
  id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, cliente_id INTEGER REFERENCES clienti(id),
  descrizione TEXT, data_inizio TEXT, data_fine_prevista TEXT, budget REAL, stato TEXT
);
CREATE TABLE IF NOT EXISTS interventi (
  id INTEGER PRIMARY KEY AUTOINCREMENT, numero TEXT NOT NULL UNIQUE, data TEXT NOT NULL, ora TEXT,
  durata_min INTEGER, cliente_id INTEGER REFERENCES clienti(id), tecnico_id INTEGER REFERENCES tecnici(id),
  apparecchio_id INTEGER REFERENCES apparecchi_cliente(id), commessa_id INTEGER REFERENCES commesse(id),
  tipo_evento_id INTEGER REFERENCES tipi_evento(id), categoria_evento_id INTEGER REFERENCES categorie_evento(id),
  stato_evento_id INTEGER REFERENCES stati_evento(id), tipo_manutenzione_id INTEGER REFERENCES tipi_manutenzione(id),
  descrizione TEXT, esito TEXT
);
CREATE TABLE IF NOT EXISTS ferie (
  id INTEGER PRIMARY KEY AUTOINCREMENT, tecnico_id INTEGER REFERENCES tecnici(id), tipo TEXT,
  data_inizio TEXT, data_fine TEXT, approvato INTEGER NOT NULL DEFAULT 0
);

-- ── Contratti ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stati_contratto ( id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, colore TEXT );
CREATE TABLE IF NOT EXISTS stati_fatturazione_contratto ( id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL );
CREATE TABLE IF NOT EXISTS pacchetti (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, ore_incluse REAL, interventi_inclusi INTEGER,
  durata_mesi INTEGER, prezzo REAL
);
CREATE TABLE IF NOT EXISTS contratti (
  id INTEGER PRIMARY KEY AUTOINCREMENT, numero TEXT NOT NULL UNIQUE, cliente_id INTEGER REFERENCES clienti(id),
  pacchetto_id INTEGER REFERENCES pacchetti(id), data_inizio TEXT, data_fine TEXT, importo REAL,
  stato_id INTEGER REFERENCES stati_contratto(id),
  stato_fatturazione_id INTEGER REFERENCES stati_fatturazione_contratto(id),
  rinnovo_automatico INTEGER NOT NULL DEFAULT 0
);

-- ── Magazzino ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS depositi (
  id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, citta TEXT, responsabile TEXT
);
-- segno: +1 carico, -1 scarico, 0 nessun effetto sul magazzino
CREATE TABLE IF NOT EXISTS causali_trasporto (
  id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, descrizione TEXT NOT NULL, segno INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS movimenti_magazzino (
  id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, articolo_id INTEGER REFERENCES articoli(id),
  deposito_id INTEGER REFERENCES depositi(id), causale_id INTEGER REFERENCES causali_trasporto(id),
  quantita REAL NOT NULL, riferimento TEXT
);

-- ── Scadenze (condizioni servono anche ai documenti) ─────────────────────────
CREATE TABLE IF NOT EXISTS condizioni_pagamento (
  id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, descrizione TEXT NOT NULL,
  rate INTEGER NOT NULL DEFAULT 1, giorni INTEGER NOT NULL DEFAULT 30, fine_mese INTEGER NOT NULL DEFAULT 0, modalita TEXT
);

-- ── Documenti di vendita e acquisto (una tabella, distinti da `tipo`) ────────
-- tipo: offerta | ordine_cliente | ddt_cliente | ddt_da_cliente | proforma | fattura_cliente |
--       nota_credito_cliente | autofattura | corrispettivo | ddt_a_fornitore
CREATE TABLE IF NOT EXISTS documenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL, numero TEXT NOT NULL, data TEXT NOT NULL,
  cliente_id INTEGER REFERENCES clienti(id), fornitore_id INTEGER REFERENCES fornitori(id),
  imponibile REAL NOT NULL DEFAULT 0, iva REAL NOT NULL DEFAULT 0, totale REAL NOT NULL DEFAULT 0,
  stato TEXT, causale_trasporto_id INTEGER REFERENCES causali_trasporto(id), vettore_id INTEGER REFERENCES vettori(id),
  condizione_pagamento_id INTEGER REFERENCES condizioni_pagamento(id), da_fatturare INTEGER NOT NULL DEFAULT 0,
  agente_id INTEGER REFERENCES agenti(id), riferimento TEXT, note TEXT
);
CREATE TABLE IF NOT EXISTS righe_documento (
  id INTEGER PRIMARY KEY AUTOINCREMENT, documento_id INTEGER NOT NULL REFERENCES documenti(id),
  articolo_id INTEGER REFERENCES articoli(id), descrizione TEXT NOT NULL, quantita REAL NOT NULL,
  prezzo_unitario REAL NOT NULL, aliquota_iva REAL NOT NULL DEFAULT 22, imponibile REAL NOT NULL
);

-- ── Prima nota ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS piano_conti (
  id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, descrizione TEXT NOT NULL,
  tipo TEXT NOT NULL, mastro TEXT
);
CREATE TABLE IF NOT EXISTS causali_contabili ( id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL UNIQUE, descrizione TEXT NOT NULL );
CREATE TABLE IF NOT EXISTS movimenti_contabili (
  id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, causale_id INTEGER REFERENCES causali_contabili(id),
  conto_id INTEGER REFERENCES piano_conti(id), descrizione TEXT, dare REAL NOT NULL DEFAULT 0,
  avere REAL NOT NULL DEFAULT 0, documento_rif TEXT
);

-- ── Scadenzario ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scadenze (
  id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL,          -- cliente | fornitore
  cliente_id INTEGER REFERENCES clienti(id), fornitore_id INTEGER REFERENCES fornitori(id),
  documento_rif TEXT, data_scadenza TEXT NOT NULL, importo REAL NOT NULL,
  pagato INTEGER NOT NULL DEFAULT 0, data_pagamento TEXT, modalita TEXT, presentata_riba INTEGER NOT NULL DEFAULT 0
);

-- ── Ticket assistenza ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stati_ticket ( id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, colore TEXT, chiuso INTEGER NOT NULL DEFAULT 0 );
CREATE TABLE IF NOT EXISTS ticket (
  id INTEGER PRIMARY KEY AUTOINCREMENT, numero TEXT NOT NULL UNIQUE, cliente_id INTEGER REFERENCES clienti(id),
  oggetto TEXT NOT NULL, descrizione TEXT, priorita TEXT, stato_id INTEGER REFERENCES stati_ticket(id),
  tecnico_id INTEGER REFERENCES tecnici(id), canale TEXT, aperto_il TEXT, chiuso_il TEXT
);
CREATE TABLE IF NOT EXISTS ticket_email (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ticket_id INTEGER REFERENCES ticket(id), mittente TEXT,
  oggetto TEXT, data TEXT, testo TEXT, direzione TEXT
);
CREATE TABLE IF NOT EXISTS ticket_configurazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT, chiave TEXT NOT NULL UNIQUE, valore TEXT, descrizione TEXT
);

-- ── Statistiche: log ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS elaborazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, tipo TEXT, descrizione TEXT, esito TEXT, durata_s REAL
);
CREATE TABLE IF NOT EXISTS log_comunicazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, canale TEXT, destinatario TEXT,
  oggetto TEXT, esito TEXT, documento_rif TEXT
);

CREATE INDEX IF NOT EXISTS idx_documenti_tipo   ON documenti(tipo);
CREATE INDEX IF NOT EXISTS idx_interventi_data  ON interventi(data);
CREATE INDEX IF NOT EXISTS idx_movmag_articolo  ON movimenti_magazzino(articolo_id);
CREATE INDEX IF NOT EXISTS idx_scadenze_tipo    ON scadenze(tipo, pagato);
CREATE INDEX IF NOT EXISTS idx_movcont_conto    ON movimenti_contabili(conto_id);
