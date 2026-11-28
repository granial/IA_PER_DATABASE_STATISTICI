// Crea il database e lo popola con dati di esempio realistici (gestionale italiano 2024).
// Prima esecuzione: node database/crea.mjs
// Riesecuzione: node database/crea.mjs --reset   (cancella e ricrea tutto)
import Database from "better-sqlite3";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { percorsoDb, preparaDir, RADICE_DB } from "./db.mjs";

const reset = process.argv.includes("--reset");
const dbPath = process.env.AG_DB || percorsoDb();

if (existsSync(dbPath) && !reset) {
  console.log(`Database già esistente in ${dbPath}`);
  console.log("Usa --reset per ricrearlo da zero.");
  process.exit(0);
}

if (existsSync(dbPath) && reset) {
  const { unlinkSync } = await import("node:fs");
  unlinkSync(dbPath);
  console.log("Database precedente rimosso.");
}

preparaDir(dbPath);
const db = new Database(dbPath);
const schema = readFileSync(path.join(RADICE_DB, "database/schema.sql"), "utf8");
db.exec(schema);
db.exec(readFileSync(path.join(RADICE_DB, "database/schema-gestionale.sql"), "utf8"));
console.log("Schema creato.");

// ── Fornitori ─────────────────────────────────────────────────────────────────
// [ragione_sociale, piva, sdi, indirizzo, cap, citta, prov, tel, email, categoria, parole_chiave]
const FORNITORI = [
  ["Tecno Office SRL",     "02345678901","T2YDB3A","Via delle Industrie 12","20100","Milano", "MI","02 1234567", "ordini@tecnooffice.it",   "informatica",    "tecno, computer, pc, hardware, monitor, mouse, tastiera, periferiche"],
  ["Ferramenta Rossi SNC", "03456789012","ABC12DE","Via Emilia 45",         "40100","Bologna","BO","051 2345678","info@ferramentarossi.it", "ferramenta",     "rossi, ferramenta, viti, bulloni, utensili, minuterie"],
  ["Web Solutions SRL",    "04567890123","WEB45FG","Via Nazionale 100",     "00184","Roma",   "RM","06 3456789", "fatture@websolutions.it", "servizi IT",     "web, it, informatica, assistenza, supporto, consulenza, ore"],
  ["Carta & Stampa SPA",   "05678901234","CRT78HI","Corso Unità 23",        "10100","Torino", "TO","011 4567890","admin@cartastampa.it",    "cancelleria",    "carta, stampa, fogli, resme, toner, cartucce, cancelleria, ufficio"],
  ["Fast Transport SRL",   "06789012345","FT890JK","Via Napoli 55",         "80100","Napoli", "NA","081 5678901","doc@fasttransport.it",    "trasporti",      "fast, trasporti, spedizioni, corriere, consegne, logistica"],
  ["CleanPro SRL",         "07890123456","CP123LM","Viale Toscana 8",       "50100","Firenze","FI","055 6789012","admin@cleanpro.it",       "pulizie",        "cleanpro, pulizie, cleaning, sanificazione, igiene, ufficio"],
  ["SoftData SRL",         "08901234567","SD456NO","Via Innovazione 3",     "20100","Milano", "MI","02 7890123", "contratti@softdata.it",   "software",       "softdata, software, licenze, microsoft, m365, cloud, gestionale"],
  ["Energia24 SRL",        "09012345678","EN789PQ","Via dell'Energia 7",    "00144","Roma",   "RM","06 8901234", "bollette@energia24.it",   "energia",        "energia, luce, corrente, elettricità, kwh, bolletta, utenze"],
];
const insF = db.prepare(
  `INSERT INTO fornitori (ragione_sociale,partita_iva,codice_sdi,indirizzo,cap,citta,provincia,telefono,email,categoria,parole_chiave)
   VALUES (?,?,?,?,?,?,?,?,?,?,?)`
);
for (const f of FORNITORI) insF.run(...f);
console.log(`${FORNITORI.length} fornitori inseriti.`);

