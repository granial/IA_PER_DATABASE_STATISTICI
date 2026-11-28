// Genera un PDF di etichette da scaffale/prodotto con codice a barre EAN-13,
// pronte da stampare per il negozio. Griglia 3×8 su A4 (24 etichette per pagina).
import PDFDocument from "pdfkit";
import bwipjs from "bwip-js";
import { createWriteStream } from "node:fs";

const eur = (n) => Number(n ?? 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";

async function barcodePng(ean) {
  try {
    return await bwipjs.toBuffer({ bcid: "ean13", text: String(ean), scale: 2, height: 9, includetext: true, textxalign: "center" });
  } catch { return null; }
}

/**
 * @param articoli  array di { descrizione, prezzo_vendita_ivato|prezzo_vendita, aliquota_iva, codice_barre }
 * @param percorso  file PDF di destinazione
 */
export async function generaEtichettePdf(articoli, percorso) {
  const doc = new PDFDocument({ size: "A4", margin: 28 });
  const stream = createWriteStream(percorso);
  doc.pipe(stream);

  const COL = 3, RIGHE = 8;
  const L = 28, T = 28;
  const W = (595 - L * 2) / COL;   // larghezza cella
  const H = (842 - T * 2) / RIGHE; // altezza cella

  let i = 0;
  for (const a of articoli) {
    const posPagina = i % (COL * RIGHE);
    if (i > 0 && posPagina === 0) doc.addPage();
    const col = posPagina % COL;
    const riga = Math.floor(posPagina / COL);
    const x = L + col * W, y = T + riga * H;

    // bordo tratteggiato per il taglio
    doc.save().dash(2, { space: 2 }).roundedRect(x + 3, y + 3, W - 6, H - 6, 4).strokeColor("#cbd5e1").lineWidth(0.5).stroke().restore();

    // descrizione
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8)
       .text(String(a.descrizione).slice(0, 60), x + 8, y + 9, { width: W - 16, height: 22, ellipsis: true });

    // prezzo IVA inclusa
    const prezzo = a.prezzo_vendita_ivato != null ? a.prezzo_vendita_ivato
      : (a.prezzo_vendita != null ? Math.round(a.prezzo_vendita * (1 + (a.aliquota_iva ?? 22) / 100) * 100) / 100 : null);
    if (prezzo != null) doc.fillColor("#4f46e5").font("Helvetica-Bold").fontSize(13).text(eur(prezzo), x + 8, y + 30, { width: W - 16 });

    // barcode
    const png = a.codice_barre ? await barcodePng(a.codice_barre) : null;
    if (png) {
      const bw = Math.min(W - 24, 130);
      try { doc.image(png, x + (W - bw) / 2, y + H - 48, { width: bw }); } catch {}
    } else if (a.codice_barre) {
      doc.fillColor("#64748b").font("Courier").fontSize(9).text(a.codice_barre, x + 8, y + H - 24, { width: W - 16, align: "center" });
    }
    i++;
  }

  if (!articoli.length) doc.fillColor("#64748b").fontSize(12).text("Nessun prodotto da etichettare.", 40, 40);

  doc.end();
  return new Promise((resolve, reject) => { stream.on("finish", () => resolve(percorso)); stream.on("error", reject); });
}
