// Registro delle sezioni del gestionale: menu + definizione di ogni elenco.
//
// Aggiungere una sezione = aggiungere una voce in MENU e una in ENTITA.
// Ogni entità è una SELECT con colonne già etichettate ("Etichetta"); il server la
// avvolge in una sottoquery per ricerca, ordinamento e paginazione.
// Le stringhe SQL sono costanti scritte qui (mai input utente): la ricerca usa parametri.
//
// tipi colonna: euro | data | num | perc | badge | bool | codice

const docCliente = (tipo, extraCol = "", extraJoin = "") => `
  SELECT d.id, d.numero AS "Numero", d.data AS "Data", COALESCE(c.ragione_sociale, '—') AS "Cliente"${extraCol},
         d.imponibile AS "Imponibile", d.iva AS "IVA", d.totale AS "Totale", d.stato AS "Stato"
  FROM documenti d LEFT JOIN clienti c ON c.id = d.cliente_id ${extraJoin}
  WHERE d.tipo = '${tipo}'`;
const docFornitore = (tipo, extraCol = "", extraJoin = "") => `
  SELECT d.id, d.numero AS "Numero", d.data AS "Data", COALESCE(f.ragione_sociale, '—') AS "Fornitore"${extraCol},
         d.imponibile AS "Imponibile", d.iva AS "IVA", d.totale AS "Totale", d.stato AS "Stato", d.note AS "Note"
  FROM documenti d LEFT JOIN fornitori f ON f.id = d.fornitore_id ${extraJoin}
  WHERE d.tipo = '${tipo}'`;
const TOT = { Imponibile: "euro", IVA: "euro", Totale: "euro", Data: "data", Stato: "badge", Numero: "codice" };
const DDT_COL = `, ct.descrizione AS "Causale", v.ragione_sociale AS "Vettore"`;
const DDT_JOIN = `LEFT JOIN causali_trasporto ct ON ct.id = d.causale_trasporto_id LEFT JOIN vettori v ON v.id = d.vettore_id`;

const giacenza = `(SELECT COALESCE(SUM(m.quantita),0) FROM movimenti_magazzino m WHERE m.articolo_id = a.id)`;

