// Import di una fattura elettronica di ACQUISTO (XML FatturaPA o .p7m firmato) nel gestionale.
//
// Due tempi:
//   1. anteprimaImport(db, file)   → cosa succederebbe, senza scrivere nulla
//   2. confermaImport(db, anteprima, opzioni) → scrive tutto in un'unica transazione:
//      fornitore (se nuovo), articoli nuovi con ricarico 20–30%, aggiornamento prezzi degli
//      articoli già presenti, carico in magazzino, fattura + righe, scadenze, prima nota.
import { XMLParser } from "fast-xml-parser";
import { prezzoVendita } from "./ricarico.mjs";
import { ean13DaId, checkDigitEan13 } from "./barcode.mjs";
import { cercaArticoli } from "./cerca.mjs";
import { chiediLlm, backendDisponibile } from "../database/llm.mjs";

const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const r4 = (n) => Math.round((Number(n) + Number.EPSILON) * 10000) / 10000;
const lista = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const txt = (v) => (v == null ? "" : String(typeof v === "object" ? (v["#text"] ?? "") : v)).trim();
const num = (v) => { const s = txt(v); if (!s) return null; const n = Number(s.replace(",", ".")); return Number.isFinite(n) ? n : null; };
const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
const oggi = () => new Date().toISOString().slice(0, 10);
const errore = (msg, stato = 400) => Object.assign(new Error(msg), { stato });

// ── Lettura del file ─────────────────────────────────────────────────────────

/** Estrae l'XML da un Buffer: file .xml oppure busta firmata .p7m (anche in base64). */
export function estraiXml(buf) {
  let bytes = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  let latin = bytes.toString("latin1");
  if (!latin.includes("FatturaElettronica") && /^[A-Za-z0-9+/=\s]+$/.test(latin.slice(0, 300))) {
    bytes = Buffer.from(latin.replace(/\s+/g, ""), "base64");
    latin = bytes.toString("latin1");
  }
  let ini = latin.indexOf("<?xml");
  if (ini < 0) ini = latin.search(/<[\w]*:?FatturaElettronica[\s>]/);
  const fine = [...latin.matchAll(/<\/[\w]*:?FatturaElettronica>/g)].pop();
  if (ini < 0 || !fine) return null;
  return bytes.subarray(ini, fine.index + fine[0].length).toString("utf8").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");
}

const UM = { pz: "pz", pezzi: "pz", pezzo: "pz", nr: "pz", "n.": "pz", n: "pz", num: "pz", un: "pz", unita: "pz", "unità": "pz",
  cf: "conf", conf: "conf", confezione: "conf", ct: "conf", scatola: "conf", kg: "kg", g: "kg", mt: "m", m: "m", ml: "m",
  lt: "lt", l: "lt", litri: "lt", ore: "ora", ora: "ora", h: "ora", hh: "ora", risma: "risma", rs: "risma", set: "set", kit: "kit" };
const mappaUm = (u) => UM[norm(u)] || (u ? norm(u).slice(0, 10) : "pz");