// ── Clienti (ciclo attivo — esempio) ─────────────────────────────────────────
// [ragione_sociale, piva, sdi, pec, indirizzo, cap, citta, prov, tel, email, tipo, parole_chiave]
const CLIENTI = [
  ["Alpha Costruzioni SRL", "11223344556","AAAA111","alpha@pec.it",    "Via Roma 10",        "20100","Milano",  "MI","02 1111111","info@alpha.it",      "azienda","alpha, costruzioni, edilizia, cantiere"],
  ["Beta Retail SPA",       "22334455667","BBBB222","beta@pec.it",     "Corso Italia 50",    "10100","Torino",  "TO","011 2222222","amm@beta.it",        "azienda","beta, retail, negozio, commercio"],
  ["Gamma Studio SNC",      "33445566778","CCCC333","gamma@pec.it",    "Via dei Tigli 3",    "40100","Bologna", "BO","051 3333333","studio@gamma.it",    "azienda","gamma, studio, agenzia, comunicazione"],
  ["Mario Bianchi",         "BNCMRA80A01H501T",null,null,             "Via Verdi 7",        "00100","Roma",    "RM","06 4444444","m.bianchi@gmail.com","privato","mario, bianchi, privato"],
  ["Comune di Testopoli",   "80001234567","PA00001","comune@pec.gov.it","Piazza Municipio 1","12345","Testopoli","TS","0123 5555","protocollo@comune.it","pa","comune, pubblica amministrazione, ente, pa"],
  ["Delta Logistica SRL",   "44556677889","DDDD444","delta@pec.it",    "Via dei Trasporti 22","20090","Segrate", "MI","02 6666666","ordini@deltalog.it", "azienda","delta, logistica, trasporti, magazzino, spedizioni"],
  ["Epsilon Software SRLS", "55667788990","EEEE555","epsilon@pec.it",  "Via Garibaldi 14",   "35100","Padova",  "PD","049 7777777","dev@epsilon.it",     "azienda","epsilon, software, sviluppo, informatica, app"],
  ["Studio Dott.ssa Neri",  "66778899001","FFFF666","neri@pec.it",     "Corso Vittorio 9",   "50100","Firenze", "FI","055 8888888","studio@neri.it",     "azienda","neri, studio, commercialista, consulenza, professionista"],
  ["Luigi Verdi",           "VRDLGU75M12F205X",null,null,             "Via Milano 33",      "20100","Milano",  "MI","333 1234567","luigi.verdi@libero.it","privato","luigi, verdi, privato, consumatore"],
];
const insC = db.prepare(
  `INSERT INTO clienti (ragione_sociale,partita_iva,codice_sdi,pec,indirizzo,cap,citta,provincia,telefono,email,tipo,parole_chiave)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
);
for (const c of CLIENTI) insC.run(...c);

// ── Clienti generati (30+) ───────────────────────────────────────────────────
const NOMI_AZ = [
  "Zeta Impianti", "Omega Servizi", "Sigma Arredi", "Kappa Costruzioni", "Nord Logistica",
  "Sud Forniture", "Est Informatica", "Ovest Edilizia", "Prima Industria", "Nuova Meccanica",
  "Blu Mare", "Verde Giardini", "Rossi & Figli", "Bianchi Group", "Ferri Metalli",
  "Aurora Pharma", "Stella Alimentari", "Ponte Trasporti", "Vela Nautica", "Monte Legnami",
  "Lario Tessuti", "Adriatica Pesca", "Etna Vini", "Dolomiti Sport", "Tevere Editoria",
];
const FORME = ["SRL", "SPA", "SNC", "SRLS", "SAS"];
const CITTA = [
  ["Milano","MI","20100"], ["Roma","RM","00100"], ["Torino","TO","10100"], ["Napoli","NA","80100"],
  ["Bologna","BO","40100"], ["Firenze","FI","50100"], ["Genova","GE","16100"], ["Bari","BA","70100"],
  ["Palermo","PA","90100"], ["Verona","VR","37100"], ["Padova","PD","35100"], ["Venezia","VE","30100"],
];
const NOMI_PRIV = [
  ["Giuseppe Conti","CNTGPP"], ["Anna Ferrari","FRRNNA"], ["Marco Esposito","SPSMRC"],
  ["Laura Russo","RSSLRA"], ["Paolo Greco","GRCPLA"], ["Chiara Marino","MRNCHR"],
  ["Stefano Costa","CSTSFN"], ["Elena Gallo","GLLLNE"],
];

const insGenC = db.transaction(() => {
  let n = 0;
  // Aziende
  NOMI_AZ.forEach((nome, i) => {
    n++;
    const forma = FORME[i % FORME.length];
    const [citta, prov, cap] = CITTA[i % CITTA.length];
    const piva = String(90000000001 + i); // 11 cifre, univoca
    const slug = nome.toLowerCase().replace(/[^a-z]+/g, "");
    const rag = `${nome} ${forma}`;
    insC.run(rag, piva, `SDI${String(1000 + i)}`, `${slug}@pec.it`,
      `Via ${nome.split(" ")[0]} ${10 + i}`, cap, citta, prov,
      `0${(i % 9) + 1} ${1000000 + i}`, `info@${slug}.it`, "azienda",
      `${nome.toLowerCase()}, ${citta.toLowerCase()}, azienda, cliente`);
  });
  // Privati
  NOMI_PRIV.forEach(([nome, cfp], i) => {
    n++;
    const [citta, prov, cap] = CITTA[(i + 3) % CITTA.length];
    const cf = `${cfp}80A01${["H501","F205","L219","G273","D612"][i % 5]}T`;
    insC.run(nome, null, null, null, `Via Privata ${5 + i}`, cap, citta, prov,
      `3${(i % 9)}0 ${1000000 + i}`, `${nome.toLowerCase().replace(/\s+/g, ".")}@email.it`,
      "privato", `${nome.toLowerCase()}, privato, consumatore`);
  });
  return n;
});
const nGenClienti = insGenC();
const totClienti = db.prepare("SELECT COUNT(*) AS n FROM clienti").get().n;
console.log(`${CLIENTI.length} clienti storici + ${nGenClienti} generati = ${totClienti} clienti totali.`);

// ── Articoli ──────────────────────────────────────────────────────────────────
// [codice, descrizione, descrizione_estesa, unita_misura, categoria, iva, prezzo_vendita, prezzo_acquisto, parole_chiave]
// prezzo_vendita e prezzo_acquisto sono NETTI. I prezzi IVA inclusa (prezzo_vendita_ivato,
// prezzo_acquisto_ivato) e il margine_unitario li calcola il database automaticamente.
const ARTICOLI = [
  ["CART-A4-500",
   "Carta A4 80gr 500 fogli",
   "Risma di carta da stampa formato A4 (210×297mm), grammatura 80g/m², 500 fogli. Adatta a stampanti laser e inkjet.",
   "risma","cancelleria",22, 6.90, 4.80,
   "carta, fogli, risma, a4, stampante, fotocopiatrice, copier, carta stampante, carta ufficio, 80gr"],
  ["TON-HP26A",
   "Toner HP LaserJet 26A",
   "Cartuccia toner originale HP 26A (CF226A) per stampanti LaserJet Pro M402, M426. Resa ~3100 pagine al 5% di copertura.",
   "pz","cancelleria",22, 68.00, 30.00,
   "toner, cartuccia, hp, laserjet, 26a, stampa, laser, inchiostro, ricambio stampante"],
  ["PC-I5-16G",
   "PC Desktop Intel i5 16GB RAM",
   "Personal computer desktop con processore Intel Core i5 (12a gen), 16GB RAM DDR4, SSD 512GB, Windows 11 Pro.",
   "pz","informatica",22,1050.00, 760.00,
   "pc, computer, desktop, intel, i5, fisso, workstation, windows, elaboratore"],
  ["MON-24FHD",
   "Monitor 24\" Full HD IPS",
   "Monitor LED 24 pollici, risoluzione 1920×1080 (Full HD), pannello IPS, tempo di risposta 5ms, ingressi HDMI e VGA.",
   "pz","informatica",22, 230.00, 185.00,
   "monitor, schermo, display, 24, full hd, ips, hdmi, 1080p, visore"],
  ["MOUSE-WL",
   "Mouse wireless ergonomico",
   "Mouse ottico wireless 2.4GHz, design ergonomico, 1600 DPI, autonomia fino a 18 mesi, compatibile Windows/Mac.",
   "pz","informatica",22, 32.00, 18.00,
   "mouse, wireless, senza fili, ergonomico, ottico, periferica, puntatore"],
  ["TAST-IT",
   "Tastiera USB layout italiano",
   "Tastiera cablata USB, layout QWERTY italiano, tasti a membrana silenziosi, compatibile con tutti i sistemi operativi.",
   "pz","informatica",22, 25.00, 15.00,
   "tastiera, keyboard, usb, italiano, qwerty, periferica, input"],
  ["MAN-IT-ORA",
   "Manutenzione IT (tariffa oraria)",
   "Intervento tecnico informatico a tariffa oraria: assistenza hardware, installazione software, configurazione reti, troubleshooting.",
   "ora","servizi",22, 110.00, 95.00,
   "manutenzione, assistenza, it, informatica, ora, intervento, supporto, tecnico, consulenza, configurazione"],
  ["LIC-M365",
   "Licenza Microsoft 365 Business",
   "Abbonamento annuale Microsoft 365 Business Standard per utente: Word, Excel, PowerPoint, Outlook, Teams, SharePoint, 1TB OneDrive.",
   "anno","software",22, 220.00, 180.00,
   "licenza, microsoft, m365, office365, abbonamento, word, excel, powerpoint, teams, cloud, software"],
  ["TRASP-MERC",
   "Trasporto merci nazionali",
   "Servizio di trasporto merci su territorio nazionale, ritiro in sede e consegna a destinazione. Tariffazione a viaggio.",
   "viaggio","trasporti",22, 180.00, 130.00,
   "trasporto, spedizione, corriere, consegna, logistica, furgone, merci, ritiro, viaggio"],
  ["PULIZIA-UFF",
   "Servizio pulizie ufficio mensile",
   "Servizio mensile di pulizia professionale degli ambienti di lavoro: pavimenti, superfici, bagni, aree comuni. Prodotti inclusi.",
   "mese","pulizie",22, 750.00, 680.00,
   "pulizie, cleaning, sanificazione, igiene, mensile, ufficio, ambienti, pavimenti, bagni"],
  ["HD-EXT-1TB",
   "Hard disk esterno USB 1TB",
   "Hard disk esterno portatile USB 3.0, capacità 1TB, compatibile con Windows/Mac, alimentato via USB, dimensioni tascabili.",
   "pz","informatica",22, 95.00, 68.00,
   "hard disk, disco, hd, esterno, usb, storage, 1tb, memoria, backup, portatile, pendrive"],
  ["VIT-4X40",
   "Viti inox 4x40 conf.100 pz",
   "Confezione da 100 viti in acciaio inossidabile AISI 304, testa esagonale, filetto M4, lunghezza 40mm.",
   "conf","ferramenta",22, 12.00, 8.50,
   "viti, bulloni, inox, acciaio, m4, 4x40, ferramenta, minuterie, fissaggio, conf"],
  ["BOLL-ENERGIA",
   "Bolletta energia elettrica",
   "Fornitura energia elettrica, costo mensile variabile in base al consumo in kWh. Comprende quota fissa e quota variabile.",
   "mese","energia",22,null,null,
   "bolletta, bollette, energia, luce, corrente, elettricità, kwh, utenza, fornitura, enel, contatore, pagare bollette"],
];
// Classe/sottoclasse per i 13 articoli storici (per codice).
const CLASSI_ORIG = {
  "CART-A4-500": ["Cancelleria", "Carta"],
  "TON-HP26A":   ["Cancelleria", "Toner e cartucce"],
  "PC-I5-16G":   ["Informatica", "Computer"],
  "MON-24FHD":   ["Informatica", "Monitor"],
  "MOUSE-WL":    ["Informatica", "Periferiche"],
  "TAST-IT":     ["Informatica", "Periferiche"],
  "MAN-IT-ORA":  ["Servizi",     "Assistenza IT"],
  "LIC-M365":    ["Software",    "Licenze"],
  "TRASP-MERC":  ["Servizi",     "Trasporti"],
  "PULIZIA-UFF": ["Servizi",     "Pulizie"],
  "HD-EXT-1TB":  ["Informatica", "Storage"],
  "VIT-4X40":    ["Ferramenta",  "Minuteria"],
  "BOLL-ENERGIA":["Utenze",      "Energia"],
};

const insA = db.prepare(
  `INSERT INTO articoli (codice,descrizione,descrizione_estesa,unita_misura,categoria,classe,sottoclasse,aliquota_iva,prezzo_vendita,prezzo_acquisto,parole_chiave)
   VALUES (?,?,?,?,?,?,?,?,?,?,?)`
);
// a = [codice, descr, descrEstesa, um, categoria, iva, vend, acq, kw]
for (const a of ARTICOLI) {
  const [classe, sottoclasse] = CLASSI_ORIG[a[0]] || [a[4], a[4]];
  insA.run(a[0], a[1], a[2], a[3], a[4], classe, sottoclasse, a[5], a[6], a[7], a[8]);
}

// ── Catalogo generato: ~90 prodotti su classi e sottoclassi ──────────────────
// Ogni voce: [descrizione, um, iva, prezzo_acquisto, [varianti...], parole_chiave_extra]
// Il prezzo di vendita è calcolato dal ricarico. Le varianti moltiplicano la voce.
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const CATALOGO = [
  ["Informatica", "Computer", [
    ["Notebook {v} i7 16GB", "pz", 22, 780, ["13\"","14\"","15\""], "notebook portatile laptop computer"],
    ["Workstation {v} Xeon 32GB", "pz", 22, 1450, ["mini","tower"], "workstation computer fisso potente"],
    ["Mini PC {v}", "pz", 22, 310, ["Celeron","i3","i5"], "mini pc compatto desktop"],
    ["All-in-One 24\" {v}", "pz", 22, 690, ["i3","i5"], "all in one computer tutto in uno"],
  ]],
  ["Informatica", "Monitor", [
    ["Monitor {v} IPS", "pz", 22, 150, ["22\"","27\"","32\""], "monitor schermo display"],
    ["Monitor curvo {v}", "pz", 22, 240, ["27\"","34\""], "monitor curvo gaming display"],
    ["Monitor touch 24\"", "pz", 22, 320, [], "monitor touch schermo tattile"],
  ]],
  ["Informatica", "Periferiche", [
    ["Webcam Full HD", "pz", 22, 28, [], "webcam videocamera camera"],
    ["Cuffie USB con microfono", "pz", 22, 22, [], "cuffie headset microfono audio"],
    ["Docking station USB-C", "pz", 22, 75, [], "docking station dock usb-c hub"],
    ["Stampante laser {v}", "pz", 22, 180, ["mono","colore"], "stampante laser printer"],
    ["Scanner documenti A4", "pz", 22, 160, [], "scanner documenti acquisizione"],
  ]],
  ["Informatica", "Storage", [
    ["SSD interno {v}", "pz", 22, 45, ["256GB","512GB","1TB","2TB"], "ssd disco stato solido memoria"],
    ["Hard disk NAS {v}", "pz", 22, 120, ["2TB","4TB","8TB"], "hard disk nas storage archiviazione"],
    ["Chiavetta USB {v}", "pz", 22, 8, ["32GB","64GB","128GB"], "chiavetta usb pendrive memoria"],
  ]],
  ["Informatica", "Reti", [
    ["Router WiFi 6 {v}", "pz", 22, 70, ["dual band","tri band"], "router wifi rete modem"],
    ["Switch di rete {v}", "pz", 22, 55, ["8 porte","16 porte","24 porte"], "switch rete ethernet lan"],
    ["Access point PoE", "pz", 22, 90, [], "access point wifi poe rete"],
    ["Cavo di rete Cat6 {v}", "pz", 22, 4, ["1m","3m","5m","10m"], "cavo rete ethernet patch lan"],
  ]],
  ["Cancelleria", "Carta", [
    ["Carta A3 80gr risma", "risma", 22, 9, [], "carta a3 fogli risma stampa"],
    ["Carta fotografica A4 {v}", "conf", 22, 11, ["lucida","opaca"], "carta fotografica foto stampa"],
    ["Blocco note A5 {v}", "pz", 22, 1.5, ["righe","quadretti"], "blocco note quaderno appunti"],
    ["Quaderno ad anelli A4", "pz", 22, 3.2, [], "quaderno anelli raccoglitore"],
  ]],
  ["Cancelleria", "Scrittura", [
    ["Penna a sfera conf.50 {v}", "conf", 22, 9, ["blu","nera","rossa"], "penna biro sfera scrittura"],
    ["Evidenziatore conf.6 {v}", "conf", 22, 5, ["assortiti","giallo"], "evidenziatore marker colori"],
    ["Matita HB conf.12", "conf", 22, 3, [], "matita grafite disegno"],
    ["Pennarelli conf.12 colori", "conf", 22, 6.5, [], "pennarelli colori disegno"],
  ]],
  ["Cancelleria", "Toner e cartucce", [
    ["Toner compatibile {v}", "pz", 22, 22, ["nero","ciano","magenta","giallo"], "toner cartuccia stampante compatibile"],
    ["Cartuccia inkjet {v}", "pz", 22, 14, ["nera","colore"], "cartuccia inkjet inchiostro stampante"],
  ]],
  ["Cancelleria", "Archiviazione", [
    ["Faldone archivio {v}", "pz", 22, 1.8, ["8cm","5cm"], "faldone raccoglitore archivio"],
    ["Cartelline conf.50", "conf", 22, 7, [], "cartelline cartella documenti"],
    ["Scatola archivio conf.10", "conf", 22, 12, [], "scatola archivio scatole documenti"],
    ["Etichette adesive conf.100 {v}", "conf", 22, 4, ["piccole","grandi"], "etichette adesive label"],
  ]],
  ["Arredo ufficio", "Sedute", [
    ["Sedia operativa {v}", "pz", 22, 95, ["base","ergonomica","pelle"], "sedia poltrona ufficio seduta"],
    ["Sgabello regolabile", "pz", 22, 48, [], "sgabello seduta regolabile"],
    ["Poltrona direzionale", "pz", 22, 220, [], "poltrona direzionale ufficio pelle"],
  ]],
  ["Arredo ufficio", "Scrivanie", [
    ["Scrivania {v}", "pz", 22, 140, ["120cm","160cm","angolare"], "scrivania tavolo ufficio"],
    ["Scrivania regolabile in altezza", "pz", 22, 390, [], "scrivania regolabile sit stand elettrica"],
    ["Cassettiera su ruote", "pz", 22, 85, [], "cassettiera mobile ufficio cassetti"],
  ]],
  ["Arredo ufficio", "Contenitori", [
    ["Armadio metallico {v}", "pz", 22, 180, ["basso","alto"], "armadio metallico ufficio ante"],
    ["Libreria 5 ripiani", "pz", 22, 120, [], "libreria scaffale ripiani"],
  ]],
  ["Pulizia", "Detergenti", [
    ["Detergente multiuso 5L {v}", "tanica", 22, 7, ["neutro","sgrassante"], "detergente pulizia multiuso sgrassante"],
    ["Detergente pavimenti 5L", "tanica", 22, 6.5, [], "detergente pavimenti pulizia"],
    ["Igienizzante mani 1L conf.6", "conf", 22, 18, [], "igienizzante gel mani disinfettante"],
    ["Candeggina 5L", "tanica", 22, 4.5, [], "candeggina varechina pulizia"],
  ]],
  ["Pulizia", "Accessori", [
    ["Rotoli carta industriale conf.2", "conf", 22, 9, [], "carta industriale rotoli asciugatutto"],
    ["Sacchi spazzatura conf.100 {v}", "conf", 22, 6, ["piccoli","grandi"], "sacchi spazzatura immondizia rifiuti"],
    ["Guanti monouso conf.100 {v}", "conf", 22, 7, ["nitrile","lattice"], "guanti monouso nitrile protezione"],
    ["Mocio e secchio con strizzatore", "kit", 22, 24, [], "mocio secchio pulizia pavimenti"],
  ]],
  ["Ferramenta", "Minuteria", [
    ["Viti autofilettanti conf.200 {v}", "conf", 22, 7, ["3x30","4x40","5x50"], "viti autofilettanti ferramenta fissaggio"],
    ["Tasselli conf.100 {v}", "conf", 22, 6, ["6mm","8mm","10mm"], "tasselli fischer fissaggio muro"],
    ["Bulloni conf.50 {v}", "conf", 22, 9, ["M6","M8","M10"], "bulloni dadi ferramenta"],
  ]],
  ["Ferramenta", "Utensili", [
    ["Trapano avvitatore {v}", "pz", 22, 65, ["12V","18V"], "trapano avvitatore utensile elettrico"],
    ["Set cacciaviti 12 pezzi", "set", 22, 18, [], "cacciaviti set utensili"],
    ["Metro a nastro {v}", "pz", 22, 6, ["3m","5m","8m"], "metro nastro misura"],
    ["Scala in alluminio {v}", "pz", 22, 70, ["3 gradini","5 gradini","7 gradini"], "scala alluminio gradini"],
  ]],
  ["Elettronica", "Alimentazione", [
    ["Gruppo di continuità UPS {v}", "pz", 22, 95, ["650VA","1000VA","1500VA"], "ups gruppo continuità batteria"],
    ["Ciabatta multipresa {v}", "pz", 22, 9, ["4 prese","6 prese","6 prese+USB"], "ciabatta multipresa prese elettriche"],
    ["Alimentatore universale notebook", "pz", 22, 28, [], "alimentatore caricabatterie notebook"],
  ]],
  ["Elettronica", "Accessori", [
    ["Power bank {v}", "pz", 22, 18, ["10000mAh","20000mAh"], "power bank batteria portatile ricarica"],
    ["Hub USB {v}", "pz", 22, 12, ["4 porte","7 porte"], "hub usb porte adattatore"],
    ["Adattatore HDMI {v}", "pz", 22, 9, ["USB-C","VGA","DisplayPort"], "adattatore hdmi convertitore video"],
  ]],
  ["Software", "Licenze", [
    ["Antivirus {v} 1 anno", "anno", 22, 28, ["1 PC","3 PC","5 PC"], "antivirus sicurezza licenza software"],
    ["Suite ufficio {v}", "anno", 22, 90, ["Personal","Business"], "suite ufficio office licenza software"],
    ["Backup cloud 1TB {v}", "anno", 22, 60, ["1 utente","5 utenti"], "backup cloud archiviazione licenza"],
  ]],
];

const insGen = db.prepare(
  `INSERT INTO articoli (codice,descrizione,descrizione_estesa,unita_misura,categoria,classe,sottoclasse,aliquota_iva,prezzo_vendita,prezzo_acquisto,parole_chiave)
   VALUES (?,?,?,?,?,?,?,?,?,?,?)`
);
let nGen = 0;
const insCatalogo = db.transaction(() => {
  for (const [classe, sottoclasse, voci] of CATALOGO) {
    for (const [tmpl, um, iva, acq, varianti, kw] of voci) {
      const lista = varianti.length ? varianti : [null];
      for (const v of lista) {
        nGen++;
        const descr = v ? tmpl.replace("{v}", v) : tmpl.replace(" {v}", "").replace("{v}", "");
        const codice = `ART-${String(nGen).padStart(4, "0")}`;
        const ricarico = 1.35 + ((nGen % 5) * 0.05); // 1.35–1.55
        const vendita = r2(acq * ricarico);
        const parole = `${kw}, ${classe.toLowerCase()}, ${sottoclasse.toLowerCase()}${v ? ", " + v.toLowerCase() : ""}`;
        const descrEstesa = `${descr}. Categoria ${classe} / ${sottoclasse}.`;
        insGen.run(codice, descr, descrEstesa, um, classe, classe, sottoclasse, iva, vendita, r2(acq), parole);
      }
    }
  }
});
insCatalogo();

const totArticoli = db.prepare("SELECT COUNT(*) AS n FROM articoli").get().n;
console.log(`${ARTICOLI.length} articoli storici + ${nGen} generati = ${totArticoli} articoli totali.`);

// Codici a barre EAN-13 per il negozio
const { generaCodiciBarre } = await import("../strumenti/barcode.mjs");
const nBarcode = generaCodiciBarre(db);
console.log(`${nBarcode} codici a barre EAN-13 generati.`);

// ── Fatture ───────────────────────────────────────────────────────────────────
// Ogni riga genera 1 fattura con 1 riga.
// [data, forn_id(1-based), art_id(1-based), qty, prezzo_unit, stato_pag, gg_scadenza]
// NOTA: a maggio il prezzo carta A4 sale a 7.00 (anomalia +55%) poi scende a 4.80
const ACQUISTI = [
  // Gennaio 2024 ─────────────────────────────────────────────────────────────
  ["2024-01-10", 4, 1, 10, 4.50, "pagata", 30],  // Carta & Stampa: carta A4 × 10
  ["2024-01-15", 1, 2,  2, 28.00,"pagata", 30],  // Tecno Office: toner
  ["2024-01-20", 3, 7,  8, 95.00,"pagata", 30],  // Web Solutions: manuten. IT 8h
  ["2024-01-25", 7, 8,  5,180.00,"pagata", 30],  // SoftData: Microsoft 365 × 5
  ["2024-01-31", 6,10,  1,650.00,"pagata", 30],  // CleanPro: pulizie gennaio
  // Febbraio 2024 ─────────────────────────────────────────────────────────────
  ["2024-02-05", 4, 1,  5, 4.50, "pagata", 30],
  ["2024-02-10", 3, 7, 10, 95.00,"pagata", 30],
  ["2024-02-15", 5, 9,  3,120.00,"pagata", 30],  // Fast Transport: spedizioni
  ["2024-02-20", 6,10,  1,650.00,"pagata", 30],
  ["2024-02-28", 8,13,  1,850.00,"pagata", 30],  // Energia24: bolletta feb
  // Marzo 2024 ────────────────────────────────────────────────────────────────
  ["2024-03-05", 4, 1, 15, 4.50, "pagata", 30],
  ["2024-03-10", 1, 3,  2,750.00,"pagata", 60],  // Tecno: PC Desktop × 2
  ["2024-03-10", 1, 4,  2,180.00,"pagata", 60],  // Tecno: Monitor × 2
  ["2024-03-15", 3, 7, 12, 95.00,"pagata", 30],
  ["2024-03-25", 6,10,  1,650.00,"pagata", 30],
  // Aprile 2024 ───────────────────────────────────────────────────────────────
  ["2024-04-05", 4, 1, 10, 4.50, "pagata", 30],
  ["2024-04-08", 1, 2,  3, 28.00,"pagata", 30],
  ["2024-04-15", 3, 7,  8, 95.00,"pagata", 30],
  ["2024-04-20", 5, 9,  2,120.00,"pagata", 30],
  ["2024-04-25", 6,10,  1,650.00,"pagata", 30],
  ["2024-04-30", 8,13,  1,920.00,"pagata", 30],  // bolletta apr
  // Maggio 2024 ─── ANOMALIA: carta A4 fatturata a 7.00 (+55%) ───────────────
  ["2024-05-06", 4, 1, 10, 7.00, "pagata", 30],  // ⚠ prezzo anomalo
  ["2024-05-12", 3, 7, 10, 95.00,"pagata", 30],
  ["2024-05-20", 7, 8,  5,180.00,"pagata", 30],
  ["2024-05-28", 6,10,  1,650.00,"pagata", 30],
  // Giugno 2024 ─── prezzi in leggero aumento stabile ────────────────────────
  ["2024-06-03", 4, 1, 10, 4.80, "pagata", 30],  // carta A4: +6%
  ["2024-06-05", 1, 2,  2, 30.00,"pagata", 30],  // toner: +7%
  ["2024-06-10", 3, 7, 10, 95.00,"pagata", 30],
  ["2024-06-15", 5, 9,  4,120.00,"pagata", 30],
  ["2024-06-25", 6,10,  1,680.00,"pagata", 30],  // pulizie: +4.6%
  ["2024-06-30", 8,13,  1,780.00,"pagata", 30],  // bolletta giu
  // Luglio 2024 ───────────────────────────────────────────────────────────────
  ["2024-07-04", 4, 1, 15, 4.80, "pagata", 30],
  ["2024-07-08", 3, 7,  8, 95.00,"pagata", 30],
  ["2024-07-15", 1,11,  1, 85.00,"pagata", 30],  // hard disk
  ["2024-07-25", 6,10,  1,680.00,"pagata", 30],
  // Agosto 2024 ─── estate, meno attività ─────────────────────────────────────
  ["2024-08-05", 4, 1,  5, 4.80, "pagata", 30],
  ["2024-08-10", 3, 7,  6, 95.00,"pagata", 30],
  ["2024-08-25", 6,10,  1,680.00,"pagata", 30],
  // Settembre 2024 ─────────────────────────────────────────────────────────────
  ["2024-09-03", 4, 1, 10, 4.80, "pagata", 30],
  ["2024-09-05", 1, 2,  4, 30.00,"pagata", 30],
  ["2024-09-10", 3, 7, 12,100.00,"pagata", 30],  // manuten: +5%
  ["2024-09-15", 5, 9,  3,130.00,"pagata", 30],  // trasporti: +8%
  ["2024-09-25", 6,10,  1,680.00,"pagata", 30],
  ["2024-09-30", 8,13,  1,890.00,"pagata", 30],
  // Ottobre 2024 ──────────────────────────────────────────────────────────────
  ["2024-10-03", 4, 1, 10, 4.80, "pagata", 30],
  ["2024-10-07", 7, 8,  5,185.00,"da pagare", 30],
  ["2024-10-10", 3, 7, 10,100.00,"da pagare", 30],
  ["2024-10-25", 6,10,  1,680.00,"da pagare", 30],
  // Novembre 2024 ─────────────────────────────────────────────────────────────
  ["2024-11-04", 4, 1, 15, 5.00, "pagata", 30],  // carta: altro aumento
  ["2024-11-05", 1, 4,  3,185.00,"pagata", 60],  // Monitor × 3
  ["2024-11-10", 3, 7,  8,100.00,"da pagare", 30],
  ["2024-11-15", 5, 9,  2,130.00,"da pagare", 30],
  ["2024-11-25", 6,10,  1,700.00,"da pagare", 30],
  ["2024-11-30", 8,13,  1,920.00,"da pagare", 30],
  // Dicembre 2024 ─────────────────────────────────────────────────────────────
  ["2024-12-02", 4, 1, 20, 5.00, "da pagare", 30],
  ["2024-12-05", 1, 2,  3, 32.00,"da pagare", 30],
  ["2024-12-08", 3, 7, 10,100.00,"da pagare", 30],
  ["2024-12-10", 7, 8,  5,185.00,"da pagare", 30],
  ["2024-12-15", 6,10,  1,700.00,"da pagare", 30],
  ["2024-12-18", 2,12,  5,  8.50,"da pagare", 30],  // Ferramenta Rossi: viti
];

function aggiungiGiorni(dataIso, gg) {
  const d = new Date(dataIso);
  d.setDate(d.getDate() + gg);
  return d.toISOString().slice(0, 10);
}

const insF2 = db.prepare(
  `INSERT INTO fatture (numero_fattura, fornitore_id, data_fattura, data_ricezione, data_scadenza,
     imponibile, totale_iva, totale, stato_pagamento, data_pagamento, metodo_pagamento)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
const insRF = db.prepare(
  `INSERT INTO righe_fattura (fattura_id, articolo_id, descrizione, quantita, prezzo_unitario,
     aliquota_iva, imponibile, importo_iva)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);

// Mappa fornitore → numero progressivo fattura per anno
const progForn = {};

const insFatture = db.transaction(() => {
  for (const [data, fornId, artId, qty, prezzoUnit, stato, ggScad] of ACQUISTI) {
    const anno = data.slice(0, 4);
    progForn[fornId] ??= {};
    progForn[fornId][anno] ??= 0;
    progForn[fornId][anno]++;
    const numFattura = `${anno}/${String(progForn[fornId][anno]).padStart(3, "0")}`;

    const aliquota = ARTICOLI[artId - 1][5];
    const imponibile = Math.round(qty * prezzoUnit * 100) / 100;
    const totaleIva  = Math.round(imponibile * aliquota / 100 * 100) / 100;
    const totale     = Math.round((imponibile + totaleIva) * 100) / 100;
    const dataScad   = aggiungiGiorni(data, ggScad);
    const dataPag    = stato === "pagata" ? aggiungiGiorni(data, Math.floor(ggScad * 0.8)) : null;
    const metodoPag  = stato === "pagata" ? "bonifico" : null;

    const { lastInsertRowid: fatId } = insF2.run(
      numFattura, fornId, data, data, dataScad,
      imponibile, totaleIva, totale, stato, dataPag, metodoPag
    );
    insRF.run(fatId, artId, ARTICOLI[artId - 1][1], qty, prezzoUnit, aliquota, imponibile, totaleIva);
  }
});
insFatture();
console.log(`${ACQUISTI.length} fatture + righe inserite.`);

// ── Ordini e DDT campione ─────────────────────────────────────────────────────
const insO = db.prepare(
  `INSERT INTO ordini (numero, fornitore_id, data_ordine, data_consegna_prevista, stato, note)
   VALUES (?, ?, ?, ?, ?, ?)`
);
const insRO = db.prepare(
  `INSERT INTO righe_ordine (ordine_id, articolo_id, descrizione, quantita, prezzo_unitario, aliquota_iva)
   VALUES (?, ?, ?, ?, ?, ?)`
);
const insDDT  = db.prepare(
  `INSERT INTO ddt (numero, fornitore_id, data_ddt, data_ricevimento, ordine_id)
   VALUES (?, ?, ?, ?, ?)`
);
const insRDDT = db.prepare(
  `INSERT INTO righe_ddt (ddt_id, articolo_id, descrizione, quantita, unita_misura)
   VALUES (?, ?, ?, ?, ?)`
);

const insOrdini = db.transaction(() => {
  // Ordine 1: PC + Monitor a marzo (già evaso)
  const o1 = insO.run("ORD-2024-001", 1, "2024-03-01", "2024-03-10", "consegnato", "Rinnovo postazioni").lastInsertRowid;
  insRO.run(o1, 3, "PC Desktop Intel i5 16GB RAM", 2, 750.00, 22);
  insRO.run(o1, 4, 'Monitor 24" Full HD IPS', 2, 180.00, 22);
  const d1 = insDDT.run("DDT-2024-001", 1, "2024-03-09", "2024-03-10", o1).lastInsertRowid;
  insRDDT.run(d1, 3, "PC Desktop Intel i5 16GB RAM", 2, "pz");
  insRDDT.run(d1, 4, 'Monitor 24" Full HD IPS', 2, "pz");

  // Ordine 2: carta A4 a luglio (evaso)
  const o2 = insO.run("ORD-2024-002", 4, "2024-06-28", "2024-07-05", "consegnato", null).lastInsertRowid;
  insRO.run(o2, 1, "Carta A4 80gr 500 fogli", 15, 4.80, 22);
  const d2 = insDDT.run("DDT-2024-002", 4, "2024-07-04", "2024-07-04", o2).lastInsertRowid;
  insRDDT.run(d2, 1, "Carta A4 80gr 500 fogli", 15, "risma");

  // Ordine 3: Monitor a novembre (evaso)
  const o3 = insO.run("ORD-2024-003", 1, "2024-11-01", "2024-11-07", "consegnato", "Ampliamento sala riunioni").lastInsertRowid;
  insRO.run(o3, 4, 'Monitor 24" Full HD IPS', 3, 185.00, 22);
  const d3 = insDDT.run("DDT-2024-003", 1, "2024-11-05", "2024-11-05", o3).lastInsertRowid;
  insRDDT.run(d3, 4, 'Monitor 24" Full HD IPS', 3, "pz");

  // Ordine 4: viti a dicembre (DDT ricevuto, non ancora fatturato)
  const o4 = insO.run("ORD-2024-004", 2, "2024-12-10", "2024-12-20", "consegnato parziale", null).lastInsertRowid;
  insRO.run(o4, 12, "Viti inox 4x40 conf.100 pz", 10, 8.50, 22);
  const d4 = insDDT.run("DDT-2024-004", 2, "2024-12-18", "2024-12-19", o4).lastInsertRowid;
  insRDDT.run(d4, 12, "Viti inox 4x40 conf.100 pz", 5, "conf");  // consegnate solo 5 su 10

  // Ordine 5: PC in attesa (nessun DDT ancora)
  const o5 = insO.run("ORD-2024-005", 1, "2024-12-20", "2025-01-15", "confermato", "Urgente per nuovo dipendente").lastInsertRowid;
  insRO.run(o5, 3, "PC Desktop Intel i5 16GB RAM", 1, 760.00, 22);
  insRO.run(o5, 5, "Mouse wireless ergonomico",    1,  25.00, 22);
  insRO.run(o5, 6, "Tastiera USB layout italiano", 1,  18.00, 22);
});
insOrdini();
console.log("5 ordini + DDT inseriti.");

// ── Note di credito ───────────────────────────────────────────────────────────
const insNC = db.prepare(
  `INSERT INTO note_credito (numero, fornitore_id, fattura_riferimento_id, data, imponibile, totale_iva, totale, motivo)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);
// Web Solutions: nota di credito per ore fatturate in eccesso (rif. fattura di settembre)
const fattSetId = db.prepare(
  `SELECT id FROM fatture WHERE fornitore_id=3 AND data_fattura='2024-09-10'`
).get()?.id;
insNC.run("NC-2024-001", 3, fattSetId ?? null, "2024-10-02", 200.00, 44.00, 244.00, "Rettifica ore fatturate in eccesso - settembre 2024");
// CleanPro: nota di credito per mese parziale
const fattAgoId = db.prepare(
  `SELECT id FROM fatture WHERE fornitore_id=6 AND data_fattura='2024-08-25'`
).get()?.id;
insNC.run("NC-2024-002", 6, fattAgoId ?? null, "2024-08-30", 150.00, 33.00, 183.00, "Servizio parziale agosto per chiusura aziendale");
console.log("2 note di credito inserite.");

// ── Gestionale esteso (anagrafiche, eventi, contratti, magazzino, documenti, ──
//    prima nota, scadenze, ticket, statistiche) ────────────────────────────────
const { popolaGestionale } = await import("./seed-gestionale.mjs");
popolaGestionale(db);
console.log("Gestionale esteso popolato.");

// ── Riepilogo ─────────────────────────────────────────────────────────────────
const totForn  = db.prepare("SELECT COUNT(*) AS n FROM fornitori").get().n;
const totArt   = db.prepare("SELECT COUNT(*) AS n FROM articoli").get().n;
const totFatt  = db.prepare("SELECT COUNT(*) AS n FROM fatture").get().n;
const totDaPag = db.prepare("SELECT ROUND(SUM(totale),2) AS t FROM fatture WHERE stato_pagamento='da pagare'").get().t;
console.log(`\nDatabase pronto: ${totForn} fornitori, ${totArt} articoli, ${totFatt} fatture`);
console.log(`Fatture da pagare: €${totDaPag?.toLocaleString("it-IT") ?? "0"}`);
console.log(`Percorso: ${dbPath}`);
db.close();