export const ENTITA = {
  // ── Anagrafiche ────────────────────────────────────────────────────────────
  clienti: { titolo: "Clienti", cerca: ["Ragione sociale", "Città", "Partita IVA", "Email"], ordine: `"Ragione sociale"`,
    tipi: { Tipo: "badge", "Partita IVA": "codice" },
    sql: `SELECT id, ragione_sociale AS "Ragione sociale", tipo AS "Tipo", partita_iva AS "Partita IVA", citta AS "Città",
          provincia AS "Prov.", telefono AS "Telefono", email AS "Email", codice_sdi AS "Codice SDI" FROM clienti` },
  fornitori: { titolo: "Fornitori", cerca: ["Ragione sociale", "Città", "Categoria"], ordine: `"Ragione sociale"`,
    tipi: { Categoria: "badge", "Partita IVA": "codice" },
    sql: `SELECT id, ragione_sociale AS "Ragione sociale", categoria AS "Categoria", partita_iva AS "Partita IVA",
          citta AS "Città", telefono AS "Telefono", email AS "Email" FROM fornitori` },
  tecnici: { titolo: "Tecnici", cerca: ["Nome", "Specializzazione"], ordine: `"Nome"`,
    tipi: { "Costo orario": "euro", Interventi: "num" },
    sql: `SELECT t.id, t.nome || ' ' || t.cognome AS "Nome", t.specializzazione AS "Specializzazione", t.telefono AS "Telefono",
          t.email AS "Email", t.costo_orario AS "Costo orario",
          (SELECT COUNT(*) FROM interventi i WHERE i.tecnico_id = t.id) AS "Interventi" FROM tecnici t` },
  vettori: { titolo: "Vettori", cerca: ["Ragione sociale", "Servizio"], ordine: `"Ragione sociale"`,
    sql: `SELECT id, ragione_sociale AS "Ragione sociale", tipo_servizio AS "Servizio", citta AS "Città",
          telefono AS "Telefono", email AS "Email" FROM vettori` },
  agenti: { titolo: "Agenti", cerca: ["Nome", "Zona"], ordine: `"Nome"`, tipi: { Provvigione: "perc" },
    sql: `SELECT id, nome || ' ' || cognome AS "Nome", zona AS "Zona", provvigione_perc AS "Provvigione",
          telefono AS "Telefono", email AS "Email" FROM agenti` },
  categorie_anagrafiche: { titolo: "Categorie anagrafiche", cerca: ["Nome"], ordine: `"Tipo", "Nome"`, tipi: { Tipo: "badge" },
    sql: `SELECT id, nome AS "Nome", tipo AS "Tipo", descrizione AS "Descrizione" FROM categorie_anagrafiche` },

  // ── Prodotti e servizi ─────────────────────────────────────────────────────
  prodotti: { titolo: "Prodotti e servizi", cerca: ["Codice", "Descrizione", "Classe", "Sottoclasse", "Marca", "Codice a barre"], ordine: `"Classe", "Sottoclasse", "Descrizione"`,
    tipi: { Codice: "codice", "Prezzo acquisto": "euro", "Prezzo vendita": "euro", "IVA %": "perc", Giacenza: "num", "Codice a barre": "codice", Classe: "badge" },
    sql: `SELECT a.id, a.codice AS "Codice", a.descrizione AS "Descrizione", a.classe AS "Classe", a.sottoclasse AS "Sottoclasse",
          m.nome AS "Marca", a.unita_misura AS "U.M.", a.prezzo_acquisto AS "Prezzo acquisto", a.prezzo_vendita AS "Prezzo vendita",
          a.aliquota_iva AS "IVA %", ${giacenza} AS "Giacenza", a.codice_barre AS "Codice a barre"
          FROM articoli a LEFT JOIN marche m ON m.id = a.marca_id` },
  apparecchi_cliente: { titolo: "Apparecchi cliente", cerca: ["Cliente", "Modello", "Matricola", "Marca"], ordine: `"Cliente"`,
    tipi: { Installazione: "data", "Fine garanzia": "data", Garanzia: "badge", Matricola: "codice" },
    sql: `SELECT ap.id, c.ragione_sociale AS "Cliente", m.nome AS "Marca", ap.modello AS "Modello", ap.matricola AS "Matricola",
          ap.ubicazione AS "Ubicazione", ap.data_installazione AS "Installazione", ap.scadenza_garanzia AS "Fine garanzia",
          CASE WHEN ap.scadenza_garanzia >= date('now') THEN 'In garanzia' ELSE 'Fuori garanzia' END AS "Garanzia"
          FROM apparecchi_cliente ap LEFT JOIN clienti c ON c.id = ap.cliente_id LEFT JOIN marche m ON m.id = ap.marca_id` },
  categorie_prodotti: { titolo: "Categorie prodotti", cerca: ["Classe", "Sottoclasse"], ordine: `"Classe", "Sottoclasse"`,
    tipi: { Prodotti: "num", "Prezzo medio": "euro", Classe: "badge" },
    sql: `SELECT MIN(id) AS id, classe AS "Classe", sottoclasse AS "Sottoclasse", COUNT(*) AS "Prodotti",
          ROUND(AVG(prezzo_vendita), 2) AS "Prezzo medio" FROM articoli GROUP BY classe, sottoclasse` },
  marche: { titolo: "Marche", cerca: ["Marca", "Paese"], ordine: `"Marca"`, tipi: { Prodotti: "num" },
    sql: `SELECT m.id, m.nome AS "Marca", m.paese AS "Paese", m.sito AS "Sito",
          (SELECT COUNT(*) FROM articoli a WHERE a.marca_id = m.id) AS "Prodotti" FROM marche m` },
  aliquote_iva: { titolo: "Aliquote IVA", cerca: ["Codice", "Descrizione"], ordine: `"Aliquota" DESC, "Codice"`,
    tipi: { Aliquota: "perc", Codice: "codice" },
    sql: `SELECT id, codice AS "Codice", aliquota AS "Aliquota", descrizione AS "Descrizione", natura AS "Natura" FROM aliquote_iva` },
  unita_misura: { titolo: "Unità di misura", cerca: ["Codice", "Descrizione"], ordine: `"Codice"`, tipi: { Codice: "codice" },
    sql: `SELECT id, codice AS "Codice", descrizione AS "Descrizione" FROM unita_misura` },

  // ── Eventi ─────────────────────────────────────────────────────────────────
  planning: { titolo: "Planning", vista: "agenda", cerca: ["Cliente", "Tecnico", "Descrizione"], ordine: `"Data", "Ora"`,
    tipi: { Data: "data", Stato: "badge", Numero: "codice" },
    sql: `SELECT i.id, i.data AS "Data", i.ora AS "Ora", i.durata_min AS "Durata (min)", i.numero AS "Numero", c.ragione_sociale AS "Cliente",
          t.nome || ' ' || t.cognome AS "Tecnico", te.nome AS "Tipo", i.descrizione AS "Descrizione", se.nome AS "Stato"
          FROM interventi i LEFT JOIN clienti c ON c.id = i.cliente_id LEFT JOIN tecnici t ON t.id = i.tecnico_id
          LEFT JOIN tipi_evento te ON te.id = i.tipo_evento_id LEFT JOIN stati_evento se ON se.id = i.stato_evento_id
          WHERE i.data >= date('now', '-1 day') AND i.stato_evento_id <> 5` },
  interventi: { titolo: "Interventi", cerca: ["Numero", "Cliente", "Tecnico", "Descrizione", "Stato"], ordine: `"Data" DESC, "Ora" DESC`,
    tipi: { Data: "data", Stato: "badge", Numero: "codice" },
    sql: `SELECT i.id, i.numero AS "Numero", i.data AS "Data", i.ora AS "Ora", c.ragione_sociale AS "Cliente",
          t.nome || ' ' || t.cognome AS "Tecnico", ce.nome AS "Categoria", te.nome AS "Tipo", i.descrizione AS "Descrizione",
          se.nome AS "Stato", i.esito AS "Esito"
          FROM interventi i LEFT JOIN clienti c ON c.id = i.cliente_id LEFT JOIN tecnici t ON t.id = i.tecnico_id
          LEFT JOIN categorie_evento ce ON ce.id = i.categoria_evento_id LEFT JOIN tipi_evento te ON te.id = i.tipo_evento_id
          LEFT JOIN stati_evento se ON se.id = i.stato_evento_id` },
  commesse: { titolo: "Commesse", cerca: ["Codice", "Cliente", "Descrizione", "Stato"], ordine: `"Inizio" DESC`,
    tipi: { Codice: "codice", Inizio: "data", "Fine prevista": "data", Budget: "euro", Stato: "badge", Interventi: "num" },
    sql: `SELECT co.id, co.codice AS "Codice", c.ragione_sociale AS "Cliente", co.descrizione AS "Descrizione",
          co.data_inizio AS "Inizio", co.data_fine_prevista AS "Fine prevista", co.budget AS "Budget", co.stato AS "Stato",
          (SELECT COUNT(*) FROM interventi i WHERE i.commessa_id = co.id) AS "Interventi"
          FROM commesse co LEFT JOIN clienti c ON c.id = co.cliente_id` },
  stati_evento: { titolo: "Stati evento", cerca: ["Stato"], ordine: `id`, tipi: { Stato: "badge", Chiuso: "bool" },
    sql: `SELECT id, nome AS "Stato", chiuso AS "Chiuso", (SELECT COUNT(*) FROM interventi i WHERE i.stato_evento_id = s.id) AS "Interventi" FROM stati_evento s` },
  categorie_evento: { titolo: "Categorie evento", cerca: ["Categoria"], ordine: `"Categoria"`,
    sql: `SELECT id, nome AS "Categoria", (SELECT COUNT(*) FROM interventi i WHERE i.categoria_evento_id = c.id) AS "Interventi" FROM categorie_evento c` },
  tipi_evento: { titolo: "Tipi evento", cerca: ["Tipo"], ordine: `"Tipo"`,
    sql: `SELECT id, nome AS "Tipo", durata_min AS "Durata standard (min)" FROM tipi_evento` },
  tipi_manutenzione: { titolo: "Tipi manutenzione", cerca: ["Tipo"], ordine: `"Tipo"`,
    sql: `SELECT id, nome AS "Tipo", COALESCE(periodicita_mesi || ' mesi', 'a chiamata') AS "Periodicità" FROM tipi_manutenzione` },
  ferie: { titolo: "Ferie", cerca: ["Tecnico", "Tipo"], ordine: `"Dal" DESC`, tipi: { Dal: "data", Al: "data", Tipo: "badge", Approvato: "bool", Giorni: "num" },
    sql: `SELECT f.id, t.nome || ' ' || t.cognome AS "Tecnico", f.tipo AS "Tipo", f.data_inizio AS "Dal", f.data_fine AS "Al",
          CAST(julianday(f.data_fine) - julianday(f.data_inizio) + 1 AS INTEGER) AS "Giorni", f.approvato AS "Approvato"
          FROM ferie f LEFT JOIN tecnici t ON t.id = f.tecnico_id` },

  // ── Contratti ──────────────────────────────────────────────────────────────
  contratti: { titolo: "Contratti", cerca: ["Numero", "Cliente", "Pacchetto", "Stato"], ordine: `"Fine"`,
    tipi: { Numero: "codice", Inizio: "data", Fine: "data", Importo: "euro", Stato: "badge", Fatturazione: "badge", Rinnovo: "bool" },
    sql: `SELECT k.id, k.numero AS "Numero", c.ragione_sociale AS "Cliente", p.nome AS "Pacchetto", k.data_inizio AS "Inizio",
          k.data_fine AS "Fine", k.importo AS "Importo", sc.nome AS "Stato", sf.nome AS "Fatturazione", k.rinnovo_automatico AS "Rinnovo"
          FROM contratti k LEFT JOIN clienti c ON c.id = k.cliente_id LEFT JOIN pacchetti p ON p.id = k.pacchetto_id
          LEFT JOIN stati_contratto sc ON sc.id = k.stato_id LEFT JOIN stati_fatturazione_contratto sf ON sf.id = k.stato_fatturazione_id` },
  pacchetti: { titolo: "Pacchetti", cerca: ["Pacchetto"], ordine: `"Prezzo"`, tipi: { Prezzo: "euro" },
    sql: `SELECT id, nome AS "Pacchetto", ore_incluse AS "Ore incluse", COALESCE(interventi_inclusi, 'illimitati') AS "Interventi inclusi",
          durata_mesi AS "Durata (mesi)", prezzo AS "Prezzo" FROM pacchetti` },
  stati_contratto: { titolo: "Stati contratto", cerca: ["Stato"], ordine: `id`, tipi: { Stato: "badge" },
    sql: `SELECT id, nome AS "Stato", (SELECT COUNT(*) FROM contratti k WHERE k.stato_id = s.id) AS "Contratti" FROM stati_contratto s` },
  stati_fatturazione_contratto: { titolo: "Stati fatturazione contratto", cerca: ["Stato"], ordine: `id`, tipi: { Stato: "badge" },
    sql: `SELECT id, nome AS "Stato", (SELECT COUNT(*) FROM contratti k WHERE k.stato_fatturazione_id = s.id) AS "Contratti" FROM stati_fatturazione_contratto s` },

  // ── Magazzino ──────────────────────────────────────────────────────────────
  movimenti_magazzino: { titolo: "Movimenti magazzino", cerca: ["Articolo", "Deposito", "Causale", "Riferimento"], ordine: `"Data" DESC, id DESC`,
    tipi: { Data: "data", Quantità: "num", Causale: "badge" },
    sql: `SELECT m.id, m.data AS "Data", a.descrizione AS "Articolo", d.nome AS "Deposito", ct.descrizione AS "Causale",
          m.quantita AS "Quantità", m.riferimento AS "Riferimento"
          FROM movimenti_magazzino m LEFT JOIN articoli a ON a.id = m.articolo_id LEFT JOIN depositi d ON d.id = m.deposito_id
          LEFT JOIN causali_trasporto ct ON ct.id = m.causale_id` },
  inventario: { titolo: "Inventario magazzino", cerca: ["Articolo", "Deposito", "Codice"], ordine: `"Deposito", "Articolo"`,
    tipi: { Codice: "codice", Giacenza: "num", "Costo unitario": "euro", Valore: "euro" },
    sql: `SELECT MIN(m.id) AS id, d.nome AS "Deposito", a.codice AS "Codice", a.descrizione AS "Articolo", SUM(m.quantita) AS "Giacenza",
          a.prezzo_acquisto AS "Costo unitario", ROUND(SUM(m.quantita) * a.prezzo_acquisto, 2) AS "Valore"
          FROM movimenti_magazzino m JOIN articoli a ON a.id = m.articolo_id JOIN depositi d ON d.id = m.deposito_id
          GROUP BY m.deposito_id, m.articolo_id HAVING SUM(m.quantita) <> 0` },
  disponibilita: { titolo: "Disponibilità articoli", cerca: ["Articolo", "Codice", "Stato"], ordine: `"Disponibile"`,
    tipi: { Codice: "codice", Giacenza: "num", Impegnato: "num", Disponibile: "num", "Scorta minima": "num", Stato: "badge" },
    sql: `SELECT a.id, a.codice AS "Codice", a.descrizione AS "Articolo", ${giacenza} AS "Giacenza",
          (SELECT COALESCE(SUM(r.quantita),0) FROM righe_documento r JOIN documenti d ON d.id = r.documento_id
             WHERE r.articolo_id = a.id AND d.tipo = 'ordine_cliente' AND d.stato IN ('Da evadere','Evaso parzialmente')) AS "Impegnato",
          ${giacenza} - (SELECT COALESCE(SUM(r.quantita),0) FROM righe_documento r JOIN documenti d ON d.id = r.documento_id
             WHERE r.articolo_id = a.id AND d.tipo = 'ordine_cliente' AND d.stato IN ('Da evadere','Evaso parzialmente')) AS "Disponibile",
          a.scorta_minima AS "Scorta minima",
          CASE WHEN ${giacenza} <= 0 THEN 'Esaurito' WHEN ${giacenza} < a.scorta_minima THEN 'Sotto scorta' ELSE 'Disponibile' END AS "Stato"
          FROM articoli a WHERE a.scorta_minima IS NOT NULL` },
  depositi: { titolo: "Depositi", cerca: ["Deposito", "Città"], ordine: `"Codice"`, tipi: { Codice: "codice", Articoli: "num", "Valore merce": "euro" },
    sql: `SELECT d.id, d.codice AS "Codice", d.nome AS "Deposito", d.citta AS "Città", d.responsabile AS "Responsabile",
          (SELECT COUNT(*) FROM (SELECT articolo_id FROM movimenti_magazzino m WHERE m.deposito_id = d.id GROUP BY articolo_id HAVING SUM(quantita) > 0)) AS "Articoli",
          (SELECT ROUND(SUM(m.quantita * a.prezzo_acquisto), 2) FROM movimenti_magazzino m JOIN articoli a ON a.id = m.articolo_id WHERE m.deposito_id = d.id) AS "Valore merce"
          FROM depositi d` },
  causali_trasporto: { titolo: "Causali trasporto", cerca: ["Codice", "Descrizione"], ordine: `"Codice"`, tipi: { Codice: "codice", Effetto: "badge" },
    sql: `SELECT id, codice AS "Codice", descrizione AS "Descrizione",
          CASE segno WHEN 1 THEN 'Carico' WHEN -1 THEN 'Scarico' ELSE 'Nessun effetto' END AS "Effetto" FROM causali_trasporto` },

  // ── Vendite ────────────────────────────────────────────────────────────────
  offerte: { titolo: "Offerte", cerca: ["Numero", "Cliente", "Stato"], ordine: `"Data" DESC`, tipi: TOT, sql: docCliente("offerta") },
  ordini_cliente: { titolo: "Ordini da cliente", cerca: ["Numero", "Cliente", "Stato"], ordine: `"Data" DESC`, tipi: TOT, sql: docCliente("ordine_cliente") },
  ddt_cliente: { titolo: "DDT a cliente", cerca: ["Numero", "Cliente", "Vettore"], ordine: `"Data" DESC`, tipi: TOT, sql: docCliente("ddt_cliente", DDT_COL, DDT_JOIN) },
  ddt_da_cliente: { titolo: "DDT da cliente", cerca: ["Numero", "Cliente", "Causale"], ordine: `"Data" DESC`, tipi: TOT, sql: docCliente("ddt_da_cliente", DDT_COL, DDT_JOIN) },
  proforma: { titolo: "Fatture proforma", cerca: ["Numero", "Cliente"], ordine: `"Data" DESC`, tipi: TOT, sql: docCliente("proforma") },
  fatture_cliente: { titolo: "Fatture a cliente", cerca: ["Numero", "Cliente", "Pagamento"], ordine: `"Data" DESC`, azione: "xml",
    tipi: { ...TOT, Pagamento: "badge" },
    sql: docCliente("fattura_cliente", `, cp.descrizione AS "Pagamento"`, `LEFT JOIN condizioni_pagamento cp ON cp.id = d.condizione_pagamento_id`) },
  note_credito_cliente: { titolo: "Note credito a cliente", cerca: ["Numero", "Cliente"], ordine: `"Data" DESC`, tipi: TOT, sql: docCliente("nota_credito_cliente") },
  autofatture: { titolo: "Autofatture", cerca: ["Numero", "Fornitore"], ordine: `"Data" DESC`, tipi: TOT, sql: docFornitore("autofattura") },
  corrispettivi: { titolo: "Corrispettivi", cerca: ["Numero"], ordine: `"Data" DESC`, tipi: TOT,
    sql: `SELECT id, numero AS "Numero", data AS "Data", imponibile AS "Imponibile", iva AS "IVA", totale AS "Totale", stato AS "Stato"
          FROM documenti WHERE tipo = 'corrispettivo'` },
  fatturazione_differita: { titolo: "Fatturazione differita", cerca: ["Numero", "Cliente"], ordine: `"Cliente", "Data"`, tipi: TOT,
    descrizione: "DDT consegnati e non ancora fatturati: a fine mese diventano un'unica fattura per cliente.",
    sql: docCliente("ddt_cliente", DDT_COL, DDT_JOIN) + ` AND d.da_fatturare = 1` },

  // ── Acquisti ───────────────────────────────────────────────────────────────
  ordini_fornitore: { titolo: "Ordini a fornitore", cerca: ["Numero", "Fornitore", "Stato"], ordine: `"Data" DESC`,
    tipi: { Numero: "codice", Data: "data", "Consegna prevista": "data", Imponibile: "euro", Stato: "badge" },
    sql: `SELECT o.id, o.numero AS "Numero", o.data_ordine AS "Data", f.ragione_sociale AS "Fornitore",
          o.data_consegna_prevista AS "Consegna prevista",
          (SELECT ROUND(SUM(r.quantita * r.prezzo_unitario), 2) FROM righe_ordine r WHERE r.ordine_id = o.id) AS "Imponibile",
          o.stato AS "Stato", o.note AS "Note"
          FROM ordini o LEFT JOIN fornitori f ON f.id = o.fornitore_id` },
  ddt_fornitore: { titolo: "DDT da fornitore", cerca: ["Numero", "Fornitore", "Ordine"], ordine: `"Data" DESC`,
    tipi: { Numero: "codice", Data: "data", Ricevuto: "data", Righe: "num" },
    sql: `SELECT d.id, d.numero AS "Numero", d.data_ddt AS "Data", f.ragione_sociale AS "Fornitore", d.data_ricevimento AS "Ricevuto",
          o.numero AS "Ordine", (SELECT COUNT(*) FROM righe_ddt r WHERE r.ddt_id = d.id) AS "Righe"
          FROM ddt d LEFT JOIN fornitori f ON f.id = d.fornitore_id LEFT JOIN ordini o ON o.id = d.ordine_id` },
  fatture_fornitore: { titolo: "Fatture da fornitore", cerca: ["Numero", "Fornitore", "Stato"], ordine: `"Data" DESC`,
    tipi: { Numero: "codice", Data: "data", Scadenza: "data", Imponibile: "euro", IVA: "euro", Totale: "euro", Stato: "badge" },
    sql: `SELECT ft.id, ft.numero_fattura AS "Numero", ft.data_fattura AS "Data", f.ragione_sociale AS "Fornitore",
          ft.data_scadenza AS "Scadenza", ft.imponibile AS "Imponibile", ft.totale_iva AS "IVA", ft.totale AS "Totale",
          ft.stato_pagamento AS "Stato" FROM fatture ft LEFT JOIN fornitori f ON f.id = ft.fornitore_id` },
  note_credito_fornitore: { titolo: "Note credito da fornitore", cerca: ["Numero", "Fornitore", "Motivo"], ordine: `"Data" DESC`,
    tipi: { Numero: "codice", Data: "data", Imponibile: "euro", IVA: "euro", Totale: "euro" },
    sql: `SELECT n.id, n.numero AS "Numero", n.data AS "Data", f.ragione_sociale AS "Fornitore", ft.numero_fattura AS "Fattura rif.",
          n.imponibile AS "Imponibile", n.totale_iva AS "IVA", n.totale AS "Totale", n.motivo AS "Motivo"
          FROM note_credito n LEFT JOIN fornitori f ON f.id = n.fornitore_id LEFT JOIN fatture ft ON ft.id = n.fattura_riferimento_id` },
  ddt_a_fornitore: { titolo: "DDT a fornitore", cerca: ["Numero", "Fornitore"], ordine: `"Data" DESC`, tipi: TOT,
    sql: docFornitore("ddt_a_fornitore", `, ct.descrizione AS "Causale"`, `LEFT JOIN causali_trasporto ct ON ct.id = d.causale_trasporto_id`) },

  // ── Prima nota ─────────────────────────────────────────────────────────────
  movimenti_contabili: { titolo: "Movimenti", cerca: ["Descrizione", "Conto", "Causale", "Documento"], ordine: `"Data" DESC, id DESC`,
    tipi: { Data: "data", Dare: "euro", Avere: "euro", Causale: "badge" },
    sql: `SELECT m.id, m.data AS "Data", cc.descrizione AS "Causale", pc.codice || ' ' || pc.descrizione AS "Conto",
          m.descrizione AS "Descrizione", m.dare AS "Dare", m.avere AS "Avere", m.documento_rif AS "Documento"
          FROM movimenti_contabili m LEFT JOIN causali_contabili cc ON cc.id = m.causale_id LEFT JOIN piano_conti pc ON pc.id = m.conto_id` },
  saldi: { titolo: "Saldi", cerca: ["Conto", "Tipo"], ordine: `"Codice"`, tipi: { Codice: "codice", Tipo: "badge", Dare: "euro", Avere: "euro", Saldo: "euro" },
    sql: `SELECT p.id, p.codice AS "Codice", p.descrizione AS "Conto", p.tipo AS "Tipo",
          ROUND(COALESCE(SUM(m.dare),0), 2) AS "Dare", ROUND(COALESCE(SUM(m.avere),0), 2) AS "Avere",
          ROUND(COALESCE(SUM(m.dare),0) - COALESCE(SUM(m.avere),0), 2) AS "Saldo"
          FROM piano_conti p LEFT JOIN movimenti_contabili m ON m.conto_id = p.id GROUP BY p.id` },
  causali_contabili: { titolo: "Causali", cerca: ["Codice", "Descrizione"], ordine: `"Codice"`, tipi: { Codice: "codice" },
    sql: `SELECT c.id, c.codice AS "Codice", c.descrizione AS "Descrizione",
          (SELECT COUNT(*) FROM movimenti_contabili m WHERE m.causale_id = c.id) AS "Movimenti" FROM causali_contabili c` },
  piano_conti: { titolo: "Piano dei conti", cerca: ["Codice", "Descrizione", "Mastro"], ordine: `"Codice"`, tipi: { Codice: "codice", Tipo: "badge" },
    sql: `SELECT id, codice AS "Codice", descrizione AS "Descrizione", tipo AS "Tipo", mastro AS "Mastro" FROM piano_conti` },

  // ── Scadenze ───────────────────────────────────────────────────────────────
  condizioni_pagamento: { titolo: "Condizioni di pagamento", cerca: ["Codice", "Descrizione"], ordine: `"Codice"`,
    tipi: { Codice: "codice", "Fine mese": "bool", Modalità: "badge" },
    sql: `SELECT id, codice AS "Codice", descrizione AS "Descrizione", rate AS "Rate", giorni AS "Giorni",
          fine_mese AS "Fine mese", modalita AS "Modalità" FROM condizioni_pagamento` },
  distinta_riba: { titolo: "Distinta Riba", cerca: ["Cliente", "Documento"], ordine: `"Scadenza"`,
    descrizione: "Ricevute bancarie non ancora incassate: quelle non presentate vanno inserite nella prossima distinta.",
    tipi: { Scadenza: "data", Importo: "euro", Presentata: "bool", Documento: "codice" },
    sql: `SELECT s.id, c.ragione_sociale AS "Cliente", c.partita_iva AS "Partita IVA", s.documento_rif AS "Documento",
          s.data_scadenza AS "Scadenza", s.importo AS "Importo", s.presentata_riba AS "Presentata"
          FROM scadenze s LEFT JOIN clienti c ON c.id = s.cliente_id
          WHERE s.tipo = 'cliente' AND s.modalita = 'Ri.Ba.' AND s.pagato = 0` },
  scadenzario_clienti: { titolo: "Scadenzario clienti", cerca: ["Cliente", "Documento", "Stato"], ordine: `"Scadenza"`,
    tipi: { Scadenza: "data", Importo: "euro", Stato: "badge", Documento: "codice", Pagata: "data" },
    sql: `SELECT s.id, s.data_scadenza AS "Scadenza", c.ragione_sociale AS "Cliente", s.documento_rif AS "Documento",
          s.importo AS "Importo", s.modalita AS "Modalità",
          CASE WHEN s.pagato = 1 THEN 'Incassata' WHEN s.data_scadenza < date('now') THEN 'Scaduta' ELSE 'Da incassare' END AS "Stato",
          s.data_pagamento AS "Pagata" FROM scadenze s LEFT JOIN clienti c ON c.id = s.cliente_id WHERE s.tipo = 'cliente'` },
  scadenzario_fornitori: { titolo: "Scadenzario fornitori", cerca: ["Fornitore", "Documento", "Stato"], ordine: `"Scadenza"`,
    tipi: { Scadenza: "data", Importo: "euro", Stato: "badge", Documento: "codice", Pagata: "data" },
    sql: `SELECT s.id, s.data_scadenza AS "Scadenza", f.ragione_sociale AS "Fornitore", s.documento_rif AS "Documento",
          s.importo AS "Importo", s.modalita AS "Modalità",
          CASE WHEN s.pagato = 1 THEN 'Pagata' WHEN s.data_scadenza < date('now') THEN 'Scaduta' ELSE 'Da pagare' END AS "Stato",
          s.data_pagamento AS "Pagata" FROM scadenze s LEFT JOIN fornitori f ON f.id = s.fornitore_id WHERE s.tipo = 'fornitore'` },
  estratto_conto_clienti: { titolo: "Estratto conto clienti", cerca: ["Cliente"], ordine: `"Residuo" DESC`,
    tipi: { Documenti: "num", Totale: "euro", Incassato: "euro", Residuo: "euro", Scaduto: "euro" },
    sql: `SELECT c.id, c.ragione_sociale AS "Cliente", COUNT(DISTINCT s.documento_rif) AS "Documenti", ROUND(SUM(s.importo), 2) AS "Totale",
          ROUND(SUM(CASE WHEN s.pagato = 1 THEN s.importo ELSE 0 END), 2) AS "Incassato",
          ROUND(SUM(CASE WHEN s.pagato = 0 THEN s.importo ELSE 0 END), 2) AS "Residuo",
          ROUND(SUM(CASE WHEN s.pagato = 0 AND s.data_scadenza < date('now') THEN s.importo ELSE 0 END), 2) AS "Scaduto"
          FROM scadenze s JOIN clienti c ON c.id = s.cliente_id WHERE s.tipo = 'cliente' GROUP BY c.id` },
  estratto_conto_fornitori: { titolo: "Estratto conto fornitori", cerca: ["Fornitore"], ordine: `"Residuo" DESC`,
    tipi: { Documenti: "num", Totale: "euro", Pagato: "euro", Residuo: "euro", Scaduto: "euro" },
    sql: `SELECT f.id, f.ragione_sociale AS "Fornitore", COUNT(*) AS "Documenti", ROUND(SUM(s.importo), 2) AS "Totale",
          ROUND(SUM(CASE WHEN s.pagato = 1 THEN s.importo ELSE 0 END), 2) AS "Pagato",
          ROUND(SUM(CASE WHEN s.pagato = 0 THEN s.importo ELSE 0 END), 2) AS "Residuo",
          ROUND(SUM(CASE WHEN s.pagato = 0 AND s.data_scadenza < date('now') THEN s.importo ELSE 0 END), 2) AS "Scaduto"
          FROM scadenze s JOIN fornitori f ON f.id = s.fornitore_id WHERE s.tipo = 'fornitore' GROUP BY f.id` },
  solleciti: { titolo: "Solleciti pagamento", cerca: ["Cliente", "Documento", "Livello"], ordine: `"Giorni ritardo" DESC`,
    descrizione: "Scadenze clienti non incassate oltre la data: il livello di sollecito cresce con il ritardo.",
    tipi: { Scadenza: "data", Importo: "euro", "Giorni ritardo": "num", Livello: "badge", Documento: "codice" },
    sql: `SELECT s.id, c.ragione_sociale AS "Cliente", c.email AS "Email", s.documento_rif AS "Documento", s.data_scadenza AS "Scadenza",
          s.importo AS "Importo", CAST(julianday('now') - julianday(s.data_scadenza) AS INTEGER) AS "Giorni ritardo",
          CASE WHEN julianday('now') - julianday(s.data_scadenza) > 60 THEN '3° sollecito'
               WHEN julianday('now') - julianday(s.data_scadenza) > 30 THEN '2° sollecito' ELSE '1° sollecito' END AS "Livello"
          FROM scadenze s LEFT JOIN clienti c ON c.id = s.cliente_id
          WHERE s.tipo = 'cliente' AND s.pagato = 0 AND s.data_scadenza < date('now')` },

  // ── Ticket assistenza ──────────────────────────────────────────────────────
  ticket: { titolo: "Ticket", cerca: ["Numero", "Cliente", "Oggetto", "Stato", "Priorità"], ordine: `"Aperto il" DESC`,
    tipi: { Numero: "codice", "Aperto il": "data", "Chiuso il": "data", Stato: "badge", Priorità: "badge" },
    sql: `SELECT t.id, t.numero AS "Numero", t.aperto_il AS "Aperto il", c.ragione_sociale AS "Cliente", t.oggetto AS "Oggetto",
          t.priorita AS "Priorità", st.nome AS "Stato", te.nome || ' ' || te.cognome AS "Tecnico", t.canale AS "Canale", t.chiuso_il AS "Chiuso il"
          FROM ticket t LEFT JOIN clienti c ON c.id = t.cliente_id LEFT JOIN stati_ticket st ON st.id = t.stato_id
          LEFT JOIN tecnici te ON te.id = t.tecnico_id` },
  ticket_email: { titolo: "Email", cerca: ["Ticket", "Oggetto", "Mittente"], ordine: `"Data" DESC, id DESC`,
    tipi: { Data: "data", Ticket: "codice", Direzione: "badge" },
    sql: `SELECT e.id, e.data AS "Data", t.numero AS "Ticket", e.direzione AS "Direzione", e.mittente AS "Mittente",
          e.oggetto AS "Oggetto", e.testo AS "Testo" FROM ticket_email e LEFT JOIN ticket t ON t.id = e.ticket_id` },
  ticket_configurazioni: { titolo: "Configurazioni", cerca: ["Chiave", "Descrizione"], ordine: `"Chiave"`, tipi: { Chiave: "codice" },
    sql: `SELECT id, chiave AS "Chiave", valore AS "Valore", descrizione AS "Descrizione" FROM ticket_configurazioni` },
  stati_ticket: { titolo: "Stati", cerca: ["Stato"], ordine: `id`, tipi: { Stato: "badge", Chiuso: "bool" },
    sql: `SELECT id, nome AS "Stato", chiuso AS "Chiuso", (SELECT COUNT(*) FROM ticket t WHERE t.stato_id = s.id) AS "Ticket" FROM stati_ticket s` },

  // ── Statistiche ────────────────────────────────────────────────────────────
  analisi_periodo: { titolo: "Analisi periodo", cerca: ["Mese"], ordine: `"Mese" DESC`,
    tipi: { Fatturato: "euro", Corrispettivi: "euro", "Note credito": "euro", "Totale vendite": "euro", Documenti: "num" },
    sql: `SELECT MIN(id) AS id, strftime('%Y-%m', data) AS "Mese", COUNT(*) AS "Documenti",
          ROUND(SUM(CASE WHEN tipo = 'fattura_cliente' THEN imponibile ELSE 0 END), 2) AS "Fatturato",
          ROUND(SUM(CASE WHEN tipo = 'corrispettivo' THEN imponibile ELSE 0 END), 2) AS "Corrispettivi",
          ROUND(SUM(CASE WHEN tipo = 'nota_credito_cliente' THEN imponibile ELSE 0 END), 2) AS "Note credito",
          ROUND(SUM(imponibile), 2) AS "Totale vendite"
          FROM documenti WHERE tipo IN ('fattura_cliente','corrispettivo','nota_credito_cliente') GROUP BY 2` },
  elenco_documenti_iva: { titolo: "Elenco documenti IVA", cerca: ["Registro", "Numero", "Soggetto"], ordine: `"Data" DESC`,
    tipi: { Registro: "badge", Numero: "codice", Data: "data", Imponibile: "euro", IVA: "euro", Totale: "euro" },
    sql: `SELECT d.id, 'Vendite' AS "Registro", d.numero AS "Numero", d.data AS "Data",
            COALESCE(c.ragione_sociale, 'Corrispettivi') AS "Soggetto", d.imponibile AS "Imponibile", d.iva AS "IVA", d.totale AS "Totale"
          FROM documenti d LEFT JOIN clienti c ON c.id = d.cliente_id
          WHERE d.tipo IN ('fattura_cliente','nota_credito_cliente','corrispettivo','autofattura')
          UNION ALL
          SELECT 100000 + ft.id, 'Acquisti', ft.numero_fattura, ft.data_fattura, f.ragione_sociale, ft.imponibile, ft.totale_iva, ft.totale
          FROM fatture ft LEFT JOIN fornitori f ON f.id = ft.fornitore_id` },
  ordinato_per_cliente: { titolo: "Ordinato per cliente", cerca: ["Cliente"], ordine: `"Ordinato" DESC`,
    tipi: { Ordini: "num", Ordinato: "euro", "Da evadere": "euro" },
    sql: `SELECT c.id, c.ragione_sociale AS "Cliente", COUNT(*) AS "Ordini", ROUND(SUM(d.imponibile), 2) AS "Ordinato",
          ROUND(SUM(CASE WHEN d.stato IN ('Da evadere','Evaso parzialmente') THEN d.imponibile ELSE 0 END), 2) AS "Da evadere"
          FROM documenti d JOIN clienti c ON c.id = d.cliente_id WHERE d.tipo = 'ordine_cliente' GROUP BY c.id` },
  fatturato_per_cliente: { titolo: "Fatturato per cliente", cerca: ["Cliente"], ordine: `"Fatturato" DESC`,
    tipi: { Documenti: "num", Fatturato: "euro", IVA: "euro", Totale: "euro" },
    sql: `SELECT c.id, c.ragione_sociale AS "Cliente", COUNT(*) AS "Documenti", ROUND(SUM(d.imponibile), 2) AS "Fatturato",
          ROUND(SUM(d.iva), 2) AS "IVA", ROUND(SUM(d.totale), 2) AS "Totale"
          FROM documenti d JOIN clienti c ON c.id = d.cliente_id WHERE d.tipo IN ('fattura_cliente','nota_credito_cliente') GROUP BY c.id` },
  fatturato_per_prodotto: { titolo: "Fatturato per prodotto", cerca: ["Articolo", "Classe"], ordine: `"Fatturato" DESC`,
    tipi: { Quantità: "num", Fatturato: "euro", Margine: "euro", "Margine %": "perc", Classe: "badge" },
    sql: `SELECT a.id, a.descrizione AS "Articolo", a.classe AS "Classe", SUM(r.quantita) AS "Quantità", ROUND(SUM(r.imponibile), 2) AS "Fatturato",
          ROUND(SUM(r.imponibile - r.quantita * COALESCE(a.prezzo_acquisto, 0)), 2) AS "Margine",
          ROUND(100.0 * SUM(r.imponibile - r.quantita * COALESCE(a.prezzo_acquisto, 0)) / NULLIF(SUM(r.imponibile), 0), 1) AS "Margine %"
          FROM righe_documento r JOIN documenti d ON d.id = r.documento_id JOIN articoli a ON a.id = r.articolo_id
          WHERE d.tipo = 'fattura_cliente' GROUP BY a.id` },
  fatturato_per_fornitore: { titolo: "Fatturato per fornitore", cerca: ["Fornitore", "Categoria"], ordine: `"Acquistato" DESC`,
    descrizione: "Totale degli acquisti fatturati da ciascun fornitore.",
    tipi: { Fatture: "num", Acquistato: "euro", IVA: "euro", Totale: "euro", "Da pagare": "euro", Categoria: "badge" },
    sql: `SELECT f.id, f.ragione_sociale AS "Fornitore", f.categoria AS "Categoria", COUNT(*) AS "Fatture", ROUND(SUM(ft.imponibile), 2) AS "Acquistato",
          ROUND(SUM(ft.totale_iva), 2) AS "IVA", ROUND(SUM(ft.totale), 2) AS "Totale",
          ROUND(SUM(CASE WHEN ft.stato_pagamento <> 'pagata' THEN ft.totale ELSE 0 END), 2) AS "Da pagare"
          FROM fatture ft JOIN fornitori f ON f.id = ft.fornitore_id GROUP BY f.id` },
  situazione_agenti: { titolo: "Situazione agenti", cerca: ["Agente", "Zona"], ordine: `"Fatturato" DESC`,
    tipi: { Fatture: "num", Fatturato: "euro", "Provvigione %": "perc", Provvigioni: "euro" },
    sql: `SELECT ag.id, ag.nome || ' ' || ag.cognome AS "Agente", ag.zona AS "Zona",
          (SELECT COUNT(*) FROM documenti d WHERE d.agente_id = ag.id AND d.tipo = 'fattura_cliente') AS "Fatture",
          (SELECT ROUND(COALESCE(SUM(d.imponibile),0), 2) FROM documenti d WHERE d.agente_id = ag.id AND d.tipo = 'fattura_cliente') AS "Fatturato",
          ag.provvigione_perc AS "Provvigione %",
          (SELECT ROUND(COALESCE(SUM(d.imponibile),0) * ag.provvigione_perc / 100, 2) FROM documenti d WHERE d.agente_id = ag.id AND d.tipo = 'fattura_cliente') AS "Provvigioni"
          FROM agenti ag` },
  elaborazioni: { titolo: "Elaborazioni", cerca: ["Tipo", "Descrizione", "Esito"], ordine: `"Data" DESC, id DESC`,
    tipi: { Data: "data", Esito: "badge", "Durata (s)": "num" },
    sql: `SELECT id, data AS "Data", tipo AS "Tipo", descrizione AS "Descrizione", esito AS "Esito", durata_s AS "Durata (s)" FROM elaborazioni` },
  log_comunicazioni: { titolo: "Log comunicazioni", cerca: ["Canale", "Oggetto", "Esito", "Documento"], ordine: `"Data" DESC, id DESC`,
    tipi: { Data: "data", Canale: "badge", Esito: "badge", Documento: "codice" },
    sql: `SELECT l.id, l.data AS "Data", l.canale AS "Canale", COALESCE(c.ragione_sociale, l.destinatario) AS "Destinatario",
          l.oggetto AS "Oggetto", l.esito AS "Esito", l.documento_rif AS "Documento"
          FROM log_comunicazioni l LEFT JOIN documenti d ON d.numero = l.documento_rif LEFT JOIN clienti c ON c.id = d.cliente_id` },

  // ── Import/Export ──────────────────────────────────────────────────────────
  esporta_xml: { titolo: "Esporta XML", cerca: ["Numero", "Cliente"], ordine: `"Data" DESC`, azione: "xml",
    descrizione: "Scarica le fatture in formato XML FatturaPA (tracciato semplificato, da validare prima dell'invio allo SDI).",
    tipi: { Numero: "codice", Data: "data", Totale: "euro" },
    sql: `SELECT d.id, d.numero AS "Numero", d.data AS "Data", c.ragione_sociale AS "Cliente", c.codice_sdi AS "Codice SDI", d.totale AS "Totale"
          FROM documenti d LEFT JOIN clienti c ON c.id = d.cliente_id WHERE d.tipo IN ('fattura_cliente','nota_credito_cliente')` },
};

