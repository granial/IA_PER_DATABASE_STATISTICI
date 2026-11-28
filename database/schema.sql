-- Schema del database gestionale (SQLite) — versione 2.0
-- Novità: parole_chiave su articoli e fornitori, FTS5 per ricerca semantica,
--         tabella clienti per il ciclo attivo (fatturazione verso clienti).

-- ── Anagrafica fornitori ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fornitori (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ragione_sociale TEXT NOT NULL,
  partita_iva TEXT UNIQUE,
  codice_fiscale TEXT,
  codice_sdi TEXT,          -- codice destinatario fattura elettronica
  pec TEXT,
  indirizzo TEXT,
  cap TEXT,
  citta TEXT,
  provincia TEXT,
  nazione TEXT NOT NULL DEFAULT 'IT',
  telefono TEXT,
  email TEXT,
  categoria TEXT,           -- es. cancelleria | informatica | energia | software
  parole_chiave TEXT,       -- sinonimi separati da virgola, usati dall'AI per il match
  attivo INTEGER NOT NULL DEFAULT 1,
  note TEXT,
  creato_il TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ── Anagrafica clienti (ciclo attivo) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS clienti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ragione_sociale TEXT NOT NULL,
  partita_iva TEXT UNIQUE,
  codice_fiscale TEXT,
  codice_sdi TEXT,
  pec TEXT,
  indirizzo TEXT,
  cap TEXT,
  citta TEXT,
  provincia TEXT,
  nazione TEXT NOT NULL DEFAULT 'IT',
  telefono TEXT,
  email TEXT,
  tipo TEXT NOT NULL DEFAULT 'azienda', -- azienda | privato | pa
  parole_chiave TEXT,
  attivo INTEGER NOT NULL DEFAULT 1,
  note TEXT,
  creato_il TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ── Catalogo articoli / servizi ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS articoli (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codice TEXT UNIQUE NOT NULL,
  descrizione TEXT NOT NULL,
  descrizione_estesa TEXT,  -- testo lungo per l'AI: materiale, uso, specifiche
  unita_misura TEXT NOT NULL DEFAULT 'pz',
  categoria TEXT,
  classe TEXT,              -- classe merceologica (es. Informatica, Cancelleria)
  sottoclasse TEXT,         -- sottoclasse (es. Monitor, Toner e cartucce)
  aliquota_iva REAL NOT NULL DEFAULT 22.0,
  prezzo_vendita REAL,      -- prezzo di listino NETTO (ciclo attivo)
  prezzo_acquisto REAL,     -- prezzo di acquisto NETTO (ciclo passivo)
  codice_barre TEXT,        -- EAN-13 per il negozio (generato automaticamente)
  marca_id INTEGER,         -- → marche.id
  scorta_minima REAL,       -- sotto questa giacenza l'articolo è da riordinare
  fornitore_id INTEGER,     -- fornitore abituale (→ fornitori.id), impostato dall'import fatture
  codice_fornitore TEXT,    -- codice articolo del fornitore, per riconoscerlo alle fatture successive
  -- Prezzi IVA INCLUSA, calcolati automaticamente e arrotondati a 2 decimali.
  -- Sono sempre coerenti con prezzo netto + aliquota_iva: non vanno inseriti a mano.
  prezzo_vendita_ivato  REAL GENERATED ALWAYS AS (ROUND(prezzo_vendita  * (1 + aliquota_iva/100.0), 2)) VIRTUAL,
  prezzo_acquisto_ivato REAL GENERATED ALWAYS AS (ROUND(prezzo_acquisto * (1 + aliquota_iva/100.0), 2)) VIRTUAL,
  margine_unitario      REAL GENERATED ALWAYS AS (ROUND(prezzo_vendita - prezzo_acquisto, 2)) VIRTUAL,
  parole_chiave TEXT,       -- sinonimi, nomi alternativi, abbreviazioni (AI-friendly)
  attivo INTEGER NOT NULL DEFAULT 1,
  note TEXT
);

-- ── FTS5: ricerca full-text su articoli ──────────────────────────────────────
-- Consente query come: SELECT * FROM articoli_fts WHERE articoli_fts MATCH 'disco usb'
-- content=articoli mantiene la sincronizzazione con la tabella sorgente
CREATE VIRTUAL TABLE IF NOT EXISTS articoli_fts USING fts5(
  descrizione,
  descrizione_estesa,
  parole_chiave,
  categoria,
  content = articoli,
  content_rowid = id,
  tokenize = 'unicode61 remove_diacritics 1'
);

-- Trigger per mantenere FTS aggiornato
CREATE TRIGGER IF NOT EXISTS articoli_fts_insert AFTER INSERT ON articoli BEGIN
  INSERT INTO articoli_fts(rowid, descrizione, descrizione_estesa, parole_chiave, categoria)
  VALUES (new.id, new.descrizione, new.descrizione_estesa, new.parole_chiave, new.categoria);
END;
CREATE TRIGGER IF NOT EXISTS articoli_fts_delete AFTER DELETE ON articoli BEGIN
  INSERT INTO articoli_fts(articoli_fts, rowid, descrizione, descrizione_estesa, parole_chiave, categoria)
  VALUES ('delete', old.id, old.descrizione, old.descrizione_estesa, old.parole_chiave, old.categoria);
END;
CREATE TRIGGER IF NOT EXISTS articoli_fts_update AFTER UPDATE ON articoli BEGIN
  INSERT INTO articoli_fts(articoli_fts, rowid, descrizione, descrizione_estesa, parole_chiave, categoria)
  VALUES ('delete', old.id, old.descrizione, old.descrizione_estesa, old.parole_chiave, old.categoria);
  INSERT INTO articoli_fts(rowid, descrizione, descrizione_estesa, parole_chiave, categoria)
  VALUES (new.id, new.descrizione, new.descrizione_estesa, new.parole_chiave, new.categoria);
END;

-- ── FTS5: ricerca full-text su fornitori e clienti ──────────────────────────
CREATE VIRTUAL TABLE IF NOT EXISTS fornitori_fts USING fts5(
  ragione_sociale, categoria, parole_chiave, citta,
  content = fornitori, content_rowid = id,
  tokenize = 'unicode61 remove_diacritics 1'
);
CREATE TRIGGER IF NOT EXISTS fornitori_fts_insert AFTER INSERT ON fornitori BEGIN
  INSERT INTO fornitori_fts(rowid, ragione_sociale, categoria, parole_chiave, citta)
  VALUES (new.id, new.ragione_sociale, new.categoria, new.parole_chiave, new.citta);
END;
CREATE TRIGGER IF NOT EXISTS fornitori_fts_update AFTER UPDATE ON fornitori BEGIN
  INSERT INTO fornitori_fts(fornitori_fts, rowid, ragione_sociale, categoria, parole_chiave, citta)
  VALUES ('delete', old.id, old.ragione_sociale, old.categoria, old.parole_chiave, old.citta);
  INSERT INTO fornitori_fts(rowid, ragione_sociale, categoria, parole_chiave, citta)
  VALUES (new.id, new.ragione_sociale, new.categoria, new.parole_chiave, new.citta);
END;
CREATE TRIGGER IF NOT EXISTS fornitori_fts_delete AFTER DELETE ON fornitori BEGIN
  INSERT INTO fornitori_fts(fornitori_fts, rowid, ragione_sociale, categoria, parole_chiave, citta)
  VALUES ('delete', old.id, old.ragione_sociale, old.categoria, old.parole_chiave, old.citta);
END;

CREATE VIRTUAL TABLE IF NOT EXISTS clienti_fts USING fts5(
  ragione_sociale, parole_chiave, citta,
  content = clienti, content_rowid = id,
  tokenize = 'unicode61 remove_diacritics 1'
);
CREATE TRIGGER IF NOT EXISTS clienti_fts_insert AFTER INSERT ON clienti BEGIN
  INSERT INTO clienti_fts(rowid, ragione_sociale, parole_chiave, citta)
  VALUES (new.id, new.ragione_sociale, new.parole_chiave, new.citta);
END;
CREATE TRIGGER IF NOT EXISTS clienti_fts_update AFTER UPDATE ON clienti BEGIN
  INSERT INTO clienti_fts(clienti_fts, rowid, ragione_sociale, parole_chiave, citta)
  VALUES ('delete', old.id, old.ragione_sociale, old.parole_chiave, old.citta);
  INSERT INTO clienti_fts(rowid, ragione_sociale, parole_chiave, citta)
  VALUES (new.id, new.ragione_sociale, new.parole_chiave, new.citta);
END;
CREATE TRIGGER IF NOT EXISTS clienti_fts_delete AFTER DELETE ON clienti BEGIN
  INSERT INTO clienti_fts(clienti_fts, rowid, ragione_sociale, parole_chiave, citta)
  VALUES ('delete', old.id, old.ragione_sociale, old.parole_chiave, old.citta);
END;

-- ── Ordini di acquisto ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ordini (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT UNIQUE NOT NULL,
  fornitore_id INTEGER NOT NULL REFERENCES fornitori(id),
  data_ordine TEXT NOT NULL,
  data_consegna_prevista TEXT,
  stato TEXT NOT NULL DEFAULT 'in attesa',
  -- valori: in attesa | confermato | consegnato parziale | consegnato | annullato
  note TEXT,
  creato_il TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS righe_ordine (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ordine_id INTEGER NOT NULL REFERENCES ordini(id),
  articolo_id INTEGER REFERENCES articoli(id),
  descrizione TEXT NOT NULL,
  quantita REAL NOT NULL,
  prezzo_unitario REAL NOT NULL,
  aliquota_iva REAL NOT NULL DEFAULT 22.0,
  note TEXT
);

-- ── DDT (Documenti di Trasporto) ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ddt (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT NOT NULL,
  fornitore_id INTEGER NOT NULL REFERENCES fornitori(id),
  data_ddt TEXT NOT NULL,
  data_ricevimento TEXT,
  ordine_id INTEGER REFERENCES ordini(id),
  note TEXT
);

CREATE TABLE IF NOT EXISTS righe_ddt (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ddt_id INTEGER NOT NULL REFERENCES ddt(id),
  articolo_id INTEGER REFERENCES articoli(id),
  descrizione TEXT NOT NULL,
  quantita REAL NOT NULL,
  unita_misura TEXT
);

-- ── Fatture di acquisto (ciclo passivo) ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS fatture (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero_fattura TEXT NOT NULL,
  fornitore_id INTEGER NOT NULL REFERENCES fornitori(id),
  data_fattura TEXT NOT NULL,
  data_ricezione TEXT,
  data_scadenza TEXT,
  imponibile REAL NOT NULL,
  totale_iva REAL NOT NULL,
  totale REAL NOT NULL,
  stato_pagamento TEXT NOT NULL DEFAULT 'da pagare',
  -- valori: da pagare | pagata parziale | pagata
  data_pagamento TEXT,
  metodo_pagamento TEXT,
  note TEXT,
  creato_il TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS righe_fattura (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fattura_id INTEGER NOT NULL REFERENCES fatture(id),
  articolo_id INTEGER REFERENCES articoli(id),
  descrizione TEXT NOT NULL,
  quantita REAL NOT NULL,
  prezzo_unitario REAL NOT NULL,
  aliquota_iva REAL NOT NULL DEFAULT 22.0,
  imponibile REAL NOT NULL,
  importo_iva REAL NOT NULL,
  natura_iva TEXT
  -- natura_iva per esenzioni: N1, N2.1, N2.2, N3.*, N4, N5, N6.*, N7
);

-- ── Preventivi (ciclo attivo — offerte ai clienti) ───────────────────────────
CREATE TABLE IF NOT EXISTS preventivi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT UNIQUE NOT NULL,
  cliente_id INTEGER REFERENCES clienti(id),
  cliente_nome TEXT,          -- copia del nome al momento del preventivo
  data TEXT NOT NULL,
  validita_giorni INTEGER NOT NULL DEFAULT 30,
  imponibile REAL NOT NULL DEFAULT 0,
  totale_iva REAL NOT NULL DEFAULT 0,
  totale REAL NOT NULL DEFAULT 0,
  stato TEXT NOT NULL DEFAULT 'bozza',   -- bozza | inviato | accettato | rifiutato
  canale TEXT,                -- es. telegram
  note TEXT,
  creato_il TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS righe_preventivo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  preventivo_id INTEGER NOT NULL REFERENCES preventivi(id),
  articolo_id INTEGER REFERENCES articoli(id),
  descrizione TEXT NOT NULL,
  quantita REAL NOT NULL,
  prezzo_unitario REAL NOT NULL,   -- netto
  aliquota_iva REAL NOT NULL DEFAULT 22.0,
  imponibile REAL NOT NULL,
  importo_iva REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_preventivi_cliente ON preventivi(cliente_id);
CREATE INDEX IF NOT EXISTS idx_preventivi_stato   ON preventivi(stato);
CREATE INDEX IF NOT EXISTS idx_righe_prev_prev    ON righe_preventivo(preventivo_id);

-- ── Note di credito ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS note_credito (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT NOT NULL,
  fornitore_id INTEGER NOT NULL REFERENCES fornitori(id),
  fattura_riferimento_id INTEGER REFERENCES fatture(id),
  data TEXT NOT NULL,
  imponibile REAL NOT NULL,
  totale_iva REAL NOT NULL,
  totale REAL NOT NULL,
  motivo TEXT,
  note TEXT
);

-- ── Indici per le query più frequenti ────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_fatture_fornitore   ON fatture(fornitore_id);
CREATE INDEX IF NOT EXISTS idx_fatture_data        ON fatture(data_fattura);
CREATE INDEX IF NOT EXISTS idx_fatture_stato       ON fatture(stato_pagamento);
CREATE INDEX IF NOT EXISTS idx_righe_fatt_fattura  ON righe_fattura(fattura_id);
CREATE INDEX IF NOT EXISTS idx_righe_fatt_articolo ON righe_fattura(articolo_id);
CREATE INDEX IF NOT EXISTS idx_ordini_fornitore    ON ordini(fornitore_id);
CREATE INDEX IF NOT EXISTS idx_ddt_fornitore       ON ddt(fornitore_id);
CREATE INDEX IF NOT EXISTS idx_articoli_categoria  ON articoli(categoria);
CREATE INDEX IF NOT EXISTS idx_clienti_piva        ON clienti(partita_iva);
