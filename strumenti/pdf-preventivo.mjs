// Genera il PDF di un preventivo con pdfkit (nessuna dipendenza di sistema).
//
//   import { generaPdfPreventivo } from "./pdf-preventivo.mjs";
//   const file = await generaPdfPreventivo(preventivo, "/tmp/prev.pdf");
//
// `preventivo` è l'oggetto restituito da getPreventivo() in preventivo.mjs.
import PDFDocument from "pdfkit";
import { createWriteStream } from "node:fs";

// Dati dell'azienda che emette il preventivo (sovrascrivibili da variabili d'ambiente)
const AZIENDA = {
  nome:    process.env.AZIENDA_NOME    || "La Mia Azienda SRL",
  piva:    process.env.AZIENDA_PIVA    || "IT00000000000",
  indir:   process.env.AZIENDA_INDIR   || "Via Example 1, 20100 Milano (MI)",
  contatti:process.env.AZIENDA_CONTATTI|| "tel. 00 000000 · info@miaazienda.it",
};

const eur = (n) => Number(n ?? 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const dataIt = (iso) => { const [a, m, g] = String(iso).split("-"); return g ? `${g}/${m}/${a}` : iso; };

export function generaPdfPreventivo(prev, percorso) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const stream = createWriteStream(percorso);
    doc.pipe(stream);

    const BLU = "#4f46e5", GRIGIO = "#64748b", SCURO = "#0f172a", RIGA = "#e2e8f0";
    const L = 50, R = 545;            // margini sinistro/destro
    const W = R - L;

    // ── Intestazione azienda ──────────────────────────────────────────────────
    doc.fillColor(SCURO).font("Helvetica-Bold").fontSize(16).text(AZIENDA.nome, L, 50);
    doc.font("Helvetica").fontSize(9).fillColor(GRIGIO)
       .text(`P.IVA ${AZIENDA.piva}`, L, 72)
       .text(AZIENDA.indir, L, 84)
       .text(AZIENDA.contatti, L, 96);

    // ── Titolo + numero ───────────────────────────────────────────────────────
    doc.fillColor(BLU).font("Helvetica-Bold").fontSize(22).text("PREVENTIVO", L, 50, { width: W, align: "right" });
    doc.fillColor(SCURO).font("Helvetica").fontSize(10)
       .text(`N. ${prev.numero}`, L, 80, { width: W, align: "right" })
       .text(`Data: ${dataIt(prev.data)}`, L, 94, { width: W, align: "right" })
       .text(`Validità: ${prev.validita_giorni} giorni`, L, 108, { width: W, align: "right" });

    // ── Riquadro cliente ──────────────────────────────────────────────────────
    let y = 140;
    doc.roundedRect(L, y, W, 70, 6).fillAndStroke("#f8fafc", RIGA);
    const c = prev.cliente;
    const nomeCliente = c?.ragione_sociale || prev.cliente_nome || "Cliente da definire";
    doc.fillColor(GRIGIO).font("Helvetica-Bold").fontSize(8).text("SPETT.LE", L + 14, y + 12);
    doc.fillColor(SCURO).font("Helvetica-Bold").fontSize(12).text(nomeCliente, L + 14, y + 24);
    doc.font("Helvetica").fontSize(9).fillColor(GRIGIO);
    const righeCli = [];
    if (c?.indirizzo) righeCli.push([c.indirizzo, c.cap, c.citta, c.provincia && `(${c.provincia})`].filter(Boolean).join(" "));
    if (c?.partita_iva) righeCli.push(`P.IVA ${c.partita_iva}`);
    if (c?.codice_fiscale && !c?.partita_iva) righeCli.push(`C.F. ${c.codice_fiscale}`);
    doc.text(righeCli.join("   ·   ") || "—", L + 14, y + 44, { width: W - 28 });

    // ── Tabella righe ─────────────────────────────────────────────────────────
    y += 92;
    const col = { desc: L, qta: 320, prezzo: 380, iva: 460, tot: R };
    doc.fillColor(BLU).font("Helvetica-Bold").fontSize(9);
    doc.text("DESCRIZIONE", col.desc, y);
    doc.text("Q.TÀ", col.qta, y, { width: 50, align: "right" });
    doc.text("PREZZO", col.prezzo - 10, y, { width: 70, align: "right" });
    doc.text("IVA", col.iva, y, { width: 30, align: "right" });
    doc.text("IMPONIBILE", col.tot - 90, y, { width: 90, align: "right" });
    y += 16;
    doc.moveTo(L, y).lineTo(R, y).strokeColor(BLU).lineWidth(1).stroke();
    y += 8;

    doc.font("Helvetica").fontSize(9).fillColor(SCURO);
    for (const r of prev.righe) {
      const hDesc = doc.heightOfString(r.descrizione, { width: 260 });
      doc.fillColor(SCURO).text(r.descrizione, col.desc, y, { width: 260 });
      doc.text(String(r.quantita), col.qta, y, { width: 50, align: "right" });
      doc.text(eur(r.prezzo_unitario), col.prezzo - 10, y, { width: 70, align: "right" });
      doc.text(`${r.aliquota_iva}%`, col.iva, y, { width: 30, align: "right" });
      doc.text(eur(r.imponibile), col.tot - 90, y, { width: 90, align: "right" });
      y += Math.max(hDesc, 12) + 8;
      doc.moveTo(L, y - 4).lineTo(R, y - 4).strokeColor(RIGA).lineWidth(0.5).stroke();
    }

    // ── Totali ────────────────────────────────────────────────────────────────
    y += 10;
    const tx = col.tot - 200, tw = 200;
    const rigaTot = (etic, val, bold = false) => {
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 12 : 10).fillColor(bold ? SCURO : GRIGIO);
      doc.text(etic, tx, y, { width: 110, align: "right" });
      doc.fillColor(SCURO).text(val, tx + 110, y, { width: 90, align: "right" });
      y += bold ? 20 : 16;
    };
    rigaTot("Imponibile", eur(prev.imponibile));
    rigaTot("IVA", eur(prev.totale_iva));
    doc.moveTo(tx, y).lineTo(col.tot, y).strokeColor(RIGA).lineWidth(0.5).stroke(); y += 6;
    rigaTot("TOTALE", eur(prev.totale), true);

    // ── Note + piè di pagina ──────────────────────────────────────────────────
    if (prev.note) {
      y += 10;
      doc.font("Helvetica-Oblique").fontSize(9).fillColor(GRIGIO).text(`Note: ${prev.note}`, L, y, { width: W });
    }
    doc.font("Helvetica").fontSize(8).fillColor(GRIGIO)
       .text("Preventivo generato automaticamente. Prezzi IVA esclusa salvo diversa indicazione; totale comprensivo di IVA.",
             L, 790, { width: W, align: "center" });

    doc.end();
    stream.on("finish", () => resolve(percorso));
    stream.on("error", reject);
  });
}