// Icone: nomi interpretati dal frontend.
export const MENU = [
  { id: "home", label: "Home", icona: "home", pagina: "home" },
  { id: "preferiti", label: "Preferiti", icona: "star", pagina: "preferiti" },
  { id: "assistenza", label: "Assistenza Clienti", icona: "headset", pagina: "assistente", evidenza: true },
  { id: "anagrafiche", label: "Anagrafiche", icona: "people", voci: [
    ["Clienti", "clienti"], ["Fornitori", "fornitori"], ["Tecnici", "tecnici"], ["Vettori", "vettori"],
    ["Agenti", "agenti"], ["Categorie", "categorie_anagrafiche"]] },
  { id: "prodotti", label: "Prodotti e servizi", icona: "book", voci: [
    ["Prodotti e servizi", "prodotti"], ["Apparecchi cliente", "apparecchi_cliente"], ["Categorie", "categorie_prodotti"],
    ["Marche", "marche"], ["Aliquote iva", "aliquote_iva"], ["Unità di misura", "unita_misura"]] },
  { id: "eventi", label: "Eventi", icona: "calendar", voci: [
    ["Planning", "planning"], ["Interventi", "interventi"], ["Commesse", "commesse"], ["Stati evento", "stati_evento"],
    ["Categorie evento", "categorie_evento"], ["Tipi evento", "tipi_evento"], ["Tipi manutenzione", "tipi_manutenzione"], ["Ferie", "ferie"]] },
  { id: "contratti", label: "Contratti", icona: "contract", voci: [
    ["Contratti", "contratti"], ["Pacchetti", "pacchetti"], ["Stati contratto", "stati_contratto"],
    ["Stati fatturazione contratto", "stati_fatturazione_contratto"]] },
  { id: "magazzino", label: "Magazzino", icona: "store", voci: [
    ["Movimenti magazzino", "movimenti_magazzino"], ["Inventario magazzino", "inventario"], ["Disponibilità articoli", "disponibilita"],
    ["Depositi", "depositi"], ["Causali Trasporto", "causali_trasporto"]] },
  { id: "vendite", label: "Vendite", icona: "basket", voci: [
    ["Offerte", "offerte"], ["Ordini da cliente", "ordini_cliente"], ["DDT a cliente", "ddt_cliente"], ["DDT da cliente", "ddt_da_cliente"],
    ["Fatture proforma", "proforma"], ["Fatture a cliente", "fatture_cliente"], ["Note credito a cliente", "note_credito_cliente"],
    ["Autofatture", "autofatture"], ["Corrispettivi", "corrispettivi"], ["Fatturazione differita", "fatturazione_differita"]] },
  { id: "acquisti", label: "Acquisti", icona: "receipt", voci: [
    ["Ordini a fornitore", "ordini_fornitore"], ["DDT da fornitore", "ddt_fornitore"], ["Fatture da fornitore", "fatture_fornitore"],
    ["Note credito da fornitore", "note_credito_fornitore"], ["DDT a fornitore", "ddt_a_fornitore"]] },
  { id: "primanota", label: "Prima Nota", icona: "ledger", voci: [
    ["Movimenti", "movimenti_contabili"], ["Saldi", "saldi"], ["Causali", "causali_contabili"], ["Piano dei conti", "piano_conti"]] },
  { id: "scadenze", label: "Scadenze", icona: "clock", voci: [
    ["Condizioni di pagamento", "condizioni_pagamento"], ["Distinta Riba", "distinta_riba"], ["Scadenzario clienti", "scadenzario_clienti"],
    ["Scadenzario fornitori", "scadenzario_fornitori"], ["Estratto conto clienti", "estratto_conto_clienti"],
    ["Estratto conto fornitori", "estratto_conto_fornitori"], ["Solleciti pagamento", "solleciti"]] },
  { id: "ticket", label: "Ticket Assistenza", icona: "support", voci: [
    ["Ticket", "ticket"], ["Email", "ticket_email"], ["Configurazioni", "ticket_configurazioni"], ["Stati", "stati_ticket"]] },
  { id: "statistiche", label: "Statistiche", icona: "trend", voci: [
    ["Analisi periodo", "analisi_periodo"], ["Elenco documenti IVA", "elenco_documenti_iva"], ["Ordinato per cliente", "ordinato_per_cliente"],
    ["Fatturato per cliente", "fatturato_per_cliente"], ["Fatturato per prodotto", "fatturato_per_prodotto"],
    ["Fatturato per fornitore", "fatturato_per_fornitore"], ["Situazione agenti", "situazione_agenti"],
    ["Elaborazioni", "elaborazioni"], ["Log Comunicazioni", "log_comunicazioni"]] },
  { id: "importexport", label: "Import/Export", icona: "swap", voci: [
    ["Importa XML/P7M", "#importa"], ["Esporta XML", "esporta_xml"]] },
];

