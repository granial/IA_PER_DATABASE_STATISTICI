// Logica dei preventivi: costruzione, calcolo totali, salvataggio e lettura.
// Usato dal bot Telegram e (in futuro) da altri canali.
//
// I prezzi vengono SEMPRE presi dal database (prezzo_vendita degli articoli):
// così il preventivo è "controllato" e non inventato dal modello.

const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** Genera il prossimo numero preventivo per l'anno corrente: PREV-2026-007 */
export function numeroPreventivo(db) {
  const anno = new Date().getFullYear();
  const pref = `PREV-${anno}-`;
  const ultimo = db.prepare(
    `SELECT numero FROM preventivi WHERE numero LIKE ? ORDER BY numero DESC LIMIT 1`
  ).get(`${pref}%`);
  const prog = ultimo ? Number(ultimo.numero.slice(pref.length)) + 1 : 1;
  return `${pref}${String(prog).padStart(3, "0")}`;
}

/**
 * Crea e salva un preventivo.
 * @param db istanza better-sqlite3 (in scrittura)
 * @param cliente  { id?, nome }  — id dall'anagrafica se trovato, nome sempre
 * @param righe    [{ articoloId?, descrizione, quantita, prezzoUnitario, aliquotaIva }]
 * @param opzioni  { canale, note, validitaGiorni }
 * @returns il preventivo completo (vedi getPreventivo)
 */
export function creaPreventivo(db, cliente, righe, opzioni = {}) {
  if (!righe?.length) throw new Error("Nessuna riga nel preventivo.");

  const numero = numeroPreventivo(db);
  const data = new Date().toISOString().slice(0, 10);
  const validita = opzioni.validitaGiorni ?? 30;

  // Calcolo righe + totali
  const righeCalc = righe.map((r) => {
    const qta = Number(r.quantita) || 1;
    const prezzo = Number(r.prezzoUnitario) || 0;
    const iva = r.aliquotaIva ?? 22;
    const imponibile = r2(qta * prezzo);
    const importoIva = r2(imponibile * iva / 100);
    return { ...r, quantita: qta, prezzoUnitario: prezzo, aliquotaIva: iva, imponibile, importoIva };
  });
  const imponibile = r2(righeCalc.reduce((s, r) => s + r.imponibile, 0));
  const totaleIva = r2(righeCalc.reduce((s, r) => s + r.importoIva, 0));
  const totale = r2(imponibile + totaleIva);

  const tx = db.transaction(() => {
    const { lastInsertRowid: id } = db.prepare(
      `INSERT INTO preventivi (numero, cliente_id, cliente_nome, data, validita_giorni,
         imponibile, totale_iva, totale, stato, canale, note)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      numero, cliente.id ?? null, cliente.nome ?? null, data, validita,
      imponibile, totaleIva, totale, "bozza", opzioni.canale ?? null, opzioni.note ?? null
    );

    const insR = db.prepare(
      `INSERT INTO righe_preventivo (preventivo_id, articolo_id, descrizione, quantita,
         prezzo_unitario, aliquota_iva, imponibile, importo_iva)
       VALUES (?,?,?,?,?,?,?,?)`
    );
    for (const r of righeCalc) {
      insR.run(id, r.articoloId ?? null, r.descrizione, r.quantita, r.prezzoUnitario, r.aliquotaIva, r.imponibile, r.importoIva);
    }
    return id;
  });

  const id = tx();
  return getPreventivo(db, id);
}

/** Legge un preventivo completo con righe e dati cliente. */
export function getPreventivo(db, id) {
  const p = db.prepare(`SELECT * FROM preventivi WHERE id = ?`).get(id);
  if (!p) return null;
  p.righe = db.prepare(`SELECT * FROM righe_preventivo WHERE preventivo_id = ? ORDER BY id`).all(id);
  p.cliente = p.cliente_id ? db.prepare(`SELECT * FROM clienti WHERE id = ?`).get(p.cliente_id) : null;
  return p;
}

/** Cambia lo stato di un preventivo (bozza|inviato|accettato|rifiutato). */
export function aggiornaStato(db, id, stato) {
  db.prepare(`UPDATE preventivi SET stato = ? WHERE id = ?`).run(stato, id);
}
