// Esporta un documento (fattura o nota di credito a cliente) in XML FatturaPA 1.2.
// Tracciato SEMPLIFICATO: struttura e campi principali corretti, ma va validato
// (es. con il controllo dell'Agenzia delle Entrate) prima di un invio reale allo SDI.

const x = (s) => String(s ?? "").replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]));
const n2 = (n) => Number(n ?? 0).toFixed(2);

export function fatturaXml(db, id) {
  const d = db.prepare(`SELECT * FROM documenti WHERE id = ? AND tipo IN ('fattura_cliente','nota_credito_cliente')`).get(id);
  if (!d) return null;
  const c = db.prepare(`SELECT * FROM clienti WHERE id = ?`).get(d.cliente_id) || {};
  const righe = db.prepare(`SELECT * FROM righe_documento WHERE documento_id = ? ORDER BY id`).all(id);
  const cp = d.condizione_pagamento_id ? db.prepare(`SELECT * FROM condizioni_pagamento WHERE id = ?`).get(d.condizione_pagamento_id) : null;

  const piva = (process.env.AZIENDA_PIVA || "IT00000000000").replace(/^IT/i, "");
  const privato = c.tipo === "privato";
  const codDest = privato || !c.codice_sdi ? "0000000" : String(c.codice_sdi).padEnd(7, "0").slice(0, 7);
  const segno = d.tipo === "nota_credito_cliente" ? -1 : 1;

  // Riepilogo IVA per aliquota
  const riep = {};
  for (const r of righe) {
    const k = n2(r.aliquota_iva);
    riep[k] ??= { imp: 0 };
    riep[k].imp += r.imponibile;
  }
  const modalita = cp?.modalita === "Ri.Ba." ? "MP12" : cp?.modalita === "Bonifico" ? "MP05" : "MP01";

  return `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2">
  <FatturaElettronicaHeader>
    <DatiTrasmissione>
      <IdTrasmittente><IdPaese>IT</IdPaese><IdCodice>${x(piva)}</IdCodice></IdTrasmittente>
      <ProgressivoInvio>${x(String(d.id).padStart(5, "0"))}</ProgressivoInvio>
      <FormatoTrasmissione>FPR12</FormatoTrasmissione>
      <CodiceDestinatario>${x(codDest)}</CodiceDestinatario>${c.pec && codDest === "0000000" && !privato ? `
      <PECDestinatario>${x(c.pec)}</PECDestinatario>` : ""}
    </DatiTrasmissione>
    <CedentePrestatore>
      <DatiAnagrafici>
        <IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${x(piva)}</IdCodice></IdFiscaleIVA>
        <Anagrafica><Denominazione>${x(process.env.AZIENDA_NOME || "La Mia Azienda SRL")}</Denominazione></Anagrafica>
        <RegimeFiscale>RF01</RegimeFiscale>
      </DatiAnagrafici>
      <Sede><Indirizzo>${x(process.env.AZIENDA_INDIR || "Via Example 1")}</Indirizzo><CAP>20100</CAP><Comune>Milano</Comune><Provincia>MI</Provincia><Nazione>IT</Nazione></Sede>
    </CedentePrestatore>
    <CessionarioCommittente>
      <DatiAnagrafici>${privato ? `
        <CodiceFiscale>${x(c.partita_iva || c.codice_fiscale)}</CodiceFiscale>
        <Anagrafica><Nome>${x(String(c.ragione_sociale || "").split(" ")[0])}</Nome><Cognome>${x(String(c.ragione_sociale || "").split(" ").slice(1).join(" "))}</Cognome></Anagrafica>` : `
        <IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${x(c.partita_iva)}</IdCodice></IdFiscaleIVA>
        <Anagrafica><Denominazione>${x(c.ragione_sociale)}</Denominazione></Anagrafica>`}
      </DatiAnagrafici>
      <Sede><Indirizzo>${x(c.indirizzo)}</Indirizzo><CAP>${x(c.cap)}</CAP><Comune>${x(c.citta)}</Comune><Provincia>${x(c.provincia)}</Provincia><Nazione>IT</Nazione></Sede>
    </CessionarioCommittente>
  </FatturaElettronicaHeader>
  <FatturaElettronicaBody>
    <DatiGenerali>
      <DatiGeneraliDocumento>
        <TipoDocumento>${segno < 0 ? "TD04" : "TD01"}</TipoDocumento>
        <Divisa>EUR</Divisa>
        <Data>${x(d.data)}</Data>
        <Numero>${x(d.numero)}</Numero>
        <ImportoTotaleDocumento>${n2(Math.abs(d.totale))}</ImportoTotaleDocumento>
      </DatiGeneraliDocumento>
    </DatiGenerali>
    <DatiBeniServizi>${righe.map((r, i) => `
      <DettaglioLinee>
        <NumeroLinea>${i + 1}</NumeroLinea>
        <Descrizione>${x(r.descrizione)}</Descrizione>
        <Quantita>${Number(r.quantita).toFixed(2)}</Quantita>
        <PrezzoUnitario>${n2(r.prezzo_unitario)}</PrezzoUnitario>
        <PrezzoTotale>${n2(r.imponibile)}</PrezzoTotale>
        <AliquotaIVA>${n2(r.aliquota_iva)}</AliquotaIVA>
      </DettaglioLinee>`).join("")}${Object.entries(riep).map(([aliq, v]) => `
      <DatiRiepilogo>
        <AliquotaIVA>${aliq}</AliquotaIVA>
        <ImponibileImporto>${n2(v.imp)}</ImponibileImporto>
        <Imposta>${n2(v.imp * Number(aliq) / 100)}</Imposta>
        <EsigibilitaIVA>I</EsigibilitaIVA>
      </DatiRiepilogo>`).join("")}
    </DatiBeniServizi>
    <DatiPagamento>
      <CondizioniPagamento>${cp && cp.rate > 1 ? "TP01" : "TP02"}</CondizioniPagamento>
      <DettaglioPagamento>
        <ModalitaPagamento>${modalita}</ModalitaPagamento>
        <ImportoPagamento>${n2(Math.abs(d.totale))}</ImportoPagamento>
      </DettaglioPagamento>
    </DatiPagamento>
  </FatturaElettronicaBody>
</p:FatturaElettronica>
`;
}

/** Nome file conforme: IT<partitaIVA>_<progressivo>.xml */
export function nomeFileXml(id) {
  const piva = (process.env.AZIENDA_PIVA || "IT00000000000").replace(/^IT/i, "");
  return `IT${piva}_${String(id).toString(36).toUpperCase().padStart(5, "0")}.xml`;
}
