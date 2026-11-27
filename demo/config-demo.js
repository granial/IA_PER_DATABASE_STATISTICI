/*
 * Configurazione dell'assistente per il gestionale demo.
 *
 * guide:      percorsi "come faccio a…" scritti una volta da chi conosce il gestionale.
 *             Ogni passo indica il testo dell'elemento da cliccare (oppure un `selettore` CSS).
 * conoscenze: schede brevi su fisco ed economia, sempre con fonte.
 *             ATTENZIONE: sono esempi da far verificare a un commercialista e da ricontrollare
 *             quando cambiano le norme (legge di bilancio, provvedimenti dell'Agenzia delle Entrate).
 * sinonimi:   parole che l'utente usa al posto di quelle del gestionale.
 */
window.AG_CONFIG = {
  nome: "Gestionale Demo",
  titolo: "Assistente",
  colore: "#2563eb",
  // Mostrato quando l'assistente non risolve: la strada verso una persona resta sempre aperta.
  contattoUmano: "assistenza@example.com · lun–ven 9–18",

  sinonimi: {
    "bolla": ["ddt", "documento di trasporto"],
    "fattura passiva": ["fattura fornitore", "fattura acquisto"],
    "inversione contabile": ["reverse charge"],
    "inserire": ["registrare", "aggiungere", "caricare", "creare", "nuovo"],
    "fornitore": ["venditore", "grossista"],
    "versamento": ["f24", "pagare iva"]
  },

  guide: [
    {
      titolo: "Registrare una fattura di un fornitore",
      parole_chiave: ["fattura fornitore", "fattura acquisto", "fattura passiva", "inserire fattura", "registrare"],
      spiegazione: "Se la fattura è arrivata dallo SDI è meglio importare l'XML; a mano solo se serve. Prima di salvare controlla aliquota e natura IVA.",
      passi: [
        { testo: "Acquisti", spiegazione: "Apri il menu Acquisti." },
        { testo: "Fatture fornitori", spiegazione: "Vai all'elenco delle fatture ricevute." },
        { testo: "Nuova fattura", spiegazione: "Premi «Nuova fattura» per inserirla a mano." }
      ]
    },
    {
      titolo: "Importare le fatture XML dallo SDI",
      parole_chiave: ["importare", "xml", "sdi", "fattura elettronica", "scaricare fatture"],
      passi: [
        { testo: "Acquisti" },
        { testo: "Fatture fornitori" },
        { testo: "Importa XML da SDI", spiegazione: "Da qui carichi i file XML ricevuti: i dati si compilano da soli." }
      ]
    },
    {
      titolo: "Aggiungere un nuovo fornitore",
      parole_chiave: ["nuovo fornitore", "anagrafica fornitore", "partita iva fornitore", "codice destinatario"],
      passi: [
        { testo: "Anagrafiche" },
        { testo: "Fornitori" },
        { testo: "Nuovo fornitore", spiegazione: "Inserisci ragione sociale, partita IVA e codice destinatario SDI o PEC." }
      ]
    },
    {
      titolo: "Registrare una nota di credito ricevuta",
      parole_chiave: ["nota di credito", "reso", "storno", "sconto dopo fattura"],
      passi: [
        { testo: "Acquisti" },
        { testo: "Note di credito ricevute" },
        { testo: "Nuova nota di credito", spiegazione: "Poi usa «Collega a fattura» per legarla alla fattura originale." }
      ]
    },
    {
      titolo: "Stampare il registro IVA acquisti",
      parole_chiave: ["registro iva", "registro acquisti", "stampa registro"],
      passi: [
        { testo: "Contabilità" },
        { testo: "Registro IVA acquisti" },
        { testo: "Periodo", spiegazione: "Scegli il mese." },
        { testo: "Stampa registro" }
      ]
    },
    {
      titolo: "Calcolare la liquidazione IVA",
      parole_chiave: ["liquidazione iva", "iva da versare", "f24", "versamento iva"],
      passi: [
        { testo: "Contabilità" },
        { testo: "Liquidazione IVA" },
        { testo: "Calcola liquidazione" }
      ]
    },
    {
      titolo: "Controllare un DDT con l'ordine",
      parole_chiave: ["ddt", "bolla", "merce arrivata", "confronto ordine"],
      passi: [
        { testo: "Acquisti" },
        { testo: "DDT ricevuti" },
        { testo: "Confronta con ordine" }
      ]
    }
  ],

  conoscenze: [
    {
      titolo: "Reverse charge (inversione contabile)",
      parole_chiave: ["reverse charge", "inversione contabile", "n6", "integrazione fattura"],
      testo: "Il fornitore emette la fattura senza IVA e chi compra la integra con l'IVA, annotandola sia nel registro vendite sia in quello acquisti: se l'IVA è detraibile l'effetto si annulla. In fattura elettronica il fornitore usa una natura N6.x. Vale solo nei casi previsti dalla legge (es. alcuni servizi in edilizia, acquisti da fornitori UE).",
      fonte: "DPR 633/1972 art. 17; DL 331/1993 artt. 46-47",
      stato: "Esempio da verificare"
    },
    {
      titolo: "Nota di credito",
      parole_chiave: ["nota di credito", "storno", "reso", "td04", "variazione"],
      testo: "Riduce l'importo di una fattura già emessa (reso, sconto concordato dopo, errore). Va collegata alla fattura originale indicando numero e data. In fattura elettronica il tipo documento è TD04.",
      fonte: "DPR 633/1972 art. 26",
      stato: "Esempio da verificare"
    },
    {
      titolo: "Aliquote IVA",
      parole_chiave: ["aliquota", "aliquote iva", "22", "10", "4", "quale iva", "natura iva"],
      testo: "L'aliquota ordinaria è il 22%; esistono aliquote ridotte del 10%, 5% e 4% per beni e servizi elencati dalla legge. Se in fattura non c'è IVA deve esserci un codice natura (N1–N7) che spiega perché. L'aliquota dipende dal bene o servizio, non dal fornitore: se lo stesso articolo arriva con aliquote diverse è un caso da controllare.",
      fonte: "DPR 633/1972 art. 16 e Tabella A",
      stato: "Esempio da verificare"
    },
    {
      titolo: "Detrazione dell'IVA sugli acquisti",
      parole_chiave: ["detrazione", "detraibile", "detrarre iva", "iva acquisti"],
      testo: "L'IVA sulle fatture d'acquisto inerenti all'attività si può detrarre. Il diritto va esercitato al più tardi con la dichiarazione IVA dell'anno in cui è sorto. Alcuni acquisti (es. le auto) hanno una detraibilità limitata.",
      fonte: "DPR 633/1972 artt. 19 e 19-bis1",
      stato: "Esempio da verificare"
    },
    {
      titolo: "Fattura elettronica e SDI",
      parole_chiave: ["fattura elettronica", "sdi", "sistema di interscambio", "codice destinatario", "pec", "xml"],
      testo: "Tra operatori italiani le fatture passano dal Sistema di Interscambio (SDI) in formato XML. Per chi riceve conta la data di consegna da parte dello SDI. Per riceverle il fornitore deve avere il tuo codice destinatario o la tua PEC.",
      fonte: "L. 205/2017; provvedimenti dell'Agenzia delle Entrate sulla fatturazione elettronica",
      stato: "Esempio da verificare"
    },
    {
      titolo: "Liquidazione periodica IVA",
      parole_chiave: ["liquidazione", "iva da versare", "f24", "mensile", "trimestrale"],
      testo: "Si confronta l'IVA delle vendite con l'IVA detraibile degli acquisti del periodo: se il saldo è a debito si versa con F24. Di regola è mensile; chi resta sotto le soglie di volume d'affari previste può optare per la trimestrale.",
      fonte: "DPR 100/1998; DPR 542/1999 art. 7",
      stato: "Esempio da verificare"
    },
    {
      titolo: "DDT e fattura differita",
      parole_chiave: ["ddt", "documento di trasporto", "bolla", "fattura differita"],
      testo: "Il documento di trasporto accompagna la merce: serve a verificare che l'arrivato corrisponda all'ordine e poi alla fattura. Con la fattura differita il fornitore riepiloga i DDT del mese e la emette entro il 15 del mese successivo.",
      fonte: "DPR 633/1972 art. 21 comma 4",
      stato: "Esempio da verificare"
    }
  ]
};
