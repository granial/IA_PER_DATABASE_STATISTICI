// Catalogo prodotti di esempio, generato combinando varianti.
//
// Ogni voce: [modello, unità di misura, IVA %, prezzo d'acquisto base, assi, parole chiave]
//   modello: testo con segnaposto {0} {1} {2} → uno per asse di variante
//   assi:    array di assi; ogni asse è una lista di valori "etichetta" oppure
//            ["etichetta", fattore] (il fattore moltiplica il prezzo base)
// Il prezzo di vendita NON è qui: lo calcola la regola del ricarico (strumenti/ricarico.mjs).

const V = (...valori) => valori; // solo per leggibilità

export const CATALOGO = [
  // ── Informatica ────────────────────────────────────────────────────────────
  ["Informatica", "Computer", [
    ["Notebook {0} i7 16GB", "pz", 22, 780, [V('13"', '14"', '15"')], "notebook portatile laptop computer"],
    ["Workstation {0} Xeon 32GB", "pz", 22, 1450, [V("mini", "tower")], "workstation computer fisso potente"],
    ["Mini PC {0}", "pz", 22, 310, [V("Celeron", "i3", "i5")], "mini pc compatto desktop"],
    ['All-in-One 24" {0}', "pz", 22, 690, [V("i3", "i5")], "all in one computer tutto in uno"],
    ["Notebook {0} {1} {2} SSD", "pz", 22, 700,
      [V(['14"', 1], ['15.6"', 1.05], ['16"', 1.12]), V(["Intel i3", .7], ["Intel i5", .85], ["Intel i7", 1], ["Ryzen 5", .85], ["Ryzen 7", 1.02]), V(["8GB", .9], ["16GB", 1], ["32GB", 1.25])],
      "notebook portatile laptop computer"],
    ["PC desktop {0} {1} {2}", "pz", 22, 820,
      [V(["Intel i3", .7], ["Intel i5", .85], ["Intel i7", 1], ["Intel i9", 1.45]), V(["8GB", .9], ["16GB", 1], ["32GB", 1.2]), V(["SSD 512GB", 1], ["SSD 1TB", 1.08])],
      "pc desktop computer fisso postazione"],
    ["Tablet {0} {1}", "pz", 22, 280, [V(['10"', 1], ['11"', 1.15], ['13"', 1.45]), V(["64GB", 1], ["128GB", 1.15], ["256GB", 1.35])], "tablet"],
    ["Server tower {0} {1}", "pz", 22, 1900, [V(["Xeon E", 1], ["Xeon Silver", 1.6]), V(["32GB", 1], ["64GB", 1.25], ["128GB", 1.6])], "server tower"],
  ]],
  ["Informatica", "Monitor", [
    ["Monitor {0} IPS", "pz", 22, 150, [V('22"', '27"', '32"')], "monitor schermo display"],
    ["Monitor curvo {0}", "pz", 22, 240, [V('27"', '34"')], "monitor curvo gaming display"],
    ['Monitor touch 24"', "pz", 22, 320, [], "monitor touch schermo tattile"],
    ["Monitor {0} {1} {2}", "pz", 22, 120,
      [V(['22"', .8], ['24"', 1], ['27"', 1.3], ['32"', 1.8]), V(["Full HD", 1], ["QHD", 1.35], ["4K", 1.8]), V(["IPS", 1], ["VA", .93])],
      "monitor schermo display"],
  ]],
  ["Informatica", "Periferiche", [
    ["Webcam Full HD", "pz", 22, 28, [], "webcam videocamera camera"],
    ["Cuffie USB con microfono", "pz", 22, 22, [], "cuffie headset microfono audio"],
    ["Docking station USB-C", "pz", 22, 75, [], "docking station dock usb-c hub"],
    ["Stampante laser {0}", "pz", 22, 180, [V("mono", "colore")], "stampante laser printer"],
    ["Scanner documenti A4", "pz", 22, 160, [], "scanner documenti acquisizione"],
    ["Mouse {0} {1}", "pz", 22, 14, [V(["ottico USB", .5], ["wireless", 1], ["ergonomico verticale", 1.8], ["gaming", 2]), V("nero", "bianco", "grigio")], "mouse puntatore periferica"],
    ["Tastiera {0} layout {1}", "pz", 22, 18, [V(["USB", .7], ["wireless", 1], ["meccanica", 2.2], ["ergonomica", 1.6]), V("italiano", "internazionale")], "tastiera keyboard periferica"],
    ["Kit tastiera e mouse wireless {0}", "pz", 22, 28, [V(["base", 1], ["silenzioso", 1.3], ["ricaricabile", 1.6])], "tastiera mouse kit wireless"],
    ["Stampante {0} {1}", "pz", 22, 160,
      [V(["laser mono", 1], ["laser colore", 1.9], ["inkjet colore", .6], ["multifunzione laser", 1.6], ["multifunzione inkjet", .8]), V(["A4", 1], ["A3", 2.3])],
      "stampante printer multifunzione"],
    ["Cuffie {0}", "pz", 22, 25, [V(["USB mono", .6], ["USB stereo", 1], ["Bluetooth con cancellazione rumore", 3.2], ["DECT da ufficio", 4.5])], "cuffie headset audio"],
    ["Webcam {0}", "pz", 22, 30, [V(["HD 720p", .6], ["4K con autofocus", 2.8])], "webcam videocamera"],
    ["Docking station {0}", "pz", 22, 70, [V(["USB-C doppio monitor", 1.7], ["Thunderbolt 4", 3.2])], "docking station dock"],
  ]],
  ["Informatica", "Storage", [
    ["SSD interno {0}", "pz", 22, 45, [V("256GB", "512GB", "1TB", "2TB")], "ssd disco stato solido memoria"],
    ["Hard disk NAS {0}", "pz", 22, 120, [V("2TB", "4TB", "8TB")], "hard disk nas storage archiviazione"],
    ["Chiavetta USB {0}", "pz", 22, 8, [V("32GB", "64GB", "128GB")], "chiavetta usb pendrive memoria"],
    ["SSD {0} {1}", "pz", 22, 42, [V(['SATA 2.5"', 1], ["NVMe M.2", 1.2], ["NVMe M.2 PCIe 4.0", 1.45]), V(["256GB", .55], ["512GB", 1], ["1TB", 1.8], ["2TB", 3.3], ["4TB", 6.2])], "ssd disco stato solido memoria"],
    ["Hard disk {0} {1}", "pz", 22, 65, [V(['interno 3.5"', 1], ["esterno USB", 1.1]), V(["2TB", 1], ["4TB", 1.6], ["8TB", 2.7])], "hard disk disco archiviazione"],
    ["NAS {0} bay", "pz", 22, 260, [V(["2", 1], ["4", 1.8], ["6", 2.9])], "nas archiviazione rete backup"],
    ["Chiavetta {0} {1}", "pz", 22, 9, [V(["USB 3.0", 1], ["USB-C", 1.3]), V(["32GB", .6], ["64GB", 1], ["128GB", 1.7], ["256GB", 3])], "chiavetta usb pendrive"],
  ]],
  ["Informatica", "Reti", [
    ["Router WiFi 6 {0}", "pz", 22, 70, [V("dual band", "tri band")], "router wifi rete modem"],
    ["Switch di rete {0}", "pz", 22, 55, [V("8 porte", "16 porte", "24 porte")], "switch rete ethernet lan"],
    ["Access point PoE", "pz", 22, 90, [], "access point wifi poe rete"],
    ["Cavo di rete Cat6 {0}", "pz", 22, 4, [V("1m", "3m", "5m", "10m")], "cavo rete ethernet patch lan"],
    ["Switch {0} {1}", "pz", 22, 90, [V(["8 porte", .5], ["16 porte", 1], ["24 porte", 1.6], ["48 porte", 3]), V(["gigabit", 1], ["gigabit PoE", 1.9], ["gestito", 1.5])], "switch rete ethernet lan"],
    ["Access point WiFi {0} {1}", "pz", 22, 95, [V(["6", 1], ["6E", 1.5], ["7", 2.3]), V(["da soffitto", 1], ["da esterno", 1.4])], "access point wifi rete"],
    ["Cavo patch {0} {1}", "pz", 22, 3, [V(["Cat6a", 1.4], ["Cat7", 1.9]), V(["1m", 1], ["3m", 1.6], ["5m", 2.2], ["10m", 3.6], ["20m", 6])], "cavo rete ethernet patch lan"],
    ["Firewall {0}", "pz", 22, 380, [V(["piccolo ufficio", 1], ["media impresa", 2.6], ["enterprise", 6])], "firewall sicurezza rete"],
    ["Router {0}", "pz", 22, 85, [V(["fibra FTTH", 1], ["4G/5G", 1.6], ["VPN dual WAN", 2.3])], "router rete internet"],
  ]],
  // ── Telefonia ──────────────────────────────────────────────────────────────
  ["Telefonia", "Smartphone", [
    ["Smartphone {0} {1}", "pz", 22, 170, [V(["fascia base", 1], ["fascia media", 1.9], ["top di gamma", 4]), V(["128GB", 1], ["256GB", 1.15], ["512GB", 1.4])], "smartphone telefono cellulare"],
  ]],
  ["Telefonia", "Accessori telefono", [
    ["Caricabatterie {0}", "pz", 22, 11, [V(["USB-C 20W", 1], ["USB-C 65W", 2.2], ["wireless", 1.6], ["da auto", 1.1])], "caricabatterie caricatore telefono"],
    ["Pellicola vetro temperato {0}", "pz", 22, 4, [V(['6.1"', 1], ['6.7"', 1.1])], "pellicola vetro protezione schermo"],
    ["Power bank {0} PD", "pz", 22, 16, [V(["10000mAh", 1], ["20000mAh", 1.6], ["26800mAh", 2.5])], "power bank batteria ricarica"],
  ]],
  ["Telefonia", "VoIP", [
    ["Telefono VoIP {0}", "pz", 22, 55, [V(["base", 1], ["con display a colori", 1.8], ["cordless DECT", 1.5], ["da sala conferenze", 5])], "telefono voip fisso ufficio"],
    ["Centralino VoIP {0}", "pz", 22, 420, [V(["fino a 8 utenti", 1], ["fino a 32 utenti", 2.2], ["fino a 100 utenti", 4.5])], "centralino voip telefonia"],
  ]],
  // ── Cancelleria ────────────────────────────────────────────────────────────
  ["Cancelleria", "Carta", [
    ["Carta A3 80gr risma", "risma", 22, 9, [], "carta a3 fogli risma stampa"],
    ["Carta fotografica A4 {0}", "conf", 22, 11, [V("lucida", "opaca")], "carta fotografica foto stampa"],
    ["Blocco note A5 {0}", "pz", 22, 1.5, [V("righe", "quadretti")], "blocco note quaderno appunti"],
    ["Quaderno ad anelli A4", "pz", 22, 3.2, [], "quaderno anelli raccoglitore"],
    ["Carta {0} {1}", "conf", 22, 4.2, [V(["A4 100gr", 1.4], ["A4 riciclata", 1.05], ["A3 90gr", 2.2]), V(["risma 500 fogli", 1], ["scatola 5 risme", 4.8])], "carta fogli risma stampa"],
    ["Post-it {0}", "conf", 22, 1.4, [V(["76x76 giallo", 1], ["76x76 colori neon", 1.3], ["76x127 giallo", 1.4])], "post-it foglietti adesivi"],
  ]],
  ["Cancelleria", "Scrittura", [
    ["Penna a sfera conf.50 {0}", "conf", 22, 9, [V("blu", "nera", "rossa")], "penna biro sfera scrittura"],
    ["Evidenziatore conf.6 {0}", "conf", 22, 5, [V("assortiti", "giallo")], "evidenziatore marker colori"],
    ["Matita HB conf.12", "conf", 22, 3, [], "matita grafite disegno"],
    ["Pennarelli conf.12 colori", "conf", 22, 6.5, [], "pennarelli colori disegno"],
    ["Penna {0} conf.{1}", "conf", 22, 2.5, [V(["gel", 1.6], ["roller", 2], ["cancellabile", 2.2]), V(["10", 1], ["50", 4.5])], "penna scrittura"],
  ]],
  ["Cancelleria", "Toner e cartucce", [
    ["Toner compatibile {0}", "pz", 22, 22, [V("nero", "ciano", "magenta", "giallo")], "toner cartuccia stampante compatibile"],
    ["Cartuccia inkjet {0}", "pz", 22, 14, [V("nera", "colore")], "cartuccia inkjet inchiostro stampante"],
    ["Toner {0} {1} {2}", "pz", 22, 60, [V(["originale", 1], ["rigenerato", .45]), V(["nero", 1], ["ciano", 1.15], ["magenta", 1.15], ["giallo", 1.15]), V(["standard", 1], ["alta capacità", 1.6])], "toner stampante laser"],
  ]],
  ["Cancelleria", "Archiviazione", [
    ["Faldone archivio {0}", "pz", 22, 1.8, [V("8cm", "5cm")], "faldone raccoglitore archivio"],
    ["Cartelline conf.50", "conf", 22, 7, [], "cartelline cartella documenti"],
    ["Scatola archivio conf.10", "conf", 22, 12, [], "scatola archivio scatole documenti"],
    ["Etichette adesive conf.100 {0}", "conf", 22, 4, [V("piccole", "grandi")], "etichette adesive label"],
    ["Raccoglitore ad anelli {0} {1}", "pz", 22, 2.1, [V(["dorso 4cm", 1], ["dorso 8cm", 1.2]), V("blu", "nero", "rosso")], "raccoglitore anelli archivio"],
    ["Cucitrice {0}", "pz", 22, 7, [V(["da tavolo", 1], ["a pinza", 1.3], ["alti spessori", 3.5])], "cucitrice spillatrice"],
    ["Punti metallici {0} conf.1000", "conf", 22, .9, [V(["24/6", 1], ["26/6", 1], ["23/10", 1.8])], "punti metallici graffette spillatrice"],
  ]],
  // ── Arredo ufficio ─────────────────────────────────────────────────────────
  ["Arredo ufficio", "Sedute", [
    ["Sedia operativa {0}", "pz", 22, 95, [V("base", "ergonomica", "pelle")], "sedia poltrona ufficio seduta"],
    ["Sgabello regolabile", "pz", 22, 48, [], "sgabello seduta regolabile"],
    ["Poltrona direzionale", "pz", 22, 220, [], "poltrona direzionale ufficio pelle"],
    ["Sedia {0} {1}", "pz", 22, 75, [V(["con poggiatesta", 2], ["in rete traspirante", 1.4], ["visitatore", .7]), V("nera", "grigia", "blu")], "sedia seduta ufficio"],
  ]],
  ["Arredo ufficio", "Scrivanie", [
    ["Scrivania {0}", "pz", 22, 140, [V("120cm", "160cm", "angolare")], "scrivania tavolo ufficio"],
    ["Scrivania regolabile in altezza", "pz", 22, 390, [], "scrivania regolabile sit stand elettrica"],
    ["Cassettiera su ruote", "pz", 22, 85, [], "cassettiera mobile ufficio cassetti"],
    ["Scrivania operativa {0} {1}", "pz", 22, 120, [V(["120x80", 1], ["140x80", 1.12], ["160x80", 1.25], ["180x80", 1.4]), V(["bianco", 1], ["rovere", 1.08], ["grafite", 1.05])], "scrivania tavolo ufficio"],
    ["Lampada da scrivania {0}", "pz", 22, 22, [V(["LED", 1], ["LED con ricarica wireless", 1.8])], "lampada luce scrivania"],
  ]],
  ["Arredo ufficio", "Contenitori", [
    ["Armadio metallico {0}", "pz", 22, 180, [V("basso", "alto")], "armadio metallico ufficio ante"],
    ["Libreria 5 ripiani", "pz", 22, 120, [], "libreria scaffale ripiani"],
    ["Armadio {0} {1}", "pz", 22, 130, [V(["basso", 1], ["medio", 1.4], ["alto", 1.9]), V(["ante battenti", 1], ["ante scorrevoli", 1.15], ["con serratura", 1.1])], "armadio ufficio contenitore"],
  ]],
  // ── Pulizia ────────────────────────────────────────────────────────────────
  ["Pulizia", "Detergenti", [
    ["Detergente multiuso 5L {0}", "tanica", 22, 7, [V("neutro", "sgrassante")], "detergente pulizia multiuso sgrassante"],
    ["Detergente pavimenti 5L", "tanica", 22, 6.5, [], "detergente pavimenti pulizia"],
    ["Igienizzante mani 1L conf.6", "conf", 22, 18, [], "igienizzante gel mani disinfettante"],
    ["Candeggina 5L", "tanica", 22, 4.5, [], "candeggina varechina pulizia"],
    ["Detergente {0} {1}", "pz", 22, 7, [V(["vetri", .9], ["bagno anticalcare", 1.1], ["igienizzante superfici", 1.4]), V(["750ml", .25], ["5L", 1])], "detergente pulizia"],
    ["Sapone mani {0}", "pz", 22, 9, [V(["500ml", .3], ["5L ricarica", 1])], "sapone mani"],
  ]],
  ["Pulizia", "Accessori", [
    ["Rotoli carta industriale conf.2", "conf", 22, 9, [], "carta industriale rotoli asciugatutto"],
    ["Sacchi spazzatura conf.100 {0}", "conf", 22, 6, [V("piccoli", "grandi")], "sacchi spazzatura immondizia rifiuti"],
    ["Guanti monouso conf.100 {0}", "conf", 22, 7, [V("nitrile", "lattice")], "guanti monouso nitrile protezione"],
    ["Mocio e secchio con strizzatore", "kit", 22, 24, [], "mocio secchio pulizia pavimenti"],
    ["Carta igienica {0}", "conf", 22, 4, [V(["conf.10 rotoli", 1], ["conf.36 rotoli", 3.2], ["maxi jumbo conf.6", 2.4])], "carta igienica rotoli bagno"],
    ["Asciugamani in carta {0}", "conf", 22, 18, [V(["piegati a Z conf.4000", 1], ["in rotolo conf.6", .8])], "asciugamani carta bagno"],
  ]],
  // ── Ferramenta ─────────────────────────────────────────────────────────────
  ["Ferramenta", "Minuteria", [
    ["Viti autofilettanti conf.200 {0}", "conf", 22, 7, [V("3x30", "4x40", "5x50")], "viti autofilettanti ferramenta fissaggio"],
    ["Tasselli conf.100 {0}", "conf", 22, 6, [V("6mm", "8mm", "10mm")], "tasselli fischer fissaggio muro"],
    ["Bulloni conf.50 {0}", "conf", 22, 9, [V("M6", "M8", "M10")], "bulloni dadi ferramenta"],
    ["Viti {0} {1} conf.100", "conf", 22, 3, [V(["per legno", 1], ["per metallo", 1.2], ["inox", 1.8]), V(["3x20", .7], ["4x30", .9], ["5x50", 1.3], ["6x60", 1.6])], "viti ferramenta fissaggio"],
    ["Tasselli {0} conf.50", "conf", 22, 3.5, [V(["per cartongesso", 1.7], ["chimici", 4], ["a espansione metallici", 2.5])], "tasselli fissaggio"],
  ]],
  ["Ferramenta", "Utensili", [
    ["Trapano avvitatore {0}", "pz", 22, 65, [V("12V", "18V")], "trapano avvitatore utensile elettrico"],
    ["Set cacciaviti 12 pezzi", "set", 22, 18, [], "cacciaviti set utensili"],
    ["Metro a nastro {0}", "pz", 22, 6, [V("3m", "5m", "8m")], "metro nastro misura"],
    ["Scala in alluminio {0}", "pz", 22, 70, [V("3 gradini", "5 gradini", "7 gradini")], "scala alluminio gradini"],
    ["Avvitatore a batteria {0} {1}", "pz", 22, 55, [V(["12V", 1], ["18V brushless", 1.7]), V(["1 batteria", 1], ["2 batterie", 1.3])], "avvitatore trapano batteria utensile"],
    ["Set {0}", "set", 22, 18, [V(["chiavi combinate 12 pezzi", 1], ["bussole 40 pezzi", 1.6], ["punte da trapano 30 pezzi", .9])], "set utensili attrezzi"],
  ]],
  // ── Elettrico ──────────────────────────────────────────────────────────────
  ["Elettrico", "Cavi", [
    ["Cavo elettrico {0} {1}", "matassa", 22, 32, [V(["FS17 1.5mmq", 1], ["FS17 2.5mmq", 1.6], ["FG16OR16 3G2.5", 3.5]), V(["100m", 1], ["50m", .55])], "cavo elettrico filo matassa"],
  ]],
  ["Elettrico", "Illuminazione", [
    ["Pannello LED {0} {1}", "pz", 22, 18, [V(["60x60", 1], ["30x120", 1.15]), V(["36W luce naturale", 1], ["40W luce fredda", 1.05])], "pannello led luce controsoffitto"],
    ["Lampadina LED {0} {1}", "pz", 22, 2.2, [V(["E27", 1], ["E14", .95], ["GU10", .9]), V(["9W", 1], ["12W", 1.25])], "lampadina led luce"],
    ["Faro LED da esterno {0}", "pz", 22, 19, [V(["30W", 1], ["50W", 1.4], ["100W", 2.4])], "faro led esterno luce"],
  ]],
  ["Elettrico", "Componenti", [
    ["Interruttore magnetotermico {0}", "pz", 22, 9, [V(["1P+N 10A", 1], ["1P+N 16A", 1], ["1P+N 20A", 1.05], ["4P 32A", 3.8])], "interruttore magnetotermico quadro elettrico"],
    ["Differenziale {0}", "pz", 22, 38, [V(["2P 25A 30mA", 1], ["4P 40A 30mA", 2.6])], "differenziale salvavita quadro"],
    ["Presa multipla {0}", "pz", 22, 6.5, [V(["4 posti", 1], ["6 posti con interruttore", 1.4], ["8 posti con USB", 2.3])], "presa multipla ciabatta"],
  ]],
  ["Elettronica", "Alimentazione", [
    ["Gruppo di continuità UPS {0}", "pz", 22, 95, [V("650VA", "1000VA", "1500VA")], "ups gruppo continuità batteria"],
    ["Ciabatta multipresa {0}", "pz", 22, 9, [V("4 prese", "6 prese", "6 prese+USB")], "ciabatta multipresa prese elettriche"],
    ["Alimentatore universale notebook", "pz", 22, 28, [], "alimentatore caricabatterie notebook"],
  ]],
  ["Elettronica", "Accessori", [
    ["Power bank {0}", "pz", 22, 18, [V("10000mAh", "20000mAh")], "power bank batteria portatile ricarica"],
    ["Hub USB {0}", "pz", 22, 12, [V("4 porte", "7 porte")], "hub usb porte adattatore"],
    ["Adattatore HDMI {0}", "pz", 22, 9, [V("USB-C", "VGA", "DisplayPort")], "adattatore hdmi convertitore video"],
  ]],
  // ── Sicurezza ──────────────────────────────────────────────────────────────
  ["Sicurezza", "Videosorveglianza", [
    ["Telecamera IP {0} {1}", "pz", 22, 65, [V(["bullet", 1], ["dome", 1.05], ["PTZ motorizzata", 3.2]), V(["4MP", 1], ["8MP 4K", 1.6])], "telecamera videosorveglianza ip"],
    ["Videoregistratore NVR {0}", "pz", 22, 160, [V(["8 canali", 1], ["16 canali", 1.7], ["32 canali", 3])], "nvr videoregistratore videosorveglianza"],
    ["Hard disk per videosorveglianza {0}", "pz", 22, 62, [V(["2TB", 1], ["4TB", 1.6], ["8TB", 2.6])], "hard disk videosorveglianza"],
  ]],
  ["Sicurezza", "Antintrusione", [
    ["Centrale allarme {0}", "pz", 22, 190, [V(["8 zone", 1], ["32 zone", 2.1])], "centrale allarme antifurto"],
    ["Sensore {0}", "pz", 22, 18, [V(["volumetrico", 1], ["contatto magnetico", .5], ["doppia tecnologia", 2.2], ["fumo", 1.3])], "sensore allarme antifurto"],
    ["Sirena {0}", "pz", 22, 22, [V(["interna", 1], ["esterna autoalimentata", 3])], "sirena allarme"],
  ]],
  ["Sicurezza", "Antincendio", [
    ["Estintore {0}", "pz", 22, 28, [V(["a polvere 6kg", 1], ["CO2 5kg", 2], ["a schiuma 6L", 1.3])], "estintore antincendio"],
    ["Cassetta primo soccorso {0}", "pz", 22, 26, [V(["allegato 1", 1.6], ["allegato 2", 1])], "cassetta primo soccorso pronto soccorso"],
  ]],
  // ── Climatizzazione ────────────────────────────────────────────────────────
  ["Climatizzazione", "Condizionatori", [
    ["Climatizzatore {0} {1}", "pz", 22, 420, [V(["9000 BTU", 1], ["12000 BTU", 1.15], ["18000 BTU", 1.6], ["24000 BTU", 2]), V(["mono split", 1], ["dual split", 1.7])], "climatizzatore condizionatore aria"],
    ["Deumidificatore {0}", "pz", 22, 140, [V(["12 litri", 1], ["20 litri", 1.5])], "deumidificatore"],
  ]],
  ["Climatizzazione", "Ricambi", [
    ["Filtro per climatizzatore {0}", "pz", 22, 8, [V(["standard", 1], ["ai carboni attivi", 1.8])], "filtro climatizzatore ricambio"],
    ["Gas refrigerante R32 {0}", "pz", 22, 45, [V(["bombola 3kg", 1], ["bombola 9kg", 2.6])], "gas refrigerante r32"],
  ]],
  // ── Bar e ristoro ──────────────────────────────────────────────────────────
  ["Bar e ristoro", "Caffè", [
    ["Caffè in capsule {0} conf.100", "conf", 22, 21, [V("intenso", "classico", ["decaffeinato", 1.05])], "caffè capsule"],
    ["Caffè in grani {0} 1kg", "conf", 22, 13, [V(["arabica", 1.3], ["miscela bar", 1])], "caffè grani"],
    ["Zucchero in bustine conf.1000", "conf", 10, 11, [], "zucchero bustine"],
  ]],
  ["Bar e ristoro", "Bevande e snack", [
    ["Acqua minerale {0}", "conf", 22, 4.2, [V(["naturale 0.5L conf.24", 1], ["frizzante 0.5L conf.24", 1], ["naturale 1.5L conf.6", .7])], "acqua minerale bottiglie"],
    ["Biscotti monoporzione {0}", "conf", 10, 9, [V(["frollini conf.50", 1], ["integrali conf.50", 1.1])], "biscotti snack"],
    ["Bicchieri {0} conf.100", "conf", 22, 3, [V(["di carta 80ml", 1], ["compostabili 200ml", 1.8])], "bicchieri monouso"],
  ]],
  // ── Software ───────────────────────────────────────────────────────────────
  ["Software", "Licenze", [
    ["Antivirus {0} 1 anno", "anno", 22, 28, [V("1 PC", "3 PC", "5 PC")], "antivirus sicurezza licenza software"],
    ["Suite ufficio {0}", "anno", 22, 90, [V("Personal", "Business")], "suite ufficio office licenza software"],
    ["Backup cloud 1TB {0}", "anno", 22, 60, [V("1 utente", "5 utenti")], "backup cloud archiviazione licenza"],
    ["Licenza gestionale {0} {1}", "anno", 22, 180, [V(["base", 1], ["professional", 2.2], ["enterprise", 4.5]), V(["1 utente", 1], ["5 utenti", 3.8])], "gestionale licenza software"],
    ["Antivirus endpoint {0}", "anno", 22, 210, [V(["10 postazioni", 1], ["25 postazioni", 2.2], ["50 postazioni", 4])], "antivirus endpoint sicurezza licenza"],
  ]],
  // ── Servizi ────────────────────────────────────────────────────────────────
  ["Servizi", "Assistenza IT", [
    ["Assistenza tecnica {0}", "ora", 22, 45, [V(["in sede", 1], ["da remoto", .75], ["urgente entro 4 ore", 1.6], ["festiva", 2])], "assistenza tecnica intervento ora"],
    ["Installazione {0}", "intervento", 22, 60, [V(["postazione di lavoro", 1], ["stampante di rete", .7], ["rete WiFi", 2.5], ["impianto videosorveglianza", 4])], "installazione configurazione"],
    ["Canone {0}", "mese", 22, 45, [V(["backup gestito", 1], ["monitoraggio rete", 1.4], ["helpdesk", 2])], "canone servizio mensile"],
  ]],
];