/** Legge i dati utili dalla fattura (primo corpo). */
export function analizzaFattura(xml) {
  const parser = new XMLParser({ removeNSPrefix: true, ignoreAttributes: true, parseTagValue: false, trimValues: true });
  let o;
  try { o = parser.parse(xml); } catch (e) { throw errore("XML non leggibile: " + e.message); }
  const fe = o.FatturaElettronica;
  if (!fe?.FatturaElettronicaBody) throw errore("Il file non è una fattura elettronica FatturaPA.");

  const ced = fe.FatturaElettronicaHeader?.CedentePrestatore || {};
  const da = ced.DatiAnagrafici || {}, ana = da.Anagrafica || {}, sede = ced.Sede || {};
  const fornitore = {
    partitaIva: txt(da.IdFiscaleIVA?.IdCodice), paese: txt(da.IdFiscaleIVA?.IdPaese) || "IT", codiceFiscale: txt(da.CodiceFiscale),
    ragioneSociale: txt(ana.Denominazione) || [txt(ana.Nome), txt(ana.Cognome)].filter(Boolean).join(" ") || "Fornitore senza nome",
    indirizzo: [txt(sede.Indirizzo), txt(sede.NumeroCivico)].filter(Boolean).join(" "), cap: txt(sede.CAP), citta: txt(sede.Comune),
    provincia: txt(sede.Provincia), telefono: txt(ced.Contatti?.Telefono), email: txt(ced.Contatti?.Email),
  };

  const corpi = lista(fe.FatturaElettronicaBody);
  const body = corpi[0];
  const dg = body.DatiGenerali?.DatiGeneraliDocumento || {};
  const documento = { tipo: txt(dg.TipoDocumento), numero: txt(dg.Numero), data: txt(dg.Data), totale: num(dg.ImportoTotaleDocumento), divisa: txt(dg.Divisa) || "EUR" };

  const linee = lista(body.DatiBeniServizi?.DettaglioLinee).map((l, i) => ({
    numero: num(l.NumeroLinea) ?? i + 1,
    codici: lista(l.CodiceArticolo).map((c) => ({ tipo: txt(c.CodiceTipo), valore: txt(c.CodiceValore) })).filter((c) => c.valore),
    descrizione: txt(l.Descrizione).replace(/\s+/g, " ").slice(0, 200),
    quantita: num(l.Quantita), um: txt(l.UnitaMisura), prezzoUnitario: num(l.PrezzoUnitario) ?? 0, prezzoTotale: num(l.PrezzoTotale) ?? 0,
    aliquota: num(l.AliquotaIVA) ?? 0, natura: txt(l.Natura), tipoCessione: txt(l.TipoCessionePrestazione),
  }));
  const riepilogo = lista(body.DatiBeniServizi?.DatiRiepilogo).map((r) => ({ aliquota: num(r.AliquotaIVA) ?? 0, imponibile: num(r.ImponibileImporto) ?? 0, imposta: num(r.Imposta) ?? 0 }));
  const pagamenti = lista(body.DatiPagamento).flatMap((p) => lista(p.DettaglioPagamento)).map((d) => ({
    data: txt(d.DataScadenzaPagamento), importo: num(d.ImportoPagamento), modalita: txt(d.ModalitaPagamento) }));

  return { fornitore, documento, linee, riepilogo, pagamenti, corpi: corpi.length };
}

// ── Classificazione dei nuovi articoli ───────────────────────────────────────

async function classifica(db, descrizioni) {
  const coppie = db.prepare("SELECT DISTINCT classe, sottoclasse FROM articoli WHERE classe IS NOT NULL AND sottoclasse IS NOT NULL ORDER BY classe, sottoclasse").all();
  const valide = new Set(coppie.map((c) => `${c.classe}|${c.sottoclasse}`));
  const risultato = descrizioni.map(() => null);
  let metodo = "ricerca";

  if (descrizioni.length && await backendDisponibile()) {
    try {
      const elenco = coppie.map((c) => `${c.classe} > ${c.sottoclasse}`).join("\n");
      const { dati } = await chiediLlm({
        sistema: `Classifichi prodotti di un gestionale italiano. Per ogni prodotto scegli la coppia classe > sottoclasse più adatta,
SOLO tra quelle dell'elenco (copiale identiche). Se nessuna è adatta usa classe "Da classificare" e sottoclasse "Da classificare".
Elenco:\n${elenco}`,
        utente: descrizioni.map((d, i) => `${i}. ${d}`).join("\n"),
        formatoJson: { righe: 'array di {"i": numero del prodotto, "classe": "...", "sottoclasse": "..."}' },
      });
      for (const r of Array.isArray(dati?.righe) ? dati.righe : []) {
        const i = Number(r?.i);
        if (Number.isInteger(i) && i >= 0 && i < descrizioni.length && valide.has(`${r.classe}|${r.sottoclasse}`)) risultato[i] = { classe: r.classe, sottoclasse: r.sottoclasse };
      }
      if (risultato.some(Boolean)) metodo = "ia";
    } catch { /* si ripiega sulla ricerca per somiglianza */ }
  }
  // Per le righe non classificate dall'IA: la categoria del prodotto più simile già in catalogo.
  descrizioni.forEach((d, i) => {
    if (risultato[i]) return;
    const simile = cercaArticoli(db, d, { limite: 3 }).find((a) => a.classe && a.sottoclasse);
    risultato[i] = simile ? { classe: simile.classe, sottoclasse: simile.sottoclasse } : { classe: "Da classificare", sottoclasse: "Da classificare" };
  });
  return { classi: risultato, metodo };
}

// ── Anteprima ────────────────────────────────────────────────────────────────

const NON_MERCE = /\b(trasport\w*|spedizion\w*|spese|contribut\w*|imballo|imballaggio|bollo|sconto|abbuono|cauzione|raee|incasso)\b/i;