const PER_PAGINA_MAX = 200;

/** Elenco paginato e filtrato di un'entità. Lancia Error con .stato per errori HTTP. */
export function elencoEntita(db, nome, { q = "", pagina = 1, perPagina = 50 } = {}) {
  const e = ENTITA[nome];
  if (!e) { const err = new Error("sezione inesistente"); err.stato = 404; throw err; }
  perPagina = Math.min(Math.max(1, Number(perPagina) || 50), PER_PAGINA_MAX);
  pagina = Math.max(1, Number(pagina) || 1);

  const testo = String(q || "").trim().toLowerCase();
  const parole = testo ? testo.split(/\s+/).slice(0, 6) : [];
  // ogni parola deve comparire in almeno una delle colonne cercabili
  const where = parole.map(() => "(" + e.cerca.map((c) => `LOWER(CAST(t."${c}" AS TEXT)) LIKE ?`).join(" OR ") + ")");
  const val = parole.flatMap((p) => e.cerca.map(() => `%${p}%`));
  const base = `FROM (${e.sql}) t ${where.length ? "WHERE " + where.join(" AND ") : ""}`;

  const totale = db.prepare(`SELECT COUNT(*) AS n ${base}`).get(...val).n;
  const stmt = db.prepare(`SELECT * ${base} ORDER BY ${e.ordine} LIMIT ? OFFSET ?`);
  const colonne = stmt.columns().map((c) => c.name);
  const righe = stmt.raw().all(...val, perPagina, (pagina - 1) * perPagina);
  return { nome, titolo: e.titolo, descrizione: e.descrizione || null, vista: e.vista || "tabella", azione: e.azione || null,
    tipi: e.tipi || {}, colonne, righe, totale, pagina, perPagina };
}

