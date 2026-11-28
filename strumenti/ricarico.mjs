// Regola del ricarico: prezzo di vendita = prezzo d'acquisto × (1 + ricarico%).
//
// Il ricarico va dal 30% (articoli economici) al 20% (articoli costosi), scalando in
// modo graduale col prezzo d'acquisto (scala logaritmica: 5 € → 30%, 70 € → ~25%, 1000 € → 20%).
// Sotto i 5 € resta 30%, sopra i 1000 € resta 20%.
// Limiti modificabili con RICARICO_MIN e RICARICO_MAX nel file .env.

const MIN = Number(process.env.RICARICO_MIN ?? 20);
const MAX = Number(process.env.RICARICO_MAX ?? 30);
const PREZZO_BASSO = 5;
const PREZZO_ALTO = 1000;
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Percentuale di ricarico (es. 24.6) per un prezzo d'acquisto netto. */
export function percentualeRicarico(prezzoAcquisto) {
  const p = Number(prezzoAcquisto);
  if (!(p > PREZZO_BASSO)) return MAX;
  if (p >= PREZZO_ALTO) return MIN;
  const t = Math.log(p / PREZZO_BASSO) / Math.log(PREZZO_ALTO / PREZZO_BASSO);
  return Math.round((MAX - (MAX - MIN) * t) * 10) / 10;
}

/** { ricarico: percentuale, vendita: prezzo di vendita netto } */
export function prezzoVendita(prezzoAcquisto) {
  const acq = Number(prezzoAcquisto);
  const ricarico = percentualeRicarico(acq);
  const esatto = acq * (1 + ricarico / 100);
  let vendita = r2(esatto);
  // l'arrotondamento al centesimo non deve far uscire il ricarico dai limiti (conta sui prezzi bassi)
  if (vendita > acq * (1 + MAX / 100)) vendita = Math.floor(esatto * 100) / 100;
  if (vendita < acq * (1 + MIN / 100)) vendita = Math.ceil(esatto * 100) / 100;
  return { ricarico, vendita };
}