export async function anteprimaImport(db, file) {
  const xml = estraiXml(file);
  if (!xml) throw errore("Non trovo una fattura elettronica nel file (servono .xml o .xml.p7m).");
  const f = analizzaFattura(xml);
  const avvisi = [];
  if (f.corpi > 1) avvisi.push(`Il file contiene ${f.corpi} fatture: viene importata solo la prima.`);
  if (/^TD0[4]$/.test(f.documento.tipo)) throw errore("Questa è una nota di credito (TD04): l'import delle note di credito non è ancora gestito.");

  const piva = f.fornitore.partitaIva;
  const nostra = (process.env.AZIENDA_PIVA || "IT00000000000").toUpperCase().replace(/^IT/, "");
  if (piva && piva.toUpperCase().replace(/^IT/, "") === nostra) {
    throw errore("Questa fattura è stata emessa dalla tua azienda (è una vendita): qui si importano solo le fatture ricevute dai fornitori.");
  }
  const fornEsistente = piva ? db.prepare("SELECT id, ragione_sociale FROM fornitori WHERE REPLACE(UPPER(partita_iva),'IT','') = ?").get(piva.toUpperCase().replace(/^IT/, "")) : null;
  const duplicato = fornEsistente ? !!db.prepare("SELECT 1 FROM fatture WHERE fornitore_id = ? AND numero_fattura = ?").get(fornEsistente.id, f.documento.numero) : false;
  if (duplicato) avvisi.push(`La fattura ${f.documento.numero} di ${fornEsistente.ragione_sociale} risulta già importata.`);

  const perCodiceForn = db.prepare("SELECT id, codice, descrizione, prezzo_acquisto, prezzo_vendita, unita_misura, classe, sottoclasse FROM articoli WHERE fornitore_id = ? AND codice_fornitore = ?");
  const perEan = db.prepare("SELECT id, codice, descrizione, prezzo_acquisto, prezzo_vendita, unita_misura, classe, sottoclasse FROM articoli WHERE codice_barre = ?");
  const perDescr = db.prepare("SELECT id, codice, descrizione, prezzo_acquisto, prezzo_vendita, unita_misura, classe, sottoclasse FROM articoli WHERE LOWER(TRIM(descrizione)) = ?");

  const righe = f.linee.map((l, indice) => {
    const ean = l.codici.find((c) => /ean|gtin/i.test(c.tipo) && /^(\d{8}|\d{13})$/.test(c.valore))?.valore || null;
    const codiceFornitore = l.codici.find((c) => !/ean|gtin/i.test(c.tipo))?.valore || null;
    const base = { indice, numero: l.numero, descrizione: l.descrizione, quantita: l.quantita ?? 1, um: mappaUm(l.um), aliquota: l.aliquota,
      natura: l.natura || null, prezzoTotale: l.prezzoTotale, ean, codiceFornitore };

    if (!l.prezzoTotale && !l.prezzoUnitario) return { ...base, azione: "descrittiva", motivo: "Riga solo descrittiva" };
    if (l.tipoCessione || l.quantita == null || l.prezzoTotale < 0 || NON_MERCE.test(l.descrizione)) {
      return { ...base, azione: "non_magazzino", motivo: l.tipoCessione ? `Voce di tipo ${l.tipoCessione}` : "Spesa o servizio, non va in magazzino",
        prezzoAcquisto: r4(l.prezzoTotale / (l.quantita || 1)) };
    }
    const prezzoAcquisto = r4(l.quantita ? l.prezzoTotale / l.quantita : l.prezzoUnitario); // include eventuali sconti di riga
    const esistente = (fornEsistente && codiceFornitore && perCodiceForn.get(fornEsistente.id, codiceFornitore))
      || (ean && perEan.get(ean)) || perDescr.get(norm(l.descrizione)) || null;
    const { ricarico, vendita } = prezzoVendita(prezzoAcquisto);
    if (esistente) {
      return { ...base, azione: "esistente", prezzoAcquisto, ricarico, prezzoVendita: vendita, classe: esistente.classe, sottoclasse: esistente.sottoclasse,
        articolo: { id: esistente.id, codice: esistente.codice, descrizione: esistente.descrizione, prezzoAcquisto: esistente.prezzo_acquisto, prezzoVendita: esistente.prezzo_vendita } };
    }
    return { ...base, azione: "nuovo", prezzoAcquisto, ricarico, prezzoVendita: vendita };
  });

  // stessa merce ripetuta in più righe → un solo articolo nuovo
  const visti = new Map();
  for (const r of righe.filter((x) => x.azione === "nuovo")) {
    const k = r.codiceFornitore || r.ean || norm(r.descrizione);
    if (visti.has(k)) r.stessoArticoloDi = visti.get(k); else visti.set(k, r.indice);
  }
  const daClassificare = righe.filter((r) => r.azione === "nuovo" && r.stessoArticoloDi == null);
  const { classi, metodo } = await classifica(db, daClassificare.map((r) => r.descrizione));
  daClassificare.forEach((r, i) => Object.assign(r, classi[i]));
  for (const r of righe) if (r.stessoArticoloDi != null) Object.assign(r, { classe: righe[r.stessoArticoloDi].classe, sottoclasse: righe[r.stessoArticoloDi].sottoclasse });

  const imponibile = r2(f.riepilogo.length ? f.riepilogo.reduce((s, x) => s + x.imponibile, 0) : f.linee.reduce((s, x) => s + x.prezzoTotale, 0));
  const iva = r2(f.riepilogo.length ? f.riepilogo.reduce((s, x) => s + x.imposta, 0) : f.linee.reduce((s, x) => s + x.prezzoTotale * x.aliquota / 100, 0));
  const totale = r2(f.documento.totale ?? imponibile + iva);
  if (Math.abs(totale - (imponibile + iva)) > 0.05) avvisi.push(`Il totale documento (${totale}) non coincide con imponibile + IVA (${r2(imponibile + iva)}): controlla eventuali ritenute o arrotondamenti.`);
  const scadenze = f.pagamenti.filter((p) => p.data || p.importo).map((p) => ({ data: p.data || f.documento.data, importo: r2(p.importo ?? totale), modalita: p.modalita || null }));
  if (!scadenze.length) {
    const d = new Date(f.documento.data || oggi()); d.setDate(d.getDate() + 30);
    scadenze.push({ data: d.toISOString().slice(0, 10), importo: totale, modalita: null });
  }

  return {
    fornitore: { ...f.fornitore, id: fornEsistente?.id ?? null, nuovo: !fornEsistente, nomeInArchivio: fornEsistente?.ragione_sociale ?? null },
    documento: f.documento, righe, totali: { imponibile, iva, totale }, scadenze, duplicato, classificazione: metodo, avvisi,
    riepilogo: {
      nuovi: righe.filter((r) => r.azione === "nuovo" && r.stessoArticoloDi == null).length,
      esistenti: righe.filter((r) => r.azione === "esistente").length,
      nonMagazzino: righe.filter((r) => r.azione === "non_magazzino").length,
    },
    depositi: db.prepare("SELECT id, codice, nome FROM depositi ORDER BY codice").all(),
  };
}

