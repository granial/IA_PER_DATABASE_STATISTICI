# Assistente per gestionali

È una finestrella di aiuto da aggiungere a un gestionale. Si apre in basso a destra: la persona chiede «come faccio a…» e l'assistente **evidenzia sulla schermata, un passo alla volta, cosa cliccare**. Risponde anche a domande su IVA, fatture e adempimenti, indicando sempre la fonte.

![Anteprima](docs/anteprima.png)

## Provarlo subito

Apri `demo/index.html` nel browser: c'è un gestionale finto con l'assistente già attivo. Prova a chiedere:

- «come registro una fattura di un fornitore?»
- «dove trovo la bolla della merce?»
- «cos'è il reverse charge?»

In questa modalità funziona senza internet e senza costi: usa solo le guide e le schede scritte in `demo/config-demo.js`.

Con il modello linguistico (Claude), per le domande che le guide non coprono:

```bash
cd server
npm install
ANTHROPIC_API_KEY=la-tua-chiave npm start
```

Poi apri http://localhost:8787/. Se il modello non risponde, il widget ripiega da solo sulla ricerca locale.

## Come funziona

1. **Legge la struttura della schermata.** Raccoglie menu, pulsanti, link e campi con le loro etichette. Per ogni elemento capisce anche cosa va aperto prima (il menu che lo contiene, la vista collegata). **Non legge mai i valori inseriti**, e salta le righe delle tabelle (lì ci sono nomi di clienti e fornitori).
2. **Trova la risposta**, in questo ordine:
   - le **guide**: percorsi scritti una volta da chi conosce il gestionale (`Acquisti › Fatture fornitori › Nuova fattura`);
   - gli **elementi della schermata** che corrispondono alla domanda;
   - le **schede di conoscenza** fiscali, ognuna con la sua fonte;
   - se è configurato, il **server con Claude**, che riceve solo etichette e id degli elementi, non i dati.
3. **Guida la persona.** Evidenzia l'elemento e passa al successivo quando la persona lo clicca. Salta i passi già fatti (ad esempio un menu già aperto). L'assistente **non clicca mai da solo**.

## Come impara l'assistente

Non si riaddestra un modello. L'assistente migliora con un ciclo settimanale basato sull'uso reale:

```
 l'utente chiede ──► risposta + 👍/👎 ──► dati d'uso (anonimi)
        ▲                                        │
        │                                        ▼
 nuove guide, schede,         node strumenti/analizza.mjs → cosa manca, dove ci si perde
 sinonimi                                        │
        ▲                                        ▼
        └──── node strumenti/valuta.mjs ◄── domande reali diventano casi di prova
              (il punteggio non deve scendere)
```

**Cosa raccoglie il widget** (solo se è configurato `registro`):

| Segnale | Cosa significa | Cosa fare |
|---|---|---|
| Domanda senza risposta | Manca una guida o una scheda | Scriverla, o registrarla cliccando |
| 👎 su una risposta | Guida sbagliata o sinonimo mancante | Aggiungere parole chiave o sinonimi |
| Tour abbandonato al passo N | Quel passo non è chiaro | Migliorare la spiegazione del passo |
| Elemento non trovato | Il gestionale è cambiato | Aggiornare la guida |
| Ticket all'assistenza | Caso che l'assistente non sa risolvere | Lo risolve una persona; poi si aggiunge una guida |

**Le funzioni per chi gestisce l'assistente:**

- **Registrare una guida cliccando.** Apri il gestionale con `?admin=1` (o `amministratore: true`) e premi «Registra guida». Fai il percorso come un utente, poi «Fine registrazione» e dai titolo e parole chiave. La guida è subito attiva e viene salvata sul server come «da rivedere».
- **Passaggio a una persona.** Quando la risposta manca o è bocciata, l'assistente offre di preparare un ticket con domanda, schermata, passi tentati ed errori visibili, così l'utente non deve rispiegare tutto.
- **`node strumenti/analizza.mjs`** legge `server/dati/` e produce il rapporto: domande senza risposta raggruppate, risposte bocciate, passi dove ci si perde, guide rotte, ticket. Le domande andate male finiscono in `server/dati/candidati.json`.
- **`node strumenti/valuta.mjs`** fa le domande di `valutazione/domande.json` e confronta le risposte con quelle attese. Va lanciato dopo ogni modifica: se il punteggio scende, la modifica ha rotto qualcosa. Le domande reali di `candidati.json`, rilette e con la risposta attesa compilata, vanno aggiunte qui. Più domande vere contiene, più il punteggio è affidabile.