/** Menu con i titoli risolti, pronto per il frontend. */
export function menuPerFrontend() {
  return MENU.map((m) => ({
    ...m,
    voci: m.voci?.map(([label, rif]) => ({ label, entita: rif.startsWith("#") ? null : rif, pagina: rif.startsWith("#") ? rif.slice(1) : null })),
  }));
}

/** Indicatori per la Home. */
export function dashboard(db) {
  const v = (sql) => db.prepare(sql).get();
  return {
    kpi: {
      fatturato12m: v(`SELECT ROUND(COALESCE(SUM(imponibile),0),2) AS n FROM documenti WHERE tipo IN ('fattura_cliente','nota_credito_cliente') AND data >= date('now','-12 months')`).n,
      fatturatoMese: v(`SELECT ROUND(COALESCE(SUM(imponibile),0),2) AS n FROM documenti WHERE tipo IN ('fattura_cliente','nota_credito_cliente') AND strftime('%Y-%m', data) = strftime('%Y-%m','now')`).n,
      crediti_scaduti: v(`SELECT ROUND(COALESCE(SUM(importo),0),2) AS n FROM scadenze WHERE tipo='cliente' AND pagato=0 AND data_scadenza < date('now')`).n,
      debiti_aperti: v(`SELECT ROUND(COALESCE(SUM(importo),0),2) AS n FROM scadenze WHERE tipo='fornitore' AND pagato=0`).n,
      interventi_oggi: v(`SELECT COUNT(*) AS n FROM interventi WHERE data = date('now') AND stato_evento_id <> 5`).n,
      interventi_settimana: v(`SELECT COUNT(*) AS n FROM interventi WHERE data BETWEEN date('now') AND date('now','+7 days') AND stato_evento_id <> 5`).n,
      ticket_aperti: v(`SELECT COUNT(*) AS n FROM ticket t JOIN stati_ticket s ON s.id = t.stato_id WHERE s.chiuso = 0`).n,
      contratti_attivi: v(`SELECT COUNT(*) AS n FROM contratti WHERE stato_id IN (1,2)`).n,
      contratti_in_scadenza: v(`SELECT COUNT(*) AS n FROM contratti WHERE stato_id = 2`).n,
      sotto_scorta: v(`SELECT COUNT(*) AS n FROM articoli a WHERE a.scorta_minima IS NOT NULL AND ${giacenza} < a.scorta_minima`).n,
      clienti: v(`SELECT COUNT(*) AS n FROM clienti`).n,
      prodotti: v(`SELECT COUNT(*) AS n FROM articoli`).n,
    },
    fatturatoMensile: db.prepare(`SELECT strftime('%Y-%m', data) AS mese, ROUND(SUM(imponibile),2) AS totale FROM documenti
      WHERE tipo IN ('fattura_cliente','nota_credito_cliente','corrispettivo') AND data >= date('now','start of month','-11 months')
      GROUP BY 1 ORDER BY 1`).all(),
    prossimiInterventi: db.prepare(`SELECT i.data, i.ora, c.ragione_sociale AS cliente, t.nome || ' ' || t.cognome AS tecnico, i.descrizione, se.nome AS stato
      FROM interventi i LEFT JOIN clienti c ON c.id=i.cliente_id LEFT JOIN tecnici t ON t.id=i.tecnico_id LEFT JOIN stati_evento se ON se.id=i.stato_evento_id
      WHERE i.data >= date('now') AND i.stato_evento_id IN (1,2,3) ORDER BY i.data, i.ora LIMIT 6`).all(),
    ticketRecenti: db.prepare(`SELECT t.numero, t.oggetto, t.priorita, s.nome AS stato, c.ragione_sociale AS cliente FROM ticket t
      JOIN stati_ticket s ON s.id=t.stato_id LEFT JOIN clienti c ON c.id=t.cliente_id WHERE s.chiuso=0 ORDER BY t.aperto_il DESC LIMIT 6`).all(),
  };
}