// ── Conferma ─────────────────────────────────────────────────────────────────

/**
 * @param opzioni.depositoId       deposito in cui caricare (default il primo)
 * @param opzioni.aggiornaListino  per gli articoli esistenti ricalcola anche il prezzo di vendita (default sì)
 * @param opzioni.modifiche        { [indice]: { includi, prezzoVendita, classe, sottoclasse } } dall'anteprima
 */
export function confermaImport(db, a, { depositoId, aggiornaListino = true, modifiche = {} } = {}) {
  const t0 = Date.now();
  const mod = (r) => modifiche?.[r.indice] || {};
  const esito = { nuovi: [], aggiornati: 0, movimenti: 0, pezzi: 0, valoreCarico: 0 };

  const tx = db.transaction(() => {
    // fornitore
    let fornitoreId = a.fornitore.id;
    if (fornitoreId == null && a.fornitore.partitaIva) {
      fornitoreId = db.prepare("SELECT id FROM fornitori WHERE REPLACE(UPPER(partita_iva),'IT','') = ?").get(a.fornitore.partitaIva.toUpperCase().replace(/^IT/, ""))?.id ?? null;
    }
    if (fornitoreId != null && db.prepare("SELECT 1 FROM fatture WHERE fornitore_id = ? AND numero_fattura = ?").get(fornitoreId, a.documento.numero)) {
      throw errore(`La fattura ${a.documento.numero} è già stata importata.`, 409);
    }
    if (fornitoreId == null) {
      const classi = a.righe.filter((r) => r.classe && r.classe !== "Da classificare").map((r) => r.classe);
      const categoria = classi.sort((x, y) => classi.filter((c) => c === y).length - classi.filter((c) => c === x).length)[0]?.toLowerCase() || "merci";
      fornitoreId = db.prepare(`INSERT INTO fornitori (ragione_sociale, partita_iva, codice_fiscale, indirizzo, cap, citta, provincia, telefono, email, categoria, parole_chiave)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(a.fornitore.ragioneSociale, a.fornitore.partitaIva || null, a.fornitore.codiceFiscale || null,
        a.fornitore.indirizzo || null, a.fornitore.cap || null, a.fornitore.citta || null, a.fornitore.provincia || null,
        a.fornitore.telefono || null, a.fornitore.email || null, categoria, norm(a.fornitore.ragioneSociale)).lastInsertRowid;
      esito.fornitoreNuovo = true;
    }
    esito.fornitoreId = Number(fornitoreId);

    const deposito = depositoId ? db.prepare("SELECT id FROM depositi WHERE id = ?").get(depositoId) : db.prepare("SELECT id FROM depositi ORDER BY codice LIMIT 1").get();
    const causaleCarico = db.prepare("SELECT id FROM causali_trasporto WHERE codice = 'CAR'").get()?.id ?? null;
    let prossimo = (db.prepare("SELECT MAX(CAST(SUBSTR(codice, 5) AS INTEGER)) AS n FROM articoli WHERE codice LIKE 'ART-%'").get().n || 0) + 1;

    const insArt = db.prepare(`INSERT INTO articoli (codice, descrizione, descrizione_estesa, unita_misura, categoria, classe, sottoclasse, aliquota_iva,
      prezzo_acquisto, prezzo_vendita, parole_chiave, scorta_minima, fornitore_id, codice_fornitore) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const setBarcode = db.prepare("UPDATE articoli SET codice_barre = ? WHERE id = ?");
    const eanLibero = db.prepare("SELECT 1 FROM articoli WHERE codice_barre = ?");
    const updArt = db.prepare(`UPDATE articoli SET prezzo_acquisto = ?, prezzo_vendita = COALESCE(?, prezzo_vendita),
      fornitore_id = COALESCE(fornitore_id, ?), codice_fornitore = COALESCE(codice_fornitore, ?) WHERE id = ?`);
    const insMov = db.prepare("INSERT INTO movimenti_magazzino (data, articolo_id, deposito_id, causale_id, quantita, riferimento) VALUES (?,?,?,?,?,?)");
    const riferimento = `FT ${a.documento.numero} ${a.fornitore.nomeInArchivio || a.fornitore.ragioneSociale}`.slice(0, 120);
    const articoloPerRiga = {};

    for (const r of a.righe) {
      const m = mod(r);
      if (m.includi === false || r.azione === "descrittiva" || r.azione === "non_magazzino") continue;
      let articoloId;
      if (r.azione === "esistente") {
        articoloId = r.articolo.id;
        const vendita = aggiornaListino ? Number(m.prezzoVendita ?? r.prezzoVendita) : null;
        updArt.run(r.prezzoAcquisto, vendita, fornitoreId, r.codiceFornitore, articoloId);
        esito.aggiornati++;
      } else if (r.stessoArticoloDi != null && articoloPerRiga[r.stessoArticoloDi]) {
        articoloId = articoloPerRiga[r.stessoArticoloDi];
      } else {
        const classe = m.classe || r.classe || "Da classificare", sottoclasse = m.sottoclasse || r.sottoclasse || "Da classificare";
        const vendita = Number(m.prezzoVendita ?? r.prezzoVendita);
        const codice = `ART-${String(prossimo++).padStart(4, "0")}`;
        articoloId = Number(insArt.run(codice, r.descrizione, `${r.descrizione}. Categoria ${classe} / ${sottoclasse}. Importato da fattura ${a.documento.numero}.`,
          r.um, classe, classe, sottoclasse, r.aliquota, r.prezzoAcquisto, vendita,
          [norm(r.descrizione), classe.toLowerCase(), sottoclasse.toLowerCase()].join(", "), Math.max(1, Math.round((r.quantita || 1) * 0.2)),
          fornitoreId, r.codiceFornitore).lastInsertRowid);
        const ean = r.ean && checkDigitEan13(r.ean.padStart(13, "0").slice(0, 12)) === Number(r.ean.padStart(13, "0")[12]) && !eanLibero.get(r.ean) ? r.ean : ean13DaId(articoloId);
        setBarcode.run(ean, articoloId);
        esito.nuovi.push({ id: articoloId, codice, descrizione: r.descrizione, classe, sottoclasse, prezzoAcquisto: r.prezzoAcquisto, prezzoVendita: vendita, codiceBarre: ean });
      }
      articoloPerRiga[r.indice] = articoloId;
      if (r.um !== "ora" && deposito) {
        insMov.run(a.documento.data || oggi(), articoloId, deposito.id, causaleCarico, r.quantita, riferimento);
        esito.movimenti++; esito.pezzi += r.quantita; esito.valoreCarico += r.prezzoTotale;
      }
    }

    // fattura passiva
    const scad = a.scadenze[0]?.data || null;
    const fatturaId = Number(db.prepare(`INSERT INTO fatture (numero_fattura, fornitore_id, data_fattura, data_ricezione, data_scadenza, imponibile, totale_iva, totale, stato_pagamento, note)
      VALUES (?,?,?,?,?,?,?,?,'da pagare',?)`).run(a.documento.numero, fornitoreId, a.documento.data, oggi(), scad,
      a.totali.imponibile, a.totali.iva, a.totali.totale, "Importata da fattura elettronica").lastInsertRowid);
    const insRF = db.prepare(`INSERT INTO righe_fattura (fattura_id, articolo_id, descrizione, quantita, prezzo_unitario, aliquota_iva, imponibile, importo_iva, natura_iva)
      VALUES (?,?,?,?,?,?,?,?,?)`);
    for (const r of a.righe) {
      if (r.azione === "descrittiva") continue;
      insRF.run(fatturaId, articoloPerRiga[r.indice] ?? null, r.descrizione, r.quantita, r.prezzoAcquisto ?? r.prezzoTotale, r.aliquota,
        r2(r.prezzoTotale), r2(r.prezzoTotale * r.aliquota / 100), r.natura);
    }
    esito.fatturaId = fatturaId;

    // scadenze fornitore
    const insSca = db.prepare("INSERT INTO scadenze (tipo, fornitore_id, documento_rif, data_scadenza, importo, pagato, modalita) VALUES ('fornitore',?,?,?,?,0,?)");
    for (const s of a.scadenze) insSca.run(fornitoreId, a.documento.numero, s.data, s.importo, s.modalita === "MP12" ? "Ri.Ba." : s.modalita === "MP05" ? "Bonifico" : s.modalita);

    // prima nota: costo + IVA a credito in dare, debito verso fornitore in avere
    const conto = (c) => db.prepare("SELECT id FROM piano_conti WHERE codice = ?").get(c)?.id;
    const causale = db.prepare("SELECT id FROM causali_contabili WHERE codice = 'FA'").get()?.id;
    if (conto("05.01") && conto("01.20") && conto("02.01")) {
      const insMC = db.prepare("INSERT INTO movimenti_contabili (data, causale_id, conto_id, descrizione, dare, avere, documento_rif) VALUES (?,?,?,?,?,?,?)");
      const servizi = r2(a.righe.filter((r) => r.azione === "non_magazzino").reduce((s, r) => s + r.prezzoTotale, 0));
      const descr = `Fattura fornitore ${a.documento.numero}`;
      if (a.totali.imponibile - servizi) insMC.run(a.documento.data, causale, conto("05.01"), descr, r2(a.totali.imponibile - servizi), 0, a.documento.numero);
      if (servizi) insMC.run(a.documento.data, causale, conto("05.02"), descr, servizi, 0, a.documento.numero);
      insMC.run(a.documento.data, causale, conto("01.20"), `IVA ${descr}`, a.totali.iva, 0, a.documento.numero);
      insMC.run(a.documento.data, causale, conto("02.01"), descr, 0, r2(a.totali.imponibile + a.totali.iva), a.documento.numero);
    }

    db.prepare("INSERT INTO elaborazioni (data, tipo, descrizione, esito, durata_s) VALUES (?,?,?,?,?)").run(oggi(), "Import fattura",
      `${a.documento.numero} — ${esito.nuovi.length} articoli nuovi, ${esito.aggiornati} aggiornati, ${esito.movimenti} carichi`, "Completata", r2((Date.now() - t0) / 1000));
  });
  tx();
  esito.valoreCarico = r2(esito.valoreCarico);
  return esito;
}