**Privacy.** Le domande vengono ripulite da email, IBAN, codici fiscali, partite IVA, telefoni e importi, sia nel browser sia sul server. I **nomi di persona non vengono riconosciuti**, quindi gli utenti vanno informati che le domande sono registrate. La sessione è anonima e cambia a ogni apertura della pagina. I dati restano in `server/dati/`, esclusa dal repository. Senza `registro` nella configurazione non si raccoglie nulla.

**Quando avrà senso un modello addestrato.** Con migliaia di domande reali già etichettate (domanda → guida giusta) si può addestrare un piccolo classificatore che sostituisce la ricerca per parole. Questo ciclo serve anche a produrre quei dati.

## Integrarlo in un gestionale

| Tipo di gestionale | Come | Difficoltà |
|---|---|---|
| Web, di cui hai il codice | Due righe `<script>` nella pagina | Facile |
| Web, di altri (es. un gestionale in cloud) | Estensione del browser che inietta lo stesso script | Media. Per distribuirlo serve l'accordo del produttore |
| Desktop Windows (programmi installati) | Serve un'app separata che legga l'interfaccia con UI Automation | Difficile: è un progetto a parte |

```html
<script src="assistente.js"></script>
<script>
  AssistenteGestionale.init({
    nome: "Il mio gestionale",
    guide: [ /* … */ ],
    conoscenze: [ /* … */ ],
    sinonimi: { "bolla": ["ddt"] },
    endpoint: "/api/assistente",  // facoltativo: null = solo ricerca locale
    registro: "/api/eventi",      // facoltativo: dati d'uso per migliorare
    ticket: "/api/ticket",        // facoltativo: passaggio a una persona
    endpointGuide: "/api/guide",  // facoltativo: dove salvare le guide registrate
    contattoUmano: "assistenza@tuodominio.it · lun–ven 9–18",
    amministratore: false         // true = pulsante «Registra guida»
  });
</script>
```

Attributi facoltativi per i casi difficili:

- `data-ag-escludi`: l'assistente non legge quella zona;
- `data-ag-etichetta="…"`: dà un nome a un pulsante con solo un'icona;
- `data-ag-genitore="#selettore"`: indica cosa va aperto prima.

## Struttura

```
widget/assistente.js   il widget (nessuna dipendenza, isolato con Shadow DOM)
demo/index.html        gestionale finto per le prove
demo/config-demo.js    guide, schede fiscali e sinonimi di esempio
server/server.mjs      server facoltativo: demo, domande a Claude, dati d'uso, ticket, guide registrate
strumenti/analizza.mjs rapporto su cosa migliorare, dai dati d'uso
strumenti/valuta.mjs   misura la qualità delle risposte su domande con risposta attesa
valutazione/           domande di prova
```

## Attenzione

- **Le schede fiscali sono esempi.** Vanno fatte verificare da un commercialista e ricontrollate quando cambiano le norme. Ogni scheda ha i campi `fonte` e `stato` apposta.
- Il modello predefinito del server è `claude-opus-5-5`, impostato con sforzo `low` per risposte rapide. Si cambia con la variabile `AG_MODELLO`.
- La chiave API sta solo sul server, mai nel browser.

## Prossimi passi

1. Provarlo su un gestionale reale con 2-3 clienti e raccogliere le domande vere degli utenti.
2. Registrare le guide per le 20 operazioni più frequenti: coprono la gran parte delle domande.
3. Base normativa più ampia, con le fonti ufficiali datate (Agenzia delle Entrate, Gazzetta Ufficiale), da cui il server recupera solo le schede pertinenti.
4. Ricordare la conversazione per le domande di seguito («e poi?»).
5. Riprendere il modulo di statistica sugli acquisti (prezzi dei fornitori, anomalie) come funzione dell'assistente.
