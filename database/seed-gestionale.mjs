// Popola le tabelle estese del gestionale con dati di esempio coerenti.
// Generatore casuale con seme fisso: a ogni rigenerazione i dati sono identici.
// Le date di eventi, documenti e scadenze sono relative a oggi.

import { UM_SERVIZI } from "./catalogo.mjs";

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function popolaGestionale(db) {
  const rnd = mulberry32(20261128);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const oggi = new Date(); oggi.setHours(12, 0, 0, 0);
  const giorno = (offset) => { const d = new Date(oggi); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
  const ins = (tabella, colonne) => db.prepare(`INSERT INTO ${tabella} (${colonne.join(",")}) VALUES (${colonne.map(() => "?").join(",")})`);

  const clienti   = db.prepare("SELECT id, tipo FROM clienti").all();
  const aziende   = clienti.filter((c) => c.tipo !== "privato");
  const fornitori = db.prepare("SELECT id FROM fornitori").all().map((f) => f.id);
  const vendibili = db.prepare("SELECT id, descrizione, prezzo_vendita, aliquota_iva, unita_misura, classe FROM articoli WHERE prezzo_vendita IS NOT NULL").all();
  const fisici    = vendibili.filter((a) => !UM_SERVIZI.has(a.unita_misura));

  // ── Anagrafiche ────────────────────────────────────────────────────────────
  const insCat = ins("categorie_anagrafiche", ["nome", "tipo", "descrizione"]);
  for (const [n, t, d] of [
    ["Azienda", "cliente", "Clienti con partita IVA"], ["Privato", "cliente", "Consumatori finali"],
    ["Pubblica amministrazione", "cliente", "Enti pubblici, fatturazione con split payment"],
    ["Rivenditore", "cliente", "Clienti che rivendono i nostri prodotti"], ["Grande cliente", "cliente", "Clienti con contratto quadro"],
    ["Materiali", "fornitore", "Fornitori di merci"], ["Servizi", "fornitore", "Fornitori di servizi"], ["Utenze", "fornitore", "Energia, telefonia, ecc."],
  ]) insCat.run(n, t, d);

  const NOMI = ["Luca", "Andrea", "Matteo", "Davide", "Simone", "Federico", "Giulia", "Sara", "Alessio", "Roberto"];
  const COGNOMI = ["Rossi", "Ferrari", "Bianchi", "Romano", "Colombo", "Ricci", "Marino", "Greco", "Bruno", "Gallo"];
  const insTec = ins("tecnici", ["nome", "cognome", "specializzazione", "telefono", "email", "costo_orario"]);
  const SPEC = ["Informatica", "Reti e sistemi", "Stampanti e copiatori", "Impianti elettrici", "Climatizzazione"];
  for (let i = 0; i < 8; i++) {
    const n = NOMI[i], c = COGNOMI[(i * 3) % 10];
    insTec.run(n, c, SPEC[i % SPEC.length], `33${i} 12${i}45${i}6`, `${n}.${c}@miaazienda.it`.toLowerCase(), 35 + i * 3);
  }
  const tecnici = db.prepare("SELECT id FROM tecnici").all().map((t) => t.id);

  const insVet = ins("vettori", ["ragione_sociale", "partita_iva", "citta", "telefono", "email", "tipo_servizio"]);
  [["Rapido Express SRL", "Milano", "Espresso 24h"], ["Logistica Nord SRL", "Verona", "Collettame"],
   ["Corriere Sud SPA", "Napoli", "Espresso 48h"], ["Trasporti Veloci SNC", "Bologna", "Bancali e voluminosi"],
   ["Mezzi propri", "Milano", "Consegna con furgone aziendale"]]
    .forEach(([r, c, t], i) => insVet.run(r, i === 4 ? null : String(70000000001 + i), c, `02 55${i}000`, i === 4 ? null : `spedizioni@${r.split(" ")[0].toLowerCase()}.it`, t));
  const vettori = db.prepare("SELECT id FROM vettori").all().map((v) => v.id);

  const insAg = ins("agenti", ["nome", "cognome", "zona", "provvigione_perc", "telefono", "email"]);
  [["Paolo", "Conti", "Lombardia"], ["Marta", "Villa", "Piemonte e Liguria"], ["Fabio", "Esposito", "Campania"],
   ["Elisa", "Fontana", "Veneto"], ["Giorgio", "Moretti", "Lazio"]]
    .forEach(([n, c, z], i) => insAg.run(n, c, z, [5, 6, 7, 5.5, 8][i], `34${i} 98765${i}`, `${n}.${c}@agenti.it`.toLowerCase()));
  const agenti = db.prepare("SELECT id FROM agenti").all().map((a) => a.id);

  // ── Prodotti e servizi ─────────────────────────────────────────────────────
  const insMarca = ins("marche", ["nome", "paese", "sito"]);
  const MARCHE = [["Tecnova", "Italia"], ["Lumina", "Germania"], ["Datacore", "USA"], ["Printex", "Giappone"],
    ["Netlink", "Taiwan"], ["Ergoform", "Italia"], ["Voltra", "Francia"], ["Cleanex", "Italia"],
    ["Fixall", "Germania"], ["Softwise", "Irlanda"], ["Visiotech", "Corea del Sud"], ["Archiva", "Italia"],
    ["Telecore", "Svezia"], ["Elettra", "Italia"], ["Securo", "Italia"], ["Climatek", "Giappone"], ["Aroma", "Italia"]];
  for (const [n, p] of MARCHE) insMarca.run(n, p, `www.${n.toLowerCase()}.com`);
  const marcaPerClasse = {
    Informatica: [1, 2, 3, 11], Cancelleria: [4, 12], "Arredo ufficio": [6], Pulizia: [8],
    Ferramenta: [9], Elettronica: [5, 7], Software: [10], Servizi: [], Utenze: [],
    Telefonia: [13, 5], Elettrico: [14, 7], Sicurezza: [15, 11], Climatizzazione: [16], "Bar e ristoro": [17],
  };
  const updArt = db.prepare("UPDATE articoli SET marca_id = ?, scorta_minima = ? WHERE id = ?");
  for (const a of db.prepare("SELECT id, classe, unita_misura FROM articoli").all()) {
    const marche = marcaPerClasse[a.classe] || [];
    const fisico = !UM_SERVIZI.has(a.unita_misura);
    updArt.run(marche.length ? pick(marche) : null, fisico ? int(2, 10) : null, a.id);
  }

  const insAli = ins("aliquote_iva", ["codice", "aliquota", "descrizione", "natura"]);
  [["22", 22, "Aliquota ordinaria", null], ["10", 10, "Aliquota ridotta", null], ["5", 5, "Aliquota ridotta", null],
   ["4", 4, "Aliquota minima", null], ["N1", 0, "Escluse ex art. 15", "N1"], ["N2.2", 0, "Non soggette - altri casi", "N2.2"],
   ["N3.1", 0, "Non imponibili - esportazioni", "N3.1"], ["N4", 0, "Esenti", "N4"],
   ["N6.3", 0, "Reverse charge - subappalto edilizia", "N6.3"], ["N6.7", 0, "Reverse charge - prestazioni comparto edile", "N6.7"]]
    .forEach((r) => insAli.run(...r));

  const insUm = ins("unita_misura", ["codice", "descrizione"]);
  [["pz", "Pezzo"], ["conf", "Confezione"], ["risma", "Risma"], ["ora", "Ora"], ["mese", "Mese"], ["anno", "Anno"],
   ["viaggio", "Viaggio"], ["kg", "Chilogrammo"], ["m", "Metro"], ["lt", "Litro"], ["set", "Set"], ["kit", "Kit"], ["tanica", "Tanica"],
   ["matassa", "Matassa"], ["intervento", "Intervento"]]
    .forEach((r) => insUm.run(...r));

  const insApp = ins("apparecchi_cliente", ["cliente_id", "marca_id", "modello", "matricola", "data_installazione", "scadenza_garanzia", "ubicazione"]);
  const MODELLI = ["Multifunzione MF-", "Server rack SR-", "Notebook NB-", "Firewall FW-", "Climatizzatore CL-", "UPS UP-", "Switch SW-"];
  const UBIC = ["Ufficio amministrazione", "Sala server", "Reception", "Magazzino", "Ufficio tecnico", "Sala riunioni"];
  for (let i = 0; i < 60; i++) {
    const inst = -int(60, 1400);
    insApp.run(pick(aziende).id, int(1, 12), pick(MODELLI) + int(100, 990), "SN" + String(int(1e7, 9e7)), giorno(inst), giorno(inst + 730), pick(UBIC));
  }
  const appPerCliente = {};
  for (const a of db.prepare("SELECT id, cliente_id FROM apparecchi_cliente").all()) (appPerCliente[a.cliente_id] ??= []).push(a.id);

  // ── Eventi ─────────────────────────────────────────────────────────────────
  const insSE = ins("stati_evento", ["nome", "colore", "chiuso"]);
  [["Da pianificare", "#94a3b8", 0], ["Pianificato", "#3b82f6", 0], ["In corso", "#f59e0b", 0], ["Completato", "#10b981", 1], ["Annullato", "#ef4444", 1]]
    .forEach((r) => insSE.run(...r));
  const insCE = ins("categorie_evento", ["nome"]);
  ["Assistenza tecnica", "Installazione", "Manutenzione programmata", "Consulenza", "Formazione"].forEach((n) => insCE.run(n));
  const insTE = ins("tipi_evento", ["nome", "durata_min"]);
  [["Intervento on-site", 120], ["Intervento da remoto", 60], ["Sopralluogo", 60], ["Consegna e installazione", 90]].forEach((r) => insTE.run(...r));
  const insTM = ins("tipi_manutenzione", ["nome", "periodicita_mesi"]);
  [["Ordinaria", 12], ["Preventiva", 6], ["Straordinaria", null], ["Correttiva", null]].forEach((r) => insTM.run(...r));

  const insCom = ins("commesse", ["codice", "cliente_id", "descrizione", "data_inizio", "data_fine_prevista", "budget", "stato"]);
  const DESC_COM = ["Rinnovo parco PC", "Cablaggio nuova sede", "Migrazione server in cloud", "Installazione rete WiFi",
    "Sistema di videosorveglianza", "Aggiornamento impianto elettrico", "Fornitura postazioni ufficio",
    "Assistenza progetto ERP", "Impianto climatizzazione", "Digitalizzazione archivio"];
  DESC_COM.forEach((d, i) => {
    const ini = -int(10, 200);
    insCom.run(`COM-${oggi.getFullYear()}-${String(i + 1).padStart(3, "0")}`, pick(aziende).id, d, giorno(ini), giorno(ini + int(30, 180)),
      int(20, 150) * 100, ini + 120 < 0 ? "Chiusa" : pick(["Aperta", "In corso", "In corso"]));
  });

  const insInt = ins("interventi", ["numero", "data", "ora", "durata_min", "cliente_id", "tecnico_id", "apparecchio_id", "commessa_id",
    "tipo_evento_id", "categoria_evento_id", "stato_evento_id", "tipo_manutenzione_id", "descrizione", "esito"]);
  const PROBLEMI = ["Stampante non stampa in rete", "PC lento all'avvio", "Configurazione nuova postazione", "Manutenzione periodica server",
    "Sostituzione toner e pulizia", "Rete WiFi instabile", "Backup non completato", "Installazione software gestionale",
    "Climatizzatore non raffresca", "Verifica impianto UPS", "Formazione utenti su Microsoft 365", "Aggiornamento firmware firewall"];
  for (let i = 0; i < 90; i++) {
    const off = int(-60, 30);
    const c = pick(clienti);
    const stato = off < -1 ? (rnd() < 0.9 ? 4 : 5) : off <= 0 ? pick([2, 3, 4]) : pick([1, 2, 2, 2]);
    const cat = int(1, 5);
    insInt.run(`INT-${String(i + 1).padStart(4, "0")}`, giorno(off), `${String(int(8, 17)).padStart(2, "0")}:${pick(["00", "30"])}`,
      pick([30, 60, 60, 90, 120, 180]), c.id, pick(tecnici), appPerCliente[c.id] ? pick(appPerCliente[c.id]) : null,
      rnd() < 0.25 ? int(1, 10) : null, int(1, 4), cat, stato, cat === 3 ? int(1, 4) : null,
      pick(PROBLEMI), stato === 4 ? pick(["Risolto", "Risolto, consigliata sostituzione", "Risolto da remoto", "Pezzo ordinato"]) : null);
  }

  const insFer = ins("ferie", ["tecnico_id", "tipo", "data_inizio", "data_fine", "approvato"]);
  for (let i = 0; i < 12; i++) {
    const ini = int(-40, 60), durata = pick([0, 1, 4, 7, 13]);
    insFer.run(pick(tecnici), pick(["Ferie", "Ferie", "Permesso", "Malattia"]), giorno(ini), giorno(ini + durata), rnd() < 0.8 ? 1 : 0);
  }

  // ── Contratti ──────────────────────────────────────────────────────────────
  const insSC = ins("stati_contratto", ["nome", "colore"]);
  [["Attivo", "#10b981"], ["In scadenza", "#f59e0b"], ["Scaduto", "#94a3b8"], ["Disdetto", "#ef4444"], ["Bozza", "#64748b"]].forEach((r) => insSC.run(...r));
  const insSF = ins("stati_fatturazione_contratto", ["nome"]);
  ["Da fatturare", "Fatturato", "Fatturato parzialmente", "Sospeso"].forEach((n) => insSF.run(n));
  const insPac = ins("pacchetti", ["nome", "ore_incluse", "interventi_inclusi", "durata_mesi", "prezzo"]);
  [["Assistenza Base", 10, 5, 12, 890], ["Assistenza Pro", 25, 15, 12, 1990], ["Assistenza Premium", 50, null, 12, 3490],
   ["Manutenzione programmata", 8, 4, 12, 690], ["Pacchetto ore 20", 20, null, 6, 1500]].forEach((r) => insPac.run(...r));
  const pacchetti = db.prepare("SELECT id, prezzo, durata_mesi FROM pacchetti").all();
  const insCon = ins("contratti", ["numero", "cliente_id", "pacchetto_id", "data_inizio", "data_fine", "importo", "stato_id", "stato_fatturazione_id", "rinnovo_automatico"]);
  for (let i = 0; i < 25; i++) {
    const p = pick(pacchetti), ini = -int(0, 500), fine = ini + p.durata_mesi * 30;
    const stato = fine < 0 ? pick([3, 4]) : fine < 45 ? 2 : (rnd() < 0.08 ? 5 : 1);
    insCon.run(`CTR-${String(i + 1).padStart(4, "0")}`, pick(aziende).id, p.id, giorno(ini), giorno(fine), p.prezzo,
      stato, stato === 5 ? 1 : pick([1, 2, 2, 3]), rnd() < 0.6 ? 1 : 0);
  }

  // ── Magazzino ──────────────────────────────────────────────────────────────
  const insDep = ins("depositi", ["codice", "nome", "citta", "responsabile"]);
  [["MAG-01", "Magazzino centrale", "Milano", "Luca Rossi"], ["MAG-02", "Filiale Roma", "Roma", "Sara Greco"],
   ["MAG-03", "Furgoni tecnici", "Milano", "Andrea Ferrari"]].forEach((r) => insDep.run(...r));
  const insCau = ins("causali_trasporto", ["codice", "descrizione", "segno"]);
  [["VEN", "Vendita", -1], ["RES", "Reso da cliente", 1], ["CAR", "Carico da fornitore", 1], ["CV", "Conto visione", -1],
   ["RIP", "Riparazione", 0], ["TRA", "Trasferimento tra depositi", 0], ["RFO", "Reso a fornitore", -1],
   ["INV", "Rettifica inventario", 1], ["OMA", "Omaggio", -1]].forEach((r) => insCau.run(...r));
  const cau = Object.fromEntries(db.prepare("SELECT codice, id FROM causali_trasporto").all().map((c) => [c.codice, c.id]));

  const insMov = ins("movimenti_magazzino", ["data", "articolo_id", "deposito_id", "causale_id", "quantita", "riferimento"]);
  db.transaction(() => {
    for (const a of fisici) {
      insMov.run(giorno(-int(200, 360)), a.id, 1, cau.CAR, int(15, 80), "Carico iniziale");
      if (rnd() < 0.5) insMov.run(giorno(-int(100, 190)), a.id, 2, cau.CAR, int(5, 30), "Carico filiale");
      if (rnd() < 0.3) insMov.run(giorno(-int(30, 90)), a.id, 3, cau.CAR, int(2, 8), "Dotazione furgone");
      // vendite: per alcuni articoli forte rotazione → finiscono sotto scorta
      const nVend = int(1, 6);
      for (let k = 0; k < nVend; k++) insMov.run(giorno(-int(1, 180)), a.id, pick([1, 1, 2]), cau.VEN, -int(1, rnd() < 0.2 ? 25 : 8), `DDT vendita`);
      if (rnd() < 0.1) insMov.run(giorno(-int(1, 60)), a.id, 1, cau.RES, int(1, 2), "Reso cliente");
    }
  })();

  // ── Condizioni di pagamento ────────────────────────────────────────────────
  const insCP = ins("condizioni_pagamento", ["codice", "descrizione", "rate", "giorni", "fine_mese", "modalita"]);
  [["RD", "Rimessa diretta", 1, 0, 0, "Contanti/POS"], ["BB30", "Bonifico 30 gg data fattura", 1, 30, 0, "Bonifico"],
   ["BB60", "Bonifico 60 gg data fattura", 1, 60, 0, "Bonifico"], ["BB30FM", "Bonifico 30 gg fine mese", 1, 30, 1, "Bonifico"],
   ["RB30", "Ri.Ba. 30 gg fine mese", 1, 30, 1, "Ri.Ba."], ["RB3060", "Ri.Ba. 30/60 gg fine mese", 2, 30, 1, "Ri.Ba."],
   ["RB306090", "Ri.Ba. 30/60/90 gg fine mese", 3, 30, 1, "Ri.Ba."]].forEach((r) => insCP.run(...r));
  const condizioni = db.prepare("SELECT * FROM condizioni_pagamento").all();

  // ── Documenti di vendita/acquisto ──────────────────────────────────────────
  const insDoc = ins("documenti", ["tipo", "numero", "data", "cliente_id", "fornitore_id", "imponibile", "iva", "totale", "stato",
    "causale_trasporto_id", "vettore_id", "condizione_pagamento_id", "da_fatturare", "agente_id", "riferimento", "note"]);
  const insRiga = ins("righe_documento", ["documento_id", "articolo_id", "descrizione", "quantita", "prezzo_unitario", "aliquota_iva", "imponibile"]);
  const progr = {};
  const PREF = { offerta: "OFF", ordine_cliente: "OC", ddt_cliente: "DDT", ddt_da_cliente: "DDTR", proforma: "PF",
    fattura_cliente: "FT", nota_credito_cliente: "NC", autofattura: "AF", corrispettivo: "COR", ddt_a_fornitore: "DDTF" };

  function documento(tipo, offset, opz = {}) {
    const data = giorno(offset), anno = data.slice(0, 4);
    const k = `${tipo}-${anno}`; progr[k] = (progr[k] || 0) + 1;
    const numero = `${PREF[tipo]}-${anno}-${String(progr[k]).padStart(4, "0")}`;
    const nRighe = opz.righe ?? int(1, 4);
    const righe = [];
    for (let r = 0; r < nRighe; r++) {
      const a = pick(opz.soloFisici ? fisici : vendibili);
      const q = a.unita_misura === "ora" ? int(1, 8) : int(1, a.prezzo_vendita > 300 ? 3 : 12);
      const prezzo = opz.prezzoAcquisto ? r2(a.prezzo_vendita * 0.7) : a.prezzo_vendita;
      righe.push({ a, q, prezzo, imp: r2(q * prezzo) });
    }
    const segno = tipo === "nota_credito_cliente" ? -1 : 1;
    const imponibile = r2(righe.reduce((s, r) => s + r.imp, 0)) * segno;
    const iva = r2(righe.reduce((s, r) => s + r.imp * (r.a.aliquota_iva / 100), 0)) * segno;
    const { lastInsertRowid: id } = insDoc.run(tipo, numero, data, opz.cliente ?? null, opz.fornitore ?? null,
      r2(imponibile), r2(iva), r2(imponibile + iva), opz.stato ?? null, opz.causale ?? null, opz.vettore ?? null,
      opz.condizione ?? null, opz.daFatturare ? 1 : 0, opz.agente ?? null, opz.riferimento ?? null, opz.note ?? null);
    for (const r of righe) insRiga.run(id, r.a.id, r.a.descrizione, r.q, r.prezzo, r.a.aliquota_iva, r.imp);
    return { id, numero, data, imponibile: r2(imponibile), iva: r2(iva), totale: r2(imponibile + iva) };
  }

  const fattureCliente = [];
  db.transaction(() => {
    const perCliente = () => { const c = pick(clienti); return { cliente: c.id, agente: c.tipo === "privato" ? null : pick(agenti) }; };
    for (let i = 0; i < 20; i++) documento("offerta", -int(0, 120), { ...perCliente(), stato: pick(["Aperta", "Aperta", "Accettata", "Rifiutata", "Scaduta"]) });
    for (let i = 0; i < 18; i++) documento("ordine_cliente", -int(0, 90), { ...perCliente(), stato: pick(["Da evadere", "Evaso parzialmente", "Evaso", "Evaso"]) });
    for (let i = 0; i < 22; i++) {
      const differita = i < 9;
      documento("ddt_cliente", -int(0, differita ? 25 : 120), { ...perCliente(), soloFisici: true, causale: cau.VEN, vettore: pick(vettori),
        stato: differita ? "Da fatturare" : "Fatturato", daFatturare: differita });
    }
    for (let i = 0; i < 6; i++) documento("ddt_da_cliente", -int(0, 90), { cliente: pick(clienti).id, soloFisici: true, righe: 1, causale: pick([cau.RES, cau.RIP]), stato: "Ricevuto" });
    for (let i = 0; i < 6; i++) documento("proforma", -int(0, 60), { ...perCliente(), stato: pick(["Emessa", "Convertita in fattura"]) });
    for (let i = 0; i < 70; i++) {
      const cp = pick(condizioni);
      const d = documento("fattura_cliente", -int(0, 365), { ...perCliente(), condizione: cp.id, stato: "Emessa" });
      d.cliente = db.prepare("SELECT cliente_id FROM documenti WHERE id = ?").get(d.id).cliente_id;
      d.condizione = cp;
      fattureCliente.push(d);
    }
    for (let i = 0; i < 5; i++) documento("nota_credito_cliente", -int(0, 200), { ...perCliente(), righe: 1, stato: "Emessa", note: "Storno parziale per reso merce" });
    for (let i = 0; i < 4; i++) documento("autofattura", -int(0, 300), { fornitore: pick(fornitori), righe: 1, prezzoAcquisto: true, stato: "Inviata SDI", note: "Integrazione reverse charge (TD17)" });
    for (let i = 0; i < 30; i++) documento("corrispettivo", -(i * 12 + int(0, 5)), { righe: int(2, 5), stato: "Trasmesso", note: "Chiusura giornaliera registratore telematico" });
    for (let i = 0; i < 4; i++) documento("ddt_a_fornitore", -int(0, 120), { fornitore: pick(fornitori), soloFisici: true, righe: 1, causale: cau.RFO, prezzoAcquisto: true, stato: "Spedito" });
  })();

  // ── Scadenzario ────────────────────────────────────────────────────────────
  const insSca = ins("scadenze", ["tipo", "cliente_id", "fornitore_id", "documento_rif", "data_scadenza", "importo", "pagato", "data_pagamento", "modalita", "presentata_riba"]);
  const fineMese = (iso) => { const d = new Date(iso); return new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).toISOString().slice(0, 10); };
  const piuGiorni = (iso, g) => { const d = new Date(iso); d.setDate(d.getDate() + g); return d.toISOString().slice(0, 10); };
  const oggiIso = giorno(0);
  const incassi = [];
  db.transaction(() => {
    for (const f of fattureCliente) {
      const cp = f.condizione;
      const rata = r2(f.totale / cp.rate);
      for (let r = 1; r <= cp.rate; r++) {
        let data = piuGiorni(f.data, cp.giorni * r);
        if (cp.fine_mese) data = fineMese(data);
        const scaduta = data < oggiIso;
        const pagata = scaduta ? rnd() < 0.82 : rnd() < 0.08;
        const dataPag = pagata ? (scaduta ? piuGiorni(data, int(-3, 20)) : oggiIso) : null;
        const isRiba = cp.modalita === "Ri.Ba.";
        insSca.run("cliente", f.cliente, null, f.numero, data, r === cp.rate ? r2(f.totale - rata * (cp.rate - 1)) : rata,
          pagata ? 1 : 0, dataPag && dataPag > oggiIso ? oggiIso : dataPag, cp.modalita, isRiba && (pagata || rnd() < 0.4) ? 1 : 0);
        if (pagata) incassi.push({ data: dataPag > oggiIso ? oggiIso : dataPag, importo: rata, rif: f.numero });
      }
    }
    for (const f of db.prepare("SELECT numero_fattura, fornitore_id, data_scadenza, totale, stato_pagamento, data_pagamento FROM fatture").all()) {
      insSca.run("fornitore", null, f.fornitore_id, f.numero_fattura, f.data_scadenza, f.totale, f.stato_pagamento === "pagata" ? 1 : 0,
        f.data_pagamento, "Bonifico", 0);
    }
  })();

  // ── Prima nota (partita doppia) ────────────────────────────────────────────
  const insPC = ins("piano_conti", ["codice", "descrizione", "tipo", "mastro"]);
  [["01.01", "Cassa", "attivo", "Disponibilità liquide"], ["01.02", "Banca c/c", "attivo", "Disponibilità liquide"],
   ["01.10", "Crediti verso clienti", "attivo", "Crediti"], ["01.20", "IVA a credito", "attivo", "Crediti tributari"],
   ["01.30", "Magazzino merci", "attivo", "Rimanenze"], ["02.01", "Debiti verso fornitori", "passivo", "Debiti"],
   ["02.10", "IVA a debito", "passivo", "Debiti tributari"], ["02.20", "Debiti verso dipendenti", "passivo", "Debiti"],
   ["03.01", "Capitale sociale", "passivo", "Patrimonio netto"], ["04.01", "Ricavi vendite merci", "ricavo", "Valore della produzione"],
   ["04.02", "Ricavi prestazioni di servizi", "ricavo", "Valore della produzione"], ["05.01", "Acquisti merci", "costo", "Costi della produzione"],
   ["05.02", "Costi per servizi", "costo", "Costi della produzione"], ["05.03", "Utenze", "costo", "Costi della produzione"],
   ["05.04", "Affitti passivi", "costo", "Costi della produzione"], ["05.05", "Salari e stipendi", "costo", "Costi del personale"]]
    .forEach((r) => insPC.run(...r));
  const conto = Object.fromEntries(db.prepare("SELECT codice, id FROM piano_conti").all().map((c) => [c.codice, c.id]));
  const insCC = ins("causali_contabili", ["codice", "descrizione"]);
  [["FV", "Fattura di vendita"], ["FA", "Fattura di acquisto"], ["NC", "Nota di credito"], ["INC", "Incasso da cliente"],
   ["PAG", "Pagamento a fornitore"], ["GC", "Giroconto"], ["STI", "Stipendi"]].forEach((r) => insCC.run(...r));
  const causale = Object.fromEntries(db.prepare("SELECT codice, id FROM causali_contabili").all().map((c) => [c.codice, c.id]));

  const insMC = ins("movimenti_contabili", ["data", "causale_id", "conto_id", "descrizione", "dare", "avere", "documento_rif"]);
  db.transaction(() => {
    insMC.run(giorno(-365), causale.GC, conto["01.02"], "Versamento capitale", 50000, 0, null);
    insMC.run(giorno(-365), causale.GC, conto["03.01"], "Versamento capitale", 0, 50000, null);
    for (const f of fattureCliente) {
      insMC.run(f.data, causale.FV, conto["01.10"], `Fattura ${f.numero}`, f.totale, 0, f.numero);
      insMC.run(f.data, causale.FV, conto["04.01"], `Fattura ${f.numero}`, 0, f.imponibile, f.numero);
      insMC.run(f.data, causale.FV, conto["02.10"], `IVA fattura ${f.numero}`, 0, f.iva, f.numero);
    }
    for (const i of incassi) {
      insMC.run(i.data, causale.INC, conto["01.02"], `Incasso ${i.rif}`, i.importo, 0, i.rif);
      insMC.run(i.data, causale.INC, conto["01.10"], `Incasso ${i.rif}`, 0, i.importo, i.rif);
    }
    const contoCosto = { energia: "05.03", "servizi IT": "05.02", pulizie: "05.02", trasporti: "05.02", software: "05.02" };
    for (const f of db.prepare("SELECT f.numero_fattura, f.data_fattura, f.imponibile, f.totale_iva, f.totale, f.stato_pagamento, f.data_pagamento, fo.categoria FROM fatture f JOIN fornitori fo ON fo.id = f.fornitore_id").all()) {
      const cc = contoCosto[f.categoria] || "05.01";
      insMC.run(f.data_fattura, causale.FA, conto[cc], `Fattura fornitore ${f.numero_fattura}`, f.imponibile, 0, f.numero_fattura);
      insMC.run(f.data_fattura, causale.FA, conto["01.20"], `IVA fattura fornitore ${f.numero_fattura}`, f.totale_iva, 0, f.numero_fattura);
      insMC.run(f.data_fattura, causale.FA, conto["02.01"], `Fattura fornitore ${f.numero_fattura}`, 0, f.totale, f.numero_fattura);
      if (f.stato_pagamento === "pagata" && f.data_pagamento) {
        insMC.run(f.data_pagamento, causale.PAG, conto["02.01"], `Pagamento ${f.numero_fattura}`, f.totale, 0, f.numero_fattura);
        insMC.run(f.data_pagamento, causale.PAG, conto["01.02"], `Pagamento ${f.numero_fattura}`, 0, f.totale, f.numero_fattura);
      }
    }
    for (let m = 11; m >= 0; m--) {
      const d = new Date(oggi.getFullYear(), oggi.getMonth() - m, 27, 12).toISOString().slice(0, 10);
      insMC.run(d, causale.STI, conto["05.05"], "Stipendi del mese", 14200, 0, null);
      insMC.run(d, causale.STI, conto["01.02"], "Stipendi del mese", 0, 14200, null);
      insMC.run(d, causale.GC, conto["05.04"], "Affitto sede", 2400, 0, null);
      insMC.run(d, causale.GC, conto["01.02"], "Affitto sede", 0, 2400, null);
    }
  })();

  // ── Ticket assistenza ──────────────────────────────────────────────────────
  const insST = ins("stati_ticket", ["nome", "colore", "chiuso"]);
  [["Aperto", "#3b82f6", 0], ["In lavorazione", "#f59e0b", 0], ["In attesa del cliente", "#a855f7", 0], ["Risolto", "#10b981", 1], ["Chiuso", "#64748b", 1]]
    .forEach((r) => insST.run(...r));
  const insTk = ins("ticket", ["numero", "cliente_id", "oggetto", "descrizione", "priorita", "stato_id", "tecnico_id", "canale", "aperto_il", "chiuso_il"]);
  const insEm = ins("ticket_email", ["ticket_id", "mittente", "oggetto", "data", "testo", "direzione"]);
  const OGGETTI = ["Non riesco a stampare", "Email non arrivano", "Richiesta nuovo utente", "Errore all'avvio del gestionale",
    "VPN non si connette", "Monitor sfarfalla", "Password dimenticata", "Backup fallito stanotte", "Richiesta preventivo upgrade",
    "Rumore anomalo dal server", "Telefono VoIP muto", "Scanner non salva i PDF"];
  db.transaction(() => {
    for (let i = 0; i < 40; i++) {
      const off = -int(0, 90), stato = off < -20 ? pick([4, 5, 5]) : pick([1, 2, 2, 3, 4]);
      const ogg = pick(OGGETTI), c = pick(clienti);
      const { lastInsertRowid: tid } = insTk.run(`TK-${String(i + 1).padStart(5, "0")}`, c.id, ogg, `Il cliente segnala: ${ogg.toLowerCase()}.`,
        pick(["Bassa", "Media", "Media", "Alta", "Urgente"]), stato, pick(tecnici), pick(["Email", "Telefono", "Portale", "Email"]),
        giorno(off), stato >= 4 ? giorno(off + int(0, 6)) : null);
      insEm.run(tid, "cliente", ogg, giorno(off), `Buongiorno, ${ogg.toLowerCase()}. Potete aiutarci?`, "in arrivo");
      if (stato !== 1) insEm.run(tid, "assistenza@miaazienda.it", `Re: ${ogg}`, giorno(off + 1), "Abbiamo preso in carico la richiesta, un tecnico vi contatterà a breve.", "in uscita");
      if (stato >= 4) insEm.run(tid, "assistenza@miaazienda.it", `Re: ${ogg} [RISOLTO]`, giorno(off + 2), "Il problema è stato risolto. Chiudiamo il ticket.", "in uscita");
    }
  })();
  const insCfg = ins("ticket_configurazioni", ["chiave", "valore", "descrizione"]);
  [["email_ricezione", "assistenza@miaazienda.it", "Casella da cui vengono creati i ticket"],
   ["sla_urgente_ore", "4", "Tempo massimo di presa in carico per priorità Urgente"],
   ["sla_alta_ore", "8", "Tempo massimo di presa in carico per priorità Alta"],
   ["sla_media_ore", "24", "Tempo massimo di presa in carico per priorità Media"],
   ["chiusura_automatica_giorni", "7", "Chiusura automatica dei ticket risolti dopo N giorni"],
   ["notifica_cliente", "si", "Invia email al cliente a ogni cambio di stato"]].forEach((r) => insCfg.run(...r));

  // ── Log statistiche ────────────────────────────────────────────────────────
  const insEl = ins("elaborazioni", ["data", "tipo", "descrizione", "esito", "durata_s"]);
  const ELAB = [["Liquidazione IVA", "Liquidazione IVA mensile"], ["Fatturazione differita", "Generazione fatture da DDT"],
    ["Ricalcolo giacenze", "Ricalcolo giacenze di magazzino"], ["Invio SDI", "Invio fatture al Sistema di Interscambio"],
    ["Backup", "Backup notturno del database"], ["Solleciti", "Invio solleciti di pagamento"]];
  for (let i = 0; i < 18; i++) { const [t, d] = pick(ELAB); insEl.run(giorno(-int(0, 120)), t, d, rnd() < 0.9 ? "Completata" : "Errore", r2(rnd() * 40 + 0.5)); }
  const insLog = ins("log_comunicazioni", ["data", "canale", "destinatario", "oggetto", "esito", "documento_rif"]);
  for (const f of fattureCliente.slice(0, 45)) {
    insLog.run(f.data, pick(["SDI", "SDI", "Email", "PEC"]), `cliente #${f.cliente}`, `Invio fattura ${f.numero}`,
      pick(["Consegnata", "Consegnata", "Consegnata", "Scartata", "In attesa"]), f.numero);
  }
}