/** Unità di misura che indicano servizi (non vanno in magazzino). */
export const UM_SERVIZI = new Set(["ora", "mese", "anno", "viaggio", "intervento"]);

/** Espande il catalogo: un oggetto per ogni combinazione di varianti, senza doppioni. */
export function prodottiCatalogo() {
  const visti = new Set(), out = [];
  for (const [classe, sottoclasse, voci] of CATALOGO) {
    for (const [modello, um, iva, base, assi, kw] of voci) {
      let combinazioni = [{ etichette: [], fattore: 1 }];
      for (const asse of assi) {
        combinazioni = combinazioni.flatMap((c) => asse.map((v) => {
          const [etichetta, f] = Array.isArray(v) ? v : [v, 1];
          return { etichette: [...c.etichette, etichetta], fattore: c.fattore * f };
        }));
      }
      for (const c of combinazioni) {
        const descrizione = modello.replace(/\{(\d)\}/g, (_, i) => c.etichette[i] ?? "").replace(/\s+/g, " ").trim();
        const chiave = descrizione.toLowerCase();
        if (visti.has(chiave)) continue;
        visti.add(chiave);
        out.push({ classe, sottoclasse, descrizione, um, iva, acquisto: Math.round(base * c.fattore * 100) / 100,
          paroleChiave: [kw, classe.toLowerCase(), sottoclasse.toLowerCase(), ...c.etichette.map((e) => e.toLowerCase())].join(", ") });
      }
    }
  }
  return out;
}
