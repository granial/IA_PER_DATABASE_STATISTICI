/*
 * Assistente Gestionale — widget incorporabile, senza dipendenze.
 *
 * Uso:
 *   <script src="assistente.js"></script>
 *   <script>AssistenteGestionale.init({ nome: "Il mio gestionale", guide: [...], conoscenze: [...] });</script>
 *
 * Cosa fa:
 *   1. legge la struttura della schermata (menu, pulsanti, campi) — solo le etichette, mai i valori inseriti;
 *   2. mostra una finestrella di dialogo in basso a destra;
 *   3. alla domanda "come faccio…" evidenzia uno alla volta gli elementi da cliccare;
 *   4. alle domande fiscali risponde con le schede di conoscenza configurate (con fonte);
 *   5. se è configurato un `endpoint`, passa la domanda a un server con un modello linguistico.
 */
(function () {
  "use strict";
  if (window.AssistenteGestionale) return;

  var CLICCABILI = [
    "a[href]", "button", "[role='button']", "[role='menuitem']", "[role='tab']", "[role='link']",
    "input:not([type='hidden'])", "select", "textarea", "summary", "[data-ag]"
  ].join(",");

  var STOP = new Set((
    "il lo la i gli le l un uno una un di a da in con su per tra fra e ed o ma che chi come cosa cos dove " +
    "quando quale quali quanto posso devo puoi si mi ti ci vi del dello della dei degli delle al allo alla " +
    "ai agli alle dal dalla dai nel nella nei sul sulla e sono faccio fare fa voglio vorrei vuoi puo mio mia " +
    "miei mie questo questa quello quella non piu anche ecco mai dimmi spiegami aiutami serve bisogna"
  ).split(" "));

  var stato = {
    opzioni: null, root: null, el: {}, mappa: new Map(), ids: new WeakMap(), prossimoId: 1,
    sinonimi: new Map(), tour: null
  };

  /* ---------- testo: normalizzazione e confronto ---------- */

  function normalizza(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim();
  }

  // Radice molto semplice per l'italiano: "fattura"/"fatture" -> "fattur", "registrare" -> "registr".
  function radice(t) {
    if (t.length > 6) t = t.replace(/(ando|endo|are|ere|ire|ato|ata|ati|ate)$/, "");
    if (t.length > 3) t = t.replace(/[aeiou]$/, "");
    return t;
  }

  function parole(s) {
    return normalizza(s).split(" ").filter(function (t) { return t.length > 1 && !STOP.has(t); }).map(radice);
  }

  function preparaSinonimi(diz) {
    stato.sinonimi = new Map();
    Object.keys(diz || {}).forEach(function (k) {
      var gruppo = [k].concat(diz[k]).map(function (w) { return parole(w).join(" "); }).filter(Boolean);
      gruppo.forEach(function (r) {
        var altri = stato.sinonimi.get(r) || [];
        gruppo.forEach(function (x) { if (x !== r && altri.indexOf(x) < 0) altri.push(x); });
        stato.sinonimi.set(r, altri);
      });
    });
  }

  function corrisponde(q, bersaglio) {
    var alternative = [q].concat(stato.sinonimi.get(q) || []);
    var meglio = 0;
    for (var i = 0; i < alternative.length; i++) {
      var pezzi = alternative[i].split(" ");
      // La parola esatta vale 1, un sinonimo 0.9: a parità vince chi usa le stesse parole dell'utente.
      if (pezzi.every(function (p) { return bersaglio.has(p); })) { meglio = Math.max(meglio, i === 0 ? 1 : 0.9); continue; }
      var a = pezzi[0];
      if (a.length >= 4) bersaglio.forEach(function (t) {
        if (t.length >= 4 && (t.indexOf(a) === 0 || a.indexOf(t) === 0)) meglio = Math.max(meglio, 0.5);
      });
    }
    return meglio;
  }

  // Quota delle parole della domanda ritrovate nel testo (0..1).
  function punteggio(radiciDomanda, testo) {
    var bersaglio = new Set(parole(testo));
    if (!bersaglio.size || !radiciDomanda.length) return 0;
    var punti = 0;
    radiciDomanda.forEach(function (q) { punti += corrisponde(q, bersaglio); });
    return punti / radiciDomanda.length;
  }

  /* ---------- lettura della schermata ---------- */

  function pulisci(s) { return String(s || "").replace(/\s+/g, " ").trim().slice(0, 80); }

  function testoSenzaCampi(nodo) {
    var copia = nodo.cloneNode(true);
    copia.querySelectorAll("input,select,textarea,option").forEach(function (x) { x.remove(); });
    return copia.textContent;
  }

  function etichettaDi(el) {
    if (el.dataset && el.dataset.agEtichetta) return pulisci(el.dataset.agEtichetta);
    var aria = el.getAttribute("aria-label");
    if (aria) return pulisci(aria);
    var lb = el.getAttribute("aria-labelledby");
    if (lb) {
      var t = lb.split(/\s+/).map(function (id) {
        var n = document.getElementById(id); return n ? n.textContent : "";
      }).join(" ");
      if (pulisci(t)) return pulisci(t);
    }
    var tag = el.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
      if (el.labels && el.labels[0]) return pulisci(testoSenzaCampi(el.labels[0]));
      if (el.type === "submit" || el.type === "button") return pulisci(el.value);
      return pulisci(el.placeholder || el.title || el.name); // mai el.value: è un dato dell'utente
    }
    var img = el.querySelector && el.querySelector("img[alt]");
    return pulisci(el.textContent) || pulisci(el.title) || pulisci(img && img.alt);
  }

  function tipoDi(el) {
    var ruolo = el.getAttribute("role");
    if (ruolo === "menuitem") return "voce di menu";
    if (ruolo === "tab") return "scheda";
    var tag = el.tagName;
    if (tag === "A") return "link";
    if (tag === "SUMMARY") return "sezione";
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
      return (el.type === "submit" || el.type === "button") ? "pulsante" : "campo";
    }
    return "pulsante";
  }

  function visibile(el) {
    if (!el || !el.isConnected || !el.getClientRects().length) return false;
    var st = getComputedStyle(el);
    return st.visibility !== "hidden" && st.display !== "none";
  }

  // Elementi da cliccare prima per rendere visibile `el` (dal più esterno al più interno):
  // voci di menu che contengono la sottovoce, <details>, aria-controls, link "#id" che aprono una vista.
  function percorsoDi(el, profondita) {
    profondita = profondita || 0;
    var catena = [];
    var nodo = el.parentElement;
    function aggiungi(t) { if (t && t !== el && !t.contains(el)) catena.push(t); }
    while (nodo && nodo !== document.body) {
      var esplicito = nodo.getAttribute("data-ag-genitore");
      if (esplicito) aggiungi(document.querySelector(esplicito));
      if (nodo.tagName === "LI") {
        aggiungi(nodo.querySelector(":scope > button, :scope > a, :scope > [role='menuitem'], :scope > [role='button'], :scope > summary"));
      }
      if (nodo.tagName === "DETAILS") aggiungi(nodo.querySelector(":scope > summary"));
      if (nodo.id) {
        var id = CSS.escape(nodo.id);
        aggiungi(document.querySelector("[aria-controls~='" + id + "']"));
        var link = profondita < 3 && document.querySelector("a[href='#" + id + "']");
        if (link && !nodo.contains(link)) {
          aggiungi(link);
          catena = catena.concat(percorsoDi(link, profondita + 1).reverse());
          break;
        }
      }
      nodo = nodo.parentElement;
    }
    var visti = new Set(), esito = [];
    catena.reverse().forEach(function (t) { if (!visti.has(t)) { visti.add(t); esito.push(t); } });
    return esito;
  }

  function idDi(el) {
    var id = stato.ids.get(el);
    if (!id) { id = "e" + (stato.prossimoId++); stato.ids.set(el, id); }
    stato.mappa.set(id, el);
    return id;
  }

  function scansiona() {
    var o = stato.opzioni, esito = [];
    stato.mappa = new Map();
    var nodi = document.querySelectorAll(CLICCABILI);
    for (var i = 0; i < nodi.length && esito.length < (o.massimoElementi || 500); i++) {
      var el = nodi[i];
      if (el.closest("[data-ag-escludi]")) continue;
      if (o.escludiTabelle !== false && el.closest("tbody")) continue; // righe di dati: possono contenere nomi
      var etichetta = etichettaDi(el);
      if (!etichetta) continue;
      esito.push({
        id: idDi(el), etichetta: etichetta, tipo: tipoDi(el), visibile: visibile(el),
        percorso: percorsoDi(el).map(etichettaDi).filter(Boolean)
      });
    }
    return esito;
  }

  function trovaPerTesto(testo, selettore) {
    if (selettore) return document.querySelector(selettore);
    var cercato = normalizza(testo), uguali = [], simili = [];
    document.querySelectorAll(CLICCABILI).forEach(function (el) {
      if (el.closest("[data-ag-escludi]")) return;
      var e = normalizza(etichettaDi(el));
      if (e === cercato) uguali.push(el);
      else if (e.indexOf(cercato) === 0) simili.push(el);
    });
    var tutti = uguali.concat(simili);
    return tutti.filter(visibile)[0] || tutti[0] || null;
  }

  /* ---------- tour: evidenziare gli elementi da cliccare ---------- */

  function passoDaElemento(el, spiegazione) {
    var etichetta = etichettaDi(el);
    return {
      etichetta: etichetta, spiegazione: spiegazione,
      trova: function () { return el.isConnected ? el : trovaPerTesto(etichetta); }
    };
  }

  function passiConPercorso(elementi, spiegazioni) {
    var visti = new Set(), passi = [];
    elementi.forEach(function (el, i) {
      percorsoDi(el).concat([el]).forEach(function (x) {
        if (visti.has(x)) return;
        visti.add(x);
        passi.push(passoDaElemento(x, x === el ? (spiegazioni && spiegazioni[i]) : null));
      });
    });
    return passi;
  }

  // Un passo intermedio è già fatto se il menu è già aperto o la vista è già quella giusta.
  function giaFatto(el) {
    if (el.getAttribute("aria-expanded") === "true") return true;
    if (el.tagName === "SUMMARY" && el.parentElement.open) return true;
    var h = el.tagName === "A" && el.getAttribute("href");
    return !!(h && h.length > 1 && h.charAt(0) === "#" && location.hash === h);
  }

  function avviaTour(passi) {
    fermaTour();
    if (!passi || !passi.length) return;
    stato.tour = { passi: passi, indice: 0, inizio: Date.now(), elemento: null };
    stato.tour.timer = setInterval(aggiornaTour, 120);
    aggiornaTour();
  }

  function fermaTour() {
    if (stato.tour) clearInterval(stato.tour.timer);
    stato.tour = null;
    stato.el.evidenzia.hidden = true;
    stato.el.fumetto.hidden = true;
  }

  function avanti() {
    var t = stato.tour;
    if (!t) return;
    if (t.indice >= t.passi.length - 1) {
      var ultimo = t.passi[t.indice].etichetta;
      fermaTour();
      aggiungiMessaggio("assistente", "Fatto: sei su «" + ultimo + "».");
      return;
    }
    t.indice++; t.inizio = Date.now(); t.elemento = null;
    aggiornaTour();
  }

  function aggiornaTour() {
    var t = stato.tour;
    if (!t) return;
    var p = t.passi[t.indice], el = p.trova(), ultimo = t.indice === t.passi.length - 1;
    if (el && visibile(el)) {
      if (!ultimo && giaFatto(el)) { avanti(); return; }
      if (t.elemento !== el) {
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
        t.elemento = el;
      }
      var testo = (p.spiegazione || (ultimo ? "Ecco «" + p.etichetta + "»." : "Clicca su «" + p.etichetta + "»."));
      mostraFumetto(el.getBoundingClientRect(), "Passo " + (t.indice + 1) + " di " + t.passi.length, testo, ultimo);
    } else {
      t.elemento = null;
      var attesa = Date.now() - t.inizio > 4000;
      mostraFumetto(null, "Passo " + (t.indice + 1) + " di " + t.passi.length,
        attesa ? "Non trovo «" + p.etichetta + "» in questa schermata: forse è in un'altra pagina."
               : "Cerco «" + p.etichetta + "»…", ultimo);
    }
  }

  function mostraFumetto(r, titolo, testo, ultimo) {
    var ev = stato.el.evidenzia, fu = stato.el.fumetto, m = 4;
    if (r) {
      ev.hidden = false;
      ev.style.left = (r.left - m) + "px"; ev.style.top = (r.top - m) + "px";
      ev.style.width = (r.width + 2 * m) + "px"; ev.style.height = (r.height + 2 * m) + "px";
    } else {
      ev.hidden = true;
    }
    fu.hidden = false;
    fu.querySelector(".ag-f-titolo").textContent = titolo;
    fu.querySelector(".ag-f-testo").textContent = testo;
    fu.querySelector(".ag-salta").textContent = ultimo ? "Fine" : "Salta";
    var w = fu.offsetWidth || 260, h = fu.offsetHeight || 90, x, y;
    if (!r) { x = (innerWidth - w) / 2; y = innerHeight / 3; }
    else if (r.right + 14 + w < innerWidth) { x = r.right + 14; y = r.top; }
    else { x = r.left; y = r.bottom + 14 + h < innerHeight ? r.bottom + 14 : r.top - h - 14; }
    fu.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + "px";
    fu.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + "px";
  }

  /* ---------- risposte ---------- */

  function cercaLocale(domanda, struttura) {
    var o = stato.opzioni, q = parole(domanda);
    function migliore(lista, testoDi) {
      var top = null;
      lista.forEach(function (x) {
        var s = punteggio(q, testoDi(x));
        if (s >= 0.5 && (!top || s > top.s)) top = { x: x, s: s };
      });
      return top;
    }
    var guida = migliore(o.guide || [], function (g) {
      return [g.titolo].concat(g.parole_chiave || [], g.domande || []).join(" ");
    });
    var elemento = migliore(struttura, function (e) { return e.etichetta + " " + e.percorso.join(" "); });
    var scheda = migliore(o.conoscenze || [], function (c) {
      return [c.titolo].concat(c.parole_chiave || []).join(" ");
    });
    return { guida: guida, elemento: elemento, scheda: scheda };
  }

  function rispostaLocale(r) {
    // A parità di punteggio vince la scheda: "cos'è una nota di credito" vuole una spiegazione, non un tour.
    var trovato = false, sogliaScheda = r.scheda ? r.scheda.s : 0;
    if (r.guida && r.guida.s > sogliaScheda) {
      var g = r.guida.x, passi = (g.passi || []).map(function (p) {
        return {
          etichetta: p.testo, spiegazione: p.spiegazione,
          trova: function () { return trovaPerTesto(p.testo, p.selettore); }
        };
      });
      var elenco = (g.passi || []).map(function (p, i) { return (i + 1) + ". " + p.testo; }).join("\n");
      aggiungiMessaggio("assistente", g.titolo + "\n" + (g.spiegazione ? g.spiegazione + "\n" : "") + elenco,
        { passi: passi });
      avviaTour(passi);
      trovato = true;
    } else if (r.elemento && r.elemento.s > sogliaScheda) {
      var el = stato.mappa.get(r.elemento.x.id), passiEl = passiConPercorso([el]);
      var strada = passiEl.map(function (p) { return p.etichetta; }).join(" › ");
      aggiungiMessaggio("assistente", "Ho trovato «" + r.elemento.x.etichetta + "».\nStrada: " + strada, { passi: passiEl });
      avviaTour(passiEl);
      trovato = true;
    }
    // Con un tour già mostrato, la scheda si aggiunge solo se è davvero pertinente.
    if (r.scheda && (!trovato || r.scheda.s >= 0.66)) {
      var c = r.scheda.x;
      aggiungiMessaggio("assistente", c.titolo + "\n" + c.testo, {
        fonti: c.fonte ? [c.fonte] : [], nota: c.stato || null
      });
      trovato = true;
    }
    if (!trovato) {
      aggiungiMessaggio("assistente", "Non ho trovato niente su questo. Prova con altre parole, oppure scegli uno di questi:", {
        proposte: (stato.opzioni.guide || []).slice(0, 4).map(function (g) { return g.titolo; })
      });
    }
  }

  function chiediServer(domanda, struttura) {
    var o = stato.opzioni;
    var corpo = {
      domanda: domanda,
      gestionale: o.nome || "",
      schermata: struttura,
      guide: (o.guide || []).map(function (g) {
        return { titolo: g.titolo, passi: (g.passi || []).map(function (p) { return p.testo; }) };
      }),
      conoscenze: o.conoscenze || []
    };
    return fetch(o.endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo)
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  function rispostaServer(r) {
    var elementi = [], spiegazioni = [];
    (r.passi || []).forEach(function (p) {
      var el = stato.mappa.get(p.id);
      if (el) { elementi.push(el); spiegazioni.push(p.spiegazione); }
    });
    var passi = passiConPercorso(elementi, spiegazioni);
    aggiungiMessaggio("assistente", r.risposta || "", {
      passi: passi, fonti: r.fonti || [],
      nota: r.verifica_professionista ? "Per il tuo caso specifico conviene una conferma dal commercialista." : null
    });
    if (passi.length) avviaTour(passi);
  }

  function chiedi(domanda) {
    domanda = String(domanda || "").trim();
    if (!domanda) return;
    apri();
    aggiungiMessaggio("utente", domanda);
    var struttura = scansiona();
    var locale = cercaLocale(domanda, struttura);
    if (!stato.opzioni.endpoint) { rispostaLocale(locale); return; }
    var attesa = aggiungiMessaggio("assistente", "Ci penso…");
    chiediServer(domanda, struttura).then(function (r) {
      attesa.remove(); rispostaServer(r);
    }).catch(function () {
      attesa.remove(); rispostaLocale(locale);
    });
  }

  /* ---------- interfaccia ---------- */

  var CSS_WIDGET = [
    ":host{all:initial}",
    "*{box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}",
    ".ag-apri{position:fixed;right:20px;bottom:20px;width:56px;height:56px;border-radius:50%;border:0;",
    "background:var(--ag-colore);color:#fff;font-size:26px;font-weight:700;cursor:pointer;",
    "box-shadow:0 6px 20px rgba(0,0,0,.25);z-index:3}",
    ".ag-pannello{position:fixed;right:20px;bottom:88px;width:min(360px,calc(100vw - 32px));height:min(520px,calc(100vh - 120px));",
    "background:#fff;color:#1f2937;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;z-index:3}",
    ".ag-pannello[hidden]{display:none}",
    ".ag-testa{background:var(--ag-colore);color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;font-size:15px}",
    ".ag-testa button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1}",
    ".ag-messaggi{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f8fafc}",
    ".ag-msg{max-width:88%;padding:8px 11px;border-radius:12px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word}",
    ".ag-msg.utente{align-self:flex-end;background:var(--ag-colore);color:#fff;border-bottom-right-radius:4px}",
    ".ag-msg.assistente{align-self:flex-start;background:#fff;border:1px solid #e2e8f0;border-bottom-left-radius:4px}",
    ".ag-extra{margin-top:6px;display:flex;flex-wrap:wrap;gap:6px}",
    ".ag-extra button{border:1px solid var(--ag-colore);background:#fff;color:var(--ag-colore);border-radius:999px;padding:4px 10px;font-size:13px;cursor:pointer}",
    ".ag-fonte{display:block;margin-top:6px;font-size:12px;color:#64748b}",
    ".ag-nota{display:block;margin-top:4px;font-size:12px;color:#b45309}",
    ".ag-form{display:flex;gap:6px;padding:10px;border-top:1px solid #e2e8f0;background:#fff}",
    ".ag-form input{flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:9px 10px;font-size:14px;color:#1f2937}",
    ".ag-form button{border:0;background:var(--ag-colore);color:#fff;border-radius:8px;padding:0 14px;font-size:14px;cursor:pointer}",
    ".ag-evidenzia{position:fixed;border:3px solid var(--ag-colore);border-radius:8px;pointer-events:none;z-index:1;",
    "box-shadow:0 0 0 9999px rgba(15,23,42,.35);transition:all .15s ease}",
    ".ag-fumetto{position:fixed;width:260px;background:#fff;color:#1f2937;border-radius:10px;padding:10px 12px;",
    "box-shadow:0 8px 28px rgba(0,0,0,.3);z-index:2;font-size:14px;line-height:1.4}",
    ".ag-f-titolo{font-size:12px;color:#64748b;margin-bottom:2px}",
    ".ag-f-bottoni{display:flex;justify-content:flex-end;gap:6px;margin-top:8px}",
    ".ag-f-bottoni button{border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:3px 9px;font-size:13px;cursor:pointer;color:#1f2937}",
    "[hidden]{display:none!important}"
  ].join("");

  var HTML_WIDGET =
    '<div class="ag-evidenzia" hidden></div>' +
    '<div class="ag-fumetto" hidden role="status"><div class="ag-f-titolo"></div><div class="ag-f-testo"></div>' +
    '<div class="ag-f-bottoni"><button type="button" class="ag-salta">Salta</button><button type="button" class="ag-esci">Esci</button></div></div>' +
    '<section class="ag-pannello" hidden role="dialog" aria-label="Assistente">' +
    '<div class="ag-testa"><strong class="ag-titolo">Assistente</strong><button type="button" class="ag-chiudi" aria-label="Chiudi">×</button></div>' +
    '<div class="ag-messaggi" aria-live="polite"></div>' +
    '<form class="ag-form"><input type="text" autocomplete="off" placeholder="Chiedimi come fare qualcosa…" aria-label="Domanda">' +
    '<button type="submit">Invia</button></form></section>' +
    '<button type="button" class="ag-apri" aria-label="Apri l\'assistente">?</button>';

  function aggiungiMessaggio(autore, testo, extra) {
    var m = document.createElement("div");
    m.className = "ag-msg " + autore;
    m.textContent = testo;
    extra = extra || {};
    if (extra.fonti && extra.fonti.length) {
      var f = document.createElement("span"); f.className = "ag-fonte";
      f.textContent = "Fonte: " + extra.fonti.join("; "); m.appendChild(f);
    }
    if (extra.nota) {
      var n = document.createElement("span"); n.className = "ag-nota"; n.textContent = extra.nota; m.appendChild(n);
    }
    var bottoni = [];
    if (extra.passi && extra.passi.length) {
      bottoni.push(["Mostrami di nuovo dove cliccare", function () { avviaTour(extra.passi); }]);
    }
    (extra.proposte || []).forEach(function (p) { bottoni.push([p, function () { chiedi(p); }]); });
    if (bottoni.length) {
      var box = document.createElement("div"); box.className = "ag-extra";
      bottoni.forEach(function (b) {
        var btn = document.createElement("button"); btn.type = "button"; btn.textContent = b[0];
        btn.addEventListener("click", b[1]); box.appendChild(btn);
      });
      m.appendChild(box);
    }
    stato.el.messaggi.appendChild(m);
    stato.el.messaggi.scrollTop = stato.el.messaggi.scrollHeight;
    return m;
  }

  function apri() {
    var e = stato.el;
    if (!e.pannello.hidden) return;
    e.pannello.hidden = false;
    if (!e.messaggi.childElementCount) {
      aggiungiMessaggio("assistente",
        "Ciao! Chiedimi come fare qualcosa" + (stato.opzioni.nome ? " in " + stato.opzioni.nome : "") +
        " oppure una domanda su IVA e fatture. Ti mostro io dove cliccare.",
        { proposte: (stato.opzioni.guide || []).slice(0, 3).map(function (g) { return g.titolo; }) });
    }
    e.input.focus();
  }

  function init(opzioni) {
    if (stato.root) return;
    stato.opzioni = opzioni || {};
    preparaSinonimi(stato.opzioni.sinonimi);
    var host = document.createElement("div");
    host.setAttribute("data-ag-escludi", "");
    host.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483000";
    var root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<style>" + CSS_WIDGET + "</style>" + HTML_WIDGET;
    host.style.setProperty("--ag-colore", stato.opzioni.colore || "#2563eb");
    document.body.appendChild(host);
    stato.root = root;
    var q = function (s) { return root.querySelector(s); };
    stato.el = {
      pannello: q(".ag-pannello"), messaggi: q(".ag-messaggi"), input: q(".ag-form input"),
      evidenzia: q(".ag-evidenzia"), fumetto: q(".ag-fumetto")
    };
    if (stato.opzioni.titolo) q(".ag-titolo").textContent = stato.opzioni.titolo;
    q(".ag-apri").addEventListener("click", function () {
      if (stato.el.pannello.hidden) apri(); else stato.el.pannello.hidden = true;
    });
    q(".ag-chiudi").addEventListener("click", function () { stato.el.pannello.hidden = true; fermaTour(); });
    q(".ag-form").addEventListener("submit", function (e) {
      e.preventDefault(); var v = stato.el.input.value; stato.el.input.value = ""; chiedi(v);
    });
    q(".ag-salta").addEventListener("click", avanti);
    q(".ag-esci").addEventListener("click", fermaTour);
    // Quando l'utente clicca l'elemento evidenziato si passa al passo successivo.
    document.addEventListener("click", function (e) {
      var t = stato.tour;
      if (t && t.elemento && (t.elemento === e.target || t.elemento.contains(e.target))) {
        var indice = t.indice;
        // Il controllo periodico può aver già fatto avanzare il passo (menu aperto): non avanzare due volte.
        setTimeout(function () { if (stato.tour === t && t.indice === indice) avanti(); }, 60);
      }
    }, true);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && stato.tour) fermaTour(); });
  }

  window.AssistenteGestionale = {
    init: init,
    chiedi: chiedi,
    scansiona: function () { return scansiona(); },
    fermaTour: fermaTour,
    _interno: { parole: parole, punteggio: punteggio, percorsoDi: percorsoDi }
  };
})();
