-- Schema del database gestionale (SQLite)
-- Versione 1.0

CREATE TABLE IF NOT EXISTS fornitori (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ragione_sociale TEXT NOT NULL,
  partita_iva TEXT UNIQUE,
  codice_fiscale TEXT,
  codice_sdi TEXT,
  indirizzo TEXT,
  cap TEXT,
  citta TEXT,
  provincia TEXT,
  nazione TEXT NOT NULL DEFAULT 'IT',
  telefono TEXT,
  email TEXT,
  categoria TEXT,
  attivo INTEGER NOT NULL DEFAULT 1,
  note TEXT,
  creato_il TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS articoli (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codice TEXT UNIQUE NOT NULL,
  descrizione TEXT NOT NULL,
  unita_misura TEXT NOT NULL DEFAULT 'pz',
  categoria TEXT,
  aliquota_iva REAL NOT NULL DEFAULT 22.0,
  note TEXT
);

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
  -- natura_iva usata per esenzioni/esclusioni: N1, N2.1, N2.2, N3.*, N4, N5, N6.*, N7
);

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

-- Indici per le query più frequenti
CREATE INDEX IF NOT EXISTS idx_fatture_fornitore ON fatture(fornitore_id);
CREATE INDEX IF NOT EXISTS idx_fatture_data ON fatture(data_fattura);
CREATE INDEX IF NOT EXISTS idx_fatture_stato ON fatture(stato_pagamento);
CREATE INDEX IF NOT EXISTS idx_righe_fattura_fattura ON righe_fattura(fattura_id);
CREATE INDEX IF NOT EXISTS idx_righe_fattura_articolo ON righe_fattura(articolo_id);
CREATE INDEX IF NOT EXISTS idx_ordini_fornitore ON ordini(fornitore_id);
CREATE INDEX IF NOT EXISTS idx_ddt_fornitore ON ddt(fornitore_id);
