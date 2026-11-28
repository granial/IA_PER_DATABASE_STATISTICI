// Gestionale — frontend. Menu e sezioni arrivano dal server (/api/menu, /api/entita/:nome):
// per aggiungere una sezione basta il registro in server/entita.mjs.

const ICONE = {
  home: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z",
  star: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  headset: "M12 1c-4.97 0-9 4.03-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h3c1.66 0 3-1.34 3-3v-7c0-4.97-4.03-9-9-9z",
  people: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  book: "M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z",
  calendar: "M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z",
  contract: "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z",
  store: "M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z",
  basket: "M17.21 9l-4.38-6.56c-.19-.28-.51-.42-.83-.42-.32 0-.64.14-.83.43L6.79 9H2c-.55 0-1 .45-1 1 0 .09.01.18.04.27l2.54 9.27c.23.84 1 1.46 1.92 1.46h13c.92 0 1.69-.62 1.93-1.46l2.54-9.27L23 10c0-.55-.45-1-1-1h-4.79zM9 9l3-4.4L15 9H9zm3 8c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z",
  receipt: "M18 17H6v-2h12v2zm0-4H6v-2h12v2zm0-4H6V7h12v2zM3 22l1.5-1.5L6 22l1.5-1.5L9 22l1.5-1.5L12 22l1.5-1.5L15 22l1.5-1.5L18 22l1.5-1.5L21 22V2l-1.5 1.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2 4.5 3.5 3 2v20z",
  ledger: "M19 5v14H5V5h14m1.1-2H3.9c-.5 0-.9.4-.9.9v16.2c0 .4.4.9.9.9h16.2c.4 0 .9-.5.9-.9V3.9c0-.5-.5-.9-.9-.9zM11 7h6v2h-6V7zm0 4h6v2h-6v-2zm0 4h6v2h-6zM7 7h2v2H7zm0 4h2v2H7zm0 4h2v2H7z",
  clock: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
  support: "M12 1c-4.97 0-9 4.03-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h4v1h-7v2h6c1.66 0 3-1.34 3-3V10c0-4.97-4.03-9-9-9z",
  trend: "M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z",
  swap: "M16 17.01V10h-2v7.01h-3L15 21l4-3.99h-3zM9 3L5 6.99h3V14h2V6.99h3L9 3z",
  menu: "M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z",
  search: "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  close: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  chevron: "M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z",
  sparkle: "M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z",
  send: "M2.01 21L23 12 2.01 3 2 10l15 2-15 2z",
  logo: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z",
  download: "M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z",
  upload: "M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z",
  tag: "M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16z",
  tema: "M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm1-17.93c3.94.49 7 3.85 7 7.93s-3.05 7.44-7 7.93V4.07z",
  espandi: "M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z",
};
const ico = (n, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ICONE[n] || ICONE.book}"/></svg>`;
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage non disponibile */ } };
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

// ── Formattazione ──────────────────────────────────────────────────────────────
// useGrouping "always": in italiano altrimenti 4 cifre restano senza punto ("7677,15")
const euro = (n) => Number(n).toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" });
const numero = (n) => Number(n).toLocaleString("it-IT", { useGrouping: "always", maximumFractionDigits: 2 });
const isoLocale = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dataIt = (s) => { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : s; };
const COLORI = [
  [/annull|scadut|rifiutat|disdett|esaurit|errore|scartat|urgente|3° sollecito|fuori garanzia/i, "var(--ko)"],
  [/in corso|in scadenza|sotto scorta|da pagare|da incassare|^alta$|lavorazione|2° sollecito|da evadere|parzial|da fatturare|scarico|sospes/i, "var(--warn)"],
  [/attesa del cliente|proforma|conto visione|in attesa/i, "var(--viola)"],
  [/^chiuso$|^chiusa$|bozza|^bassa$|nessun effetto|da pianificare|fornitore/i, "var(--neutro)"],
  [/complet|pagat|incassat|^attiv|accettat|^evaso$|risolt|consegnat|^disponibile$|in garanzia|trasmess|inviat|carico|fatturato|emess|ricevut|spedit|approv|^vendite$/i, "var(--ok)"],
];
const PALETTE = ["var(--info)", "var(--viola)", "#0ea5e9", "#14b8a6", "#ec4899", "#f97316", "var(--ok)"];
function coloreBadge(t) {
  for (const [re, c] of COLORI) if (re.test(t)) return c;
  let h = 0; for (const ch of String(t)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
function cella(v, tipo, col) {
  if (v === null || v === undefined || v === "") return { html: '<span style="color:var(--testo-3)">—</span>', cls: "" };
  switch (tipo) {
    case "euro": return { html: euro(v), cls: "n" + (Number(v) < 0 ? " neg" : "") };
    case "num": return { html: numero(v), cls: "n" };
    case "perc": return { html: numero(v) + " %", cls: "n" };
    case "data": return { html: dataIt(v), cls: "" };
    case "bool": { const si = Number(v) === 1; return { html: `<span class="badge" style="--c:${si ? "var(--ok)" : "var(--neutro)"}">${si ? "Sì" : "No"}</span>`, cls: "" }; }
    case "badge": return { html: `<span class="badge" style="--c:${coloreBadge(v)}">${esc(v)}</span>`, cls: "" };
    case "codice": return { html: `<span class="codice">${esc(v)}</span>`, cls: "" };
    default:
      if (col === "Mese" && /^\d{4}-\d{2}$/.test(v)) return { html: `${MESI[Number(v.slice(5)) - 1]} ${v.slice(0, 4)}`, cls: "" };
      if (typeof v === "number") return { html: numero(v), cls: "n" };
      return { html: esc(v), cls: "" };
  }
}

// ── Stato ──────────────────────────────────────────────────────────────────────
const S = {
  menu: [], indice: {},
  preferiti: new Set(leggi("ag_preferiti", [])),
  aperti: new Set(leggi("ag_gruppi_aperti", ["anagrafiche"])),
  sezione: null,           // { chiave, label, gruppo }
  ultimaDomanda: null,
};
const shell = $("#shell");
const salvaPreferiti = () => scrivi("ag_preferiti", [...S.preferiti]);

// ── Avvio ──────────────────────────────────────────────────────────────────────
async function avvia() {
  applicaTema(leggi("ag_tema", "auto"));
  if (innerWidth <= 1080) shell.classList.add("chat-chiusa");
  montaChat();
  try {
    S.menu = await (await fetch("/api/menu")).json();
  } catch {
    $("#contenuto").innerHTML = `<div class="vuoto errore">Server non raggiungibile. Controlla che sia avviato sul PC.</div>`;
    return;
  }
  for (const m of S.menu) {
    if (m.voci) for (const v of m.voci) S.indice[v.entita ? "e/" + v.entita : "p/" + v.pagina] = { label: v.label, gruppo: m.label, gruppoId: m.id, icona: m.icona };
    else S.indice["p/" + m.pagina] = { label: m.label, gruppo: null, gruppoId: m.id, icona: m.icona };
  }
  disegnaMenu();
  addEventListener("hashchange", instrada);
  instrada();

  $("#menu-filtro").addEventListener("input", (e) => disegnaMenu(e.target.value));
  $("#btn-hamburger").onclick = () => menuMobile(!$("#sidebar").classList.contains("aperta"));
  $("#btn-chat").onclick = () => alternaChat();
  $("#fab-chat").onclick = () => alternaChat(true);
  $("#btn-tema").onclick = () => { const t = { auto: "light", light: "dark", dark: "auto" }[leggi("ag_tema", "auto")]; scrivi("ag_tema", t); applicaTema(t); };
  $("#btn-preferito").onclick = alternaPreferito;
  $("#velo").onclick = chiudiDettaglio;
  // menu mobile: si chiude toccando fuori
  document.addEventListener("click", (e) => {
    if (document.body.classList.contains("menu-aperto") && !e.target.closest("#sidebar, #btn-hamburger")) {
      e.preventDefault(); e.stopPropagation(); menuMobile(false);
    }
  }, true);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { chiudiDettaglio(); menuMobile(false); }
    if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); $("#cerca-sezione")?.focus(); }
  });
}
function menuMobile(apri) {
  $("#sidebar").classList.toggle("aperta", apri);
  document.body.classList.toggle("menu-aperto", apri);
}
function applicaTema(t) {
  if (t === "auto") document.documentElement.removeAttribute("data-tema"); else document.documentElement.setAttribute("data-tema", t);
  $("#btn-tema").title = { auto: "Tema: automatico", light: "Tema: chiaro", dark: "Tema: scuro" }[t];
}

// ── Menu ───────────────────────────────────────────────────────────────────────
function disegnaMenu(filtro = "") {
  const f = filtro.trim().toLowerCase();
  const chiave = location.hash.replace(/^#\/?/, "") || "p/home";
  let html = "";
  for (const m of S.menu) {
    if (!m.voci) {
      if (f && !m.label.toLowerCase().includes(f)) continue;
      const k = "p/" + m.pagina;
      html += `<a class="voce${m.evidenza ? " evidenza" : ""}${k === chiave && !m.evidenza ? " attiva" : ""}" href="#/${k}">${ico(m.icona)}<span>${esc(m.label)}</span></a>`;
      continue;
    }
    const voci = m.voci.filter((v) => !f || v.label.toLowerCase().includes(f) || m.label.toLowerCase().includes(f));
    if (!voci.length) continue;
    const aperto = f || S.aperti.has(m.id);
    html += `<div class="gruppo${aperto ? " aperto" : ""}" data-gruppo="${m.id}">
      <button class="gruppo-titolo" type="button" aria-expanded="${!!aperto}">${ico(m.icona, "ico")}<span>${esc(m.label)}</span>${ico("chevron", "freccia")}</button>
      <div class="sottovoci">${voci.map((v) => { const k = v.entita ? "e/" + v.entita : "p/" + v.pagina;
        return `<a href="#/${k}" class="${k === chiave ? "attiva" : ""}">${esc(v.label)}</a>`; }).join("")}</div></div>`;
  }
  $("#menu").innerHTML = html || `<div class="menu-vuoto">Nessuna voce per «${esc(filtro)}»</div>`;
  $("#menu").querySelectorAll(".gruppo-titolo").forEach((b) => b.onclick = () => {
    const g = b.parentElement, id = g.dataset.gruppo;
    g.classList.toggle("aperto");
    b.setAttribute("aria-expanded", g.classList.contains("aperto"));
    if (g.classList.contains("aperto")) S.aperti.add(id); else S.aperti.delete(id);
    scrivi("ag_gruppi_aperti", [...S.aperti]);
  });
}

// ── Router ─────────────────────────────────────────────────────────────────────
function instrada() {
  const chiave = location.hash.replace(/^#\/?/, "") || "p/home";
  const info = S.indice[chiave];
  if (!info) { location.hash = "#/p/home"; return; }
  if (info.gruppoId && !S.aperti.has(info.gruppoId) && info.gruppo) { S.aperti.add(info.gruppoId); scrivi("ag_gruppi_aperti", [...S.aperti]); }
  S.sezione = { chiave, ...info };
  disegnaMenu($("#menu-filtro").value);
  chiudiDettaglio();
  menuMobile(false);
  $("#briciole").textContent = info.gruppo || "Gestionale";
  $("#titolo").textContent = info.label;
  document.title = `${info.label} · Gestionale`;
  $("#btn-preferito").classList.toggle("on", S.preferiti.has(chiave));
  $("#btn-preferito").style.display = chiave.startsWith("e/") ? "" : "none";
  shell.classList.remove("chat-piena");
  const [tipo, nome] = chiave.split("/");
  if (tipo === "e") return paginaEntita(nome);
  ({ home: paginaHome, preferiti: paginaPreferiti, assistente: paginaAssistente, importa: paginaImporta }[nome] || paginaHome)();
}

// ── Pagina sezione (elenco) ────────────────────────────────────────────────────
async function paginaEntita(nome) {
  const c = $("#contenuto");
  c.innerHTML = `<div class="intestazione">
      <div class="descr" id="descr" hidden></div>
      <label class="cerca">${ico("search")}<input id="cerca-sezione" type="search" placeholder="Cerca… (premi / )" autocomplete="off"></label>
      <span id="azioni-sezione" style="display:flex;gap:8px;flex-wrap:wrap"></span>
      <span class="conteggio" id="conteggio"></span>
    </div><div id="risultati"><div class="carica"><span class="spinner"></span> Caricamento…</div></div>`;
  const stato = { q: "", pagina: 1, ultimo: null };
  let timer = null;
  $("#cerca-sezione").addEventListener("input", (e) => { clearTimeout(timer); timer = setTimeout(() => { stato.q = e.target.value; stato.pagina = 1; carica(); }, 220); });

  async function carica() {
    const richiesta = Symbol(); stato.ultimo = richiesta;
    const u = `/api/entita/${nome}?q=${encodeURIComponent(stato.q)}&pagina=${stato.pagina}&perPagina=50`;
    let d;
    try { const r = await fetch(u); d = await r.json(); if (!r.ok) throw new Error(d.errore || "errore"); }
    catch (e) { if (stato.ultimo === richiesta) $("#risultati").innerHTML = `<div class="vuoto errore">Impossibile caricare: ${esc(e.message)}</div>`; return; }
    if (stato.ultimo !== richiesta || !$("#risultati")) return;
    if (d.descrizione) { const de = $("#descr"); de.textContent = d.descrizione; de.hidden = false; }
    azioniSezione(nome, d);
    const a = (d.pagina - 1) * d.perPagina;
    $("#conteggio").textContent = d.totale ? `${a + 1}–${Math.min(a + d.righe.length, d.totale)} di ${d.totale.toLocaleString("it-IT")}` : "";
    if (!d.righe.length) { $("#risultati").innerHTML = `<div class="vuoto">${stato.q ? `Nessun risultato per «${esc(stato.q)}»` : "Nessun dato in questa sezione."}</div>`; return; }
    const r = $("#risultati");
    r.innerHTML = "";
    r.appendChild(d.vista === "agenda" ? agenda(d) : tabella(d));
    if (d.totale > d.perPagina) {
      const pag = document.createElement("div"); pag.className = "paginazione";
      const tot = Math.ceil(d.totale / d.perPagina);
      pag.innerHTML = `<button class="btn" ${d.pagina <= 1 ? "disabled" : ""}>‹ Prec.</button><span>Pagina ${d.pagina} di ${tot}</span><button class="btn" ${d.pagina >= tot ? "disabled" : ""}>Succ. ›</button>`;
      const [p, , s] = pag.children;
      p.onclick = () => { stato.pagina--; carica(); $("#contenuto").scrollTop = 0; };
      s.onclick = () => { stato.pagina++; carica(); $("#contenuto").scrollTop = 0; };
      r.appendChild(pag);
    }
  }
  carica();
}

function azioniSezione(nome, d) {
  const box = $("#azioni-sezione");
  if (!box || box.dataset.pronto) return;
  box.dataset.pronto = "1";
  let html = `<button class="btn" id="az-ia">${ico("sparkle")}<span class="lbl">Chiedi all'IA</span></button>
              <button class="btn" id="az-csv">${ico("download")}<span class="lbl">CSV</span></button>`;
  if (["prodotti", "disponibilita", "inventario"].includes(nome)) html += `<a class="btn" href="/api/etichette" target="_blank">${ico("tag")}<span class="lbl">Etichette</span></a>`;
  if (["fatture_fornitore", "prodotti", "movimenti_magazzino"].includes(nome)) html += `<a class="btn" href="#/p/importa">${ico("upload")}<span class="lbl">Importa fattura</span></a>`;
  box.innerHTML = html;
  $("#az-ia").onclick = () => { alternaChat(true); const t = $("#chat-testo"); t.value = `${d.titolo}: `; t.focus(); };
  $("#az-csv").onclick = () => esportaCsv(nome);
}

async function esportaCsv(nome) {
  const q = $("#cerca-sezione")?.value || "";
  const d = await (await fetch(`/api/entita/${nome}?q=${encodeURIComponent(q)}&perPagina=200`)).json();
  const col = d.colonne.filter((c) => c !== "id");
  const idx = col.map((c) => d.colonne.indexOf(c));
  const cell = (v) => { const s = v == null ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = "﻿" + [col.join(";"), ...d.righe.map((r) => idx.map((i) => cell(r[i])).join(";"))].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `${nome}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function tabella(d, { compatta = false } = {}) {
  const wrap = document.createElement("div"); wrap.className = "tabella-wrap";
  const vis = d.colonne.map((c, i) => [c, i]).filter(([c]) => c !== "id");
  const iId = d.colonne.indexOf("id");
  const tipi = d.tipi || {};
  const xml = d.azione === "xml" && iId >= 0;
  let h = "<table><thead><tr>" + vis.map(([c]) => { const t = tipi[c]; return `<th class="${["euro", "num", "perc"].includes(t) ? "n" : ""}">${esc(c)}</th>`; }).join("") + (xml ? "<th></th>" : "") + "</tr></thead><tbody>";
  d.righe.forEach((r, ri) => {
    h += `<tr data-r="${ri}">` + vis.map(([c, i]) => { const x = cella(r[i], tipi[c] || (compatta && typeof r[i] === "number" ? "num" : ""), c); return `<td class="${x.cls}">${x.html}</td>`; }).join("");
    if (xml) h += `<td><a class="btn" style="padding:5px 10px;font-size:12.5px" href="/api/fattura-xml?id=${r[iId]}" data-stop>${ico("download")}XML</a></td>`;
    h += "</tr>";
  });
  wrap.innerHTML = h + "</tbody></table>";
  wrap.querySelectorAll("[data-stop]").forEach((a) => a.addEventListener("click", (e) => e.stopPropagation()));
  if (!compatta) wrap.querySelectorAll("tbody tr").forEach((tr) => tr.onclick = () => apriDettaglio(d, d.righe[tr.dataset.r]));
  return wrap;
}

function agenda(d) {
  const box = document.createElement("div"); box.className = "agenda";
  const iC = (n) => d.colonne.indexOf(n);
  const oggi = isoLocale(new Date());
  const domani = isoLocale(new Date(Date.now() + 864e5));
  const ieri = isoLocale(new Date(Date.now() - 864e5));
  const giorni = {};
  for (const r of d.righe) (giorni[r[iC("Data")]] ??= []).push(r);
  for (const [g, righe] of Object.entries(giorni)) {
    const dt = new Date(g + "T12:00:00");
    const nome = g === oggi ? "Oggi" : g === domani ? "Domani" : g === ieri ? "Ieri" : dt.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
    const sez = document.createElement("section"); sez.className = "giorno";
    sez.innerHTML = `<h3 class="${g === oggi ? "oggi" : ""}">${esc(nome)}</h3>` + righe.map((r, k) =>
      `<div class="evento" data-k="${k}"><div class="ora">${esc(r[iC("Ora")] || "")}</div>
        <div><div class="chi">${esc(r[iC("Cliente")] || "")}</div><div class="cosa">${esc(r[iC("Descrizione")] || "")} · ${esc(r[iC("Tecnico")] || "")}</div></div>
        ${cella(r[iC("Stato")], "badge").html}</div>`).join("");
    sez.querySelectorAll(".evento").forEach((el) => el.onclick = () => apriDettaglio(d, righe[el.dataset.k]));
    box.appendChild(sez);
  }
  return box;
}

function apriDettaglio(d, riga) {
  const tipi = d.tipi || {};
  const coppie = d.colonne.map((c, i) => [c, riga[i]]).filter(([c]) => c !== "id");
  $("#dettaglio").innerHTML = `<header><h2>${esc(String(coppie[0]?.[1] ?? d.titolo))}</h2>
      <button class="icona-btn" id="chiudi-dett" title="Chiudi">${ico("close")}</button></header>
    <dl class="dl">${coppie.map(([c, v]) => `<dt>${esc(c)}</dt><dd>${cella(v, tipi[c], c).html}</dd>`).join("")}</dl>
    <div style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primario" id="dett-ia">${ico("sparkle")}Chiedi all'IA</button></div>`;
  $("#chiudi-dett").onclick = chiudiDettaglio;
  $("#dett-ia").onclick = () => { chiudiDettaglio(); alternaChat(true); const t = $("#chat-testo"); t.value = `${d.titolo} «${coppie[0]?.[1] ?? ""}»: `; t.focus(); };
  $("#dettaglio").classList.add("on"); $("#velo").classList.add("on");
}
function chiudiDettaglio() { $("#dettaglio")?.classList.remove("on"); $("#velo")?.classList.remove("on"); }

function alternaPreferito() {
  const k = S.sezione?.chiave; if (!k) return;
  if (S.preferiti.has(k)) S.preferiti.delete(k); else S.preferiti.add(k);
  salvaPreferiti();
  $("#btn-preferito").classList.toggle("on", S.preferiti.has(k));
}

// ── Home ───────────────────────────────────────────────────────────────────────
async function paginaHome() {
  const c = $("#contenuto");
  c.innerHTML = `<div class="carica"><span class="spinner"></span> Caricamento…</div>`;
  let d;
  try { const r = await fetch("/api/dashboard"); d = await r.json(); if (!r.ok) throw new Error(d.errore); }
  catch (e) { c.innerHTML = `<div class="vuoto errore">Dashboard non disponibile: ${esc(e.message)}</div>`; return; }
  const k = d.kpi;
  const tile = (et, val, nota, href, allarme) => `<a class="kpi${allarme ? " allarme" : ""}" href="#/${href}"><div class="etichetta">${et}</div><div class="valore">${val}</div><div class="nota">${nota}</div></a>`;
  const max = Math.max(1, ...d.fatturatoMensile.map((m) => m.totale));
  const W = 600, H = 220, pad = 26, bw = (W - pad * 2) / Math.max(1, d.fatturatoMensile.length);
  const barre = d.fatturatoMensile.map((m, i) => {
    const h = Math.max(2, (m.totale / max) * (H - 50)), x = pad + i * bw + bw * .18, y = H - 24 - h;
    return `<rect class="barra" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${h.toFixed(1)}" rx="6"><title>${MESI[Number(m.mese.slice(5)) - 1]} ${m.mese.slice(0, 4)}: ${euro(m.totale)}</title></rect>
      <text x="${(x + bw * .32).toFixed(1)}" y="${H - 8}" text-anchor="middle">${MESI[Number(m.mese.slice(5)) - 1]}</text>`;
  }).join("");
  c.innerHTML = `
    <div class="kpi-griglia">
      ${tile("Fatturato ultimi 12 mesi", euro(k.fatturato12m), `questo mese ${euro(k.fatturatoMese)}`, "e/analisi_periodo")}
      ${tile("Crediti scaduti", euro(k.crediti_scaduti), "da sollecitare", "e/solleciti", k.crediti_scaduti > 0)}
      ${tile("Debiti aperti", euro(k.debiti_aperti), "verso fornitori", "e/scadenzario_fornitori")}
      ${tile("Interventi prossimi 7 gg", k.interventi_settimana, `oggi: ${k.interventi_oggi}`, "e/planning")}
      ${tile("Ticket aperti", k.ticket_aperti, "da gestire", "e/ticket", k.ticket_aperti > 10)}
      ${tile("Contratti attivi", k.contratti_attivi, `${k.contratti_in_scadenza} in scadenza`, "e/contratti")}
      ${tile("Articoli sotto scorta", k.sotto_scorta, "da riordinare", "e/disponibilita", k.sotto_scorta > 0)}
      ${tile("Anagrafiche", k.clienti, `clienti · ${k.prodotti} prodotti`, "e/clienti")}
    </div>
    <div class="home-griglia">
      <div class="riquadro grafico"><h3>Vendite per mese</h3>
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Vendite per mese">
          <defs><linearGradient id="gradBarra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primario-2)"/><stop offset="1" stop-color="var(--primario)" stop-opacity=".55"/></linearGradient></defs>
          ${barre}</svg></div>
      <div class="riquadro"><h3>Prossimi interventi</h3><div class="lista-mini">${d.prossimiInterventi.map((i) =>
        `<div class="el"><span class="codice">${dataIt(i.data).slice(0, 5)} ${esc(i.ora || "")}</span><span class="grow">${esc(i.cliente)}<div class="sub">${esc(i.descrizione)} · ${esc(i.tecnico)}</div></span>${cella(i.stato, "badge").html}</div>`).join("") || '<div class="sub">Nessun intervento in programma.</div>'}</div></div>
      <div class="riquadro"><h3>Ticket aperti</h3><div class="lista-mini">${d.ticketRecenti.map((t) =>
        `<div class="el"><span class="codice">${esc(t.numero)}</span><span class="grow">${esc(t.oggetto)}<div class="sub">${esc(t.cliente || "")}</div></span>${cella(t.priorita, "badge").html}</div>`).join("") || '<div class="sub">Nessun ticket aperto.</div>'}</div></div>
      <div class="riquadro"><h3>Chiedi all'assistente</h3><div class="lista-mini">
        ${["Quali clienti hanno fatture scadute?", "Fatturato per agente quest'anno", "Interventi di questa settimana per tecnico", "Articoli sotto scorta da riordinare"].map((q) =>
          `<button class="btn" style="justify-content:flex-start" data-q="${esc(q)}">${ico("sparkle")}${esc(q)}</button>`).join("")}</div></div>
    </div>`;
  c.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => chiedi(b.dataset.q));
}

// ── Preferiti ──────────────────────────────────────────────────────────────────
function paginaPreferiti() {
  const voci = [...S.preferiti].filter((k) => S.indice[k]);
  $("#contenuto").innerHTML = voci.length
    ? `<div class="carte">${voci.map((k) => `<a class="carta" href="#/${k}"><div class="gruppo-nome">${esc(S.indice[k].gruppo || "")}</div><div class="nome">${esc(S.indice[k].label)}</div></a>`).join("")}</div>`
    : `<div class="vuoto">Nessun preferito.<br>Apri una sezione e premi la ${ico("star").replace("<svg", '<svg style="width:16px;height:16px;vertical-align:-3px"')} in alto per aggiungerla qui.</div>`;
}

// ── Assistente a tutta pagina ──────────────────────────────────────────────────
function paginaAssistente() {
  shell.classList.remove("chat-chiusa");
  shell.classList.add("chat-piena");
  $("#chat-testo").focus();
}

// ── Importa fattura fornitore → magazzino ──────────────────────────────────────
function paginaImporta() {
  $("#contenuto").innerHTML = `
    <div class="intestazione"><div class="descr" style="margin:0">Carica la fattura elettronica di un fornitore (.xml o .xml.p7m). Vedrai prima cosa verrà fatto:
      articoli nuovi con prezzo di vendita calcolato (ricarico 20–30%), articoli già presenti da aggiornare, quantità da caricare in magazzino. Nulla viene salvato finché non confermi.</div></div>
    <label class="importa-zona" id="zona">${ico("upload").replace("<svg", '<svg style="width:40px;height:40px;color:var(--primario)"')}
      <div style="font-weight:700;color:var(--testo);margin:8px 0 4px">Trascina qui la fattura o clicca per sceglierla</div><div>Formati: .xml, .xml.p7m</div>
      <input type="file" id="file-xml" accept=".xml,.p7m" hidden></label>
    <div id="anteprima" style="margin-top:16px"></div>`;
  const zona = $("#zona");
  $("#file-xml").onchange = (e) => e.target.files[0] && anteprimaFattura(e.target.files[0]);
  zona.ondragover = (e) => { e.preventDefault(); zona.classList.add("su"); };
  zona.ondragleave = () => zona.classList.remove("su");
  zona.ondrop = (e) => { e.preventDefault(); zona.classList.remove("su"); e.dataTransfer.files[0] && anteprimaFattura(e.dataTransfer.files[0]); };
}

const AZIONI_IMPORT = { nuovo: ["Nuovo articolo", "var(--ok)"], esistente: ["Già in catalogo", "var(--info)"], non_magazzino: ["Non a magazzino", "var(--neutro)"], descrittiva: ["Solo descrizione", "var(--neutro)"] };

async function anteprimaFattura(file) {
  const out = $("#anteprima");
  out.innerHTML = `<div class="carica"><span class="spinner"></span> Leggo la fattura e preparo il carico…</div>`;
  let a;
  try {
    const r = await fetch("/api/importa-fattura", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file });
    a = await r.json();
    if (!r.ok) throw new Error(a.errore || "errore");
  } catch (e) { out.innerHTML = `<div class="riquadro errore">${esc(e.message)}</div>`; return; }

  let classi = [];
  try { classi = (await (await fetch("/api/entita/categorie_prodotti?perPagina=200")).json()).righe.map((r) => `${r[1]} › ${r[2]}`); } catch { /* datalist vuota */ }
  const f = a.fornitore, d = a.documento;
  const metodo = a.classificazione === "ia" ? "classificati dall'IA" : "classificati per somiglianza col catalogo";
  out.innerHTML = `
    <div class="home-griglia" style="margin-bottom:14px">
      <div class="riquadro"><h3>${esc(f.ragioneSociale)} ${cella(f.nuovo ? "Fornitore nuovo" : "Fornitore in archivio", "badge").html}</h3>
        <dl class="dl"><dt>Partita IVA</dt><dd>${esc(f.partitaIva || "—")}</dd><dt>Sede</dt><dd>${esc([f.indirizzo, f.cap, f.citta, f.provincia].filter(Boolean).join(" ") || "—")}</dd></dl></div>
      <div class="riquadro"><h3>Fattura ${esc(d.numero)} del ${esc(dataIt(d.data))}</h3>
        <dl class="dl"><dt>Imponibile</dt><dd>${euro(a.totali.imponibile)}</dd><dt>IVA</dt><dd>${euro(a.totali.iva)}</dd><dt>Totale</dt><dd><b>${euro(a.totali.totale)}</b></dd>
        <dt>Scadenze</dt><dd>${a.scadenze.map((s) => `${dataIt(s.data)} · ${euro(s.importo)}`).join("<br>")}</dd></dl></div>
    </div>
    ${a.avvisi.map((x) => `<div class="riquadro errore" style="margin-bottom:10px">${esc(x)}</div>`).join("")}
    <div class="intestazione"><span><b>${a.riepilogo.nuovi} ${a.riepilogo.nuovi === 1 ? "articolo nuovo" : "articoli nuovi"}</b> (${metodo})
      · ${a.riepilogo.esistenti} già in catalogo · ${a.riepilogo.nonMagazzino} ${a.riepilogo.nonMagazzino === 1 ? "voce" : "voci"} non a magazzino</span></div>
    <datalist id="lista-classi">${classi.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>
    <div class="tabella-wrap" style="max-height:none"><table><thead><tr>
      <th></th><th>Articolo</th><th class="n">Q.tà</th><th class="n">Acquisto</th><th class="n">Ricarico</th><th class="n">Vendita</th></tr></thead>
      <tbody>${a.righe.map((r) => {
        const [et, col] = AZIONI_IMPORT[r.azione];
        const carica = r.azione === "nuovo" || r.azione === "esistente";
        const prima = r.articolo ? `<div style="font-size:12px;color:var(--testo-3)">${esc(r.articolo.codice)} · prima: acq ${euro(r.articolo.prezzoAcquisto)}, vend ${euro(r.articolo.prezzoVendita)}</div>` : "";
        return `<tr data-i="${r.indice}" style="cursor:default">
          <td>${carica ? `<input type="checkbox" class="imp-incl" checked title="Includi">` : ""}</td>
          <td class="imp-art"><span class="badge" style="--c:${col}">${et}</span>
            <div class="imp-descr">${esc(r.descrizione)}</div>${prima}${r.motivo ? `<div style="font-size:12px;color:var(--testo-3)">${esc(r.motivo)}</div>` : ""}
            ${r.azione === "nuovo" && r.stessoArticoloDi == null ? `<input class="imp-classe" list="lista-classi" value="${esc(`${r.classe} › ${r.sottoclasse}`)}" title="Categoria (classe › sottoclasse)">`
              : r.classe ? `<div style="font-size:12px;color:var(--testo-3)">${esc(`${r.classe} › ${r.sottoclasse}`)}</div>` : ""}</td>
          <td class="n">${carica || r.azione === "non_magazzino" ? `${numero(r.quantita)} ${esc(r.um)}` : ""}</td>
          <td class="n">${r.prezzoAcquisto != null ? euro(r.prezzoAcquisto) : ""}</td>
          <td class="n imp-ric">${carica ? numero(r.ricarico) + " %" : ""}</td>
          <td class="n">${carica && r.stessoArticoloDi == null ? `<input class="imp-vend" type="number" step="0.01" min="0" value="${r.prezzoVendita}" data-acq="${r.prezzoAcquisto}">` : ""}</td>
        </tr>`; }).join("")}</tbody></table></div>
    <div class="intestazione" style="margin-top:14px">
      <label>Deposito <select id="imp-deposito">${a.depositi.map((x) => `<option value="${x.id}">${esc(x.codice)} — ${esc(x.nome)}</option>`).join("")}</select></label>
      <label><input type="checkbox" id="imp-listino" checked> Aggiorna anche il prezzo di vendita degli articoli già in catalogo</label>
      <span style="flex:1"></span>
      <button class="btn primario" id="imp-conferma" ${a.duplicato ? "disabled" : ""}>${ico("download")}Carica in magazzino</button>
    </div><div id="imp-esito"></div>`;

  // il ricarico mostrato segue il prezzo di vendita modificato a mano
  out.querySelectorAll(".imp-vend").forEach((inp) => inp.oninput = () => {
    const acq = Number(inp.dataset.acq), v = Number(inp.value), cellaRic = inp.closest("tr").querySelector(".imp-ric");
    const p = acq > 0 ? (v / acq - 1) * 100 : 0;
    cellaRic.textContent = numero(Math.round(p * 10) / 10) + " %";
    cellaRic.style.color = p < 20 - 1e-6 || p > 30 + 1e-6 ? "var(--warn)" : "";
  });

  $("#imp-conferma").onclick = async () => {
    const modifiche = {};
    out.querySelectorAll("tbody tr").forEach((tr) => {
      const m = {}, incl = tr.querySelector(".imp-incl"), v = tr.querySelector(".imp-vend"), c = tr.querySelector(".imp-classe");
      if (incl && !incl.checked) m.includi = false;
      if (v) m.prezzoVendita = Number(v.value);
      if (c) { const [cl, sc] = c.value.split("›").map((s) => s.trim()); if (cl) { m.classe = cl; m.sottoclasse = sc || cl; } }
      if (Object.keys(m).length) modifiche[tr.dataset.i] = m;
    });
    const btn = $("#imp-conferma"); btn.disabled = true;
    try {
      const r = await fetch("/api/importa-fattura/conferma", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: a.token, depositoId: Number($("#imp-deposito").value), aggiornaListino: $("#imp-listino").checked, modifiche }) });
      const e = await r.json();
      if (!r.ok) throw new Error(e.errore || "errore");
      $("#imp-esito").innerHTML = `<div class="riquadro" style="margin-top:12px"><h3>Fattura caricata</h3>
        <p>${e.nuovi.length} articoli nuovi creati, ${e.aggiornati} aggiornati, ${e.movimenti} carichi in magazzino (${numero(e.pezzi)} pezzi, ${euro(e.valoreCarico)}).
        ${e.fornitoreNuovo ? "Fornitore aggiunto all'anagrafica. " : ""}Registrate anche la fattura, le scadenze e la prima nota.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="#/e/prodotti">Prodotti</a><a class="btn" href="#/e/movimenti_magazzino">Movimenti magazzino</a>
        <a class="btn" href="#/e/fatture_fornitore">Fatture da fornitore</a><a class="btn" href="#/e/scadenzario_fornitori">Scadenzario fornitori</a>
        <a class="btn" href="/api/etichette?q=${encodeURIComponent(e.nuovi[0]?.descrizione?.split(" ")[0] || "")}" target="_blank">${ico("tag")}Etichette</a></div></div>`;
      btn.textContent = "Caricata ✓";
    } catch (x) { $("#imp-esito").innerHTML = `<div class="riquadro errore" style="margin-top:12px">${esc(x.message)}</div>`; btn.disabled = false; }
  };
}

// ── Chat IA ────────────────────────────────────────────────────────────────────
function montaChat() {
  $("#chat-chiudi").onclick = () => { if (shell.classList.contains("chat-piena")) location.hash = "#/p/home"; else alternaChat(false); };
  $("#chat-espandi").onclick = () => { if (shell.classList.contains("chat-piena")) history.back(); else location.hash = "#/p/assistente"; };
  const sug = ["Mostrami i monitor", "Dammi il più economico", "Clienti con fatture scadute", "Preventivo di 3 notebook i7 per Zeta Impianti", "Interventi di domani"];
  $("#chat-sugg").innerHTML = sug.map((s) => `<button type="button">${esc(s)}</button>`).join("");
  $("#chat-sugg").querySelectorAll("button").forEach((b) => b.onclick = () => chiedi(b.textContent));
  const t = $("#chat-testo");
  t.addEventListener("input", () => { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 140) + "px"; });
  t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); chiedi(); } });
  $("#chat-form").addEventListener("submit", (e) => { e.preventDefault(); chiedi(); });
  bollaIa(`<p style="margin:0">Ciao! Chiedimi qualsiasi cosa sui tuoi dati: <b>prodotti, clienti, interventi, contratti, scadenze, magazzino</b>. Posso anche preparare <b>preventivi in PDF</b>.</p>`);
}
function alternaChat(apri) {
  const chiusa = shell.classList.contains("chat-chiusa");
  const ora = apri ?? chiusa;
  shell.classList.toggle("chat-chiusa", !ora);
  if (ora) setTimeout(() => $("#chat-testo").focus(), 50);
}
const giu = () => { const m = $("#messaggi"); m.scrollTop = m.scrollHeight; };
function bollaIo(t) { const d = document.createElement("div"); d.className = "msg io"; d.textContent = t; $("#messaggi").appendChild(d); giu(); }
function bollaIa(html) { const d = document.createElement("div"); d.className = "msg ia"; if (typeof html === "string") d.innerHTML = html; else d.appendChild(html); $("#messaggi").appendChild(d); giu(); return d; }
const vuolePreventivo = (t) => /\b(preventiv|offert[ae]\b|quotazion|quotami)/i.test(t);

async function chiedi(testo) {
  const t = $("#chat-testo");
  const msg = (testo ?? t.value).trim();
  if (!msg) return;
  alternaChat(true);
  t.value = ""; t.style.height = "auto";
  bollaIo(msg);
  const nodo = bollaIa(`<span style="display:inline-flex;gap:8px;align-items:center;color:var(--testo-3)"><span class="spinner"></span>Sto cercando…</span>`);
  $("#chat-invia").disabled = true;
  try {
    if (vuolePreventivo(msg)) await faiPreventivo(msg, nodo); else await faiDomanda(msg, nodo);
  } catch {
    nodo.innerHTML = `<span class="errore">Server non raggiungibile. Controlla che sia avviato sul PC.</span>`;
  } finally { $("#chat-invia").disabled = false; giu(); }
}

async function faiDomanda(domanda, nodo) {
  const ctx = [S.ultimaDomanda && `Domanda precedente: ${S.ultimaDomanda}`, S.sezione?.chiave.startsWith("e/") && `Sezione aperta nel gestionale: ${S.sezione.label}`].filter(Boolean).join("\n");
  const r = await fetch("/api/dati", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domanda, contesto: ctx || null }) });
  const d = await r.json();
  if (!r.ok) { nodo.innerHTML = `<span class="errore">${esc(d.errore || "Errore")}</span>`; return; }
  S.ultimaDomanda = domanda;
  nodo.innerHTML = d.spiegazione ? `<p>${esc(d.spiegazione)}</p>` : "";
  if (!d.sql) { nodo.insertAdjacentHTML("beforeend", `<p>Non sono riuscito a tradurre la domanda: prova a riformularla.</p>`); return; }
  if (!d.righe?.length) nodo.insertAdjacentHTML("beforeend", `<p>Nessun risultato.</p>`);
  else nodo.appendChild(tabella(d, { compatta: true }));
  const meta = document.createElement("div"); meta.className = "meta";
  const n = d.totale_righe ?? d.righe?.length ?? 0;
  meta.innerHTML = `<span>${n} ${n === 1 ? "risultato" : "risultati"}</span><button type="button">Mostra SQL</button>`;
  const pre = document.createElement("pre"); pre.className = "sql"; pre.textContent = d.sql;
  meta.querySelector("button").onclick = (e) => { const on = pre.classList.toggle("on"); e.target.textContent = on ? "Nascondi SQL" : "Mostra SQL"; };
  nodo.append(meta, pre);
}

async function faiPreventivo(messaggio, nodo) {
  const r = await fetch("/api/preventivo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messaggio }) });
  const d = await r.json();
  if (!r.ok) { nodo.innerHTML = `<span class="errore">${esc(d.errore || "Errore")}</span>`; return; }
  if (!d.preventivo) {
    if (d.motivo === "nessun_articolo") { nodo.innerHTML = `<p>Non ho trovato articoli validi.</p>${(d.problemi || []).map((p) => `<p class="errore">${esc(p)}</p>`).join("")}`; return; }
    return faiDomanda(messaggio, nodo);
  }
  const p = d.preventivo;
  const cliente = p.cliente?.ragione_sociale || p.cliente_nome || "Cliente da definire";
  nodo.innerHTML = `<div class="prev-card">
    <div class="h"><b>${esc(p.numero)}</b><span>${esc(cliente)}</span><span class="badge" style="--c:var(--neutro)">bozza</span></div>
    ${p.righe.map((r) => `<div class="r"><span>${r.quantita}× ${esc(r.descrizione)}</span><span>${euro(r.imponibile)}</span></div>`).join("")}
    <div class="tot"><div><span>Imponibile</span><span>${euro(p.imponibile)}</span></div><div><span>IVA</span><span>${euro(p.totale_iva)}</span></div>
      <div class="g"><span>Totale</span><span>${euro(p.totale)}</span></div></div>
    ${(d.problemi || []).map((x) => `<div class="r errore">${esc(x)}</div>`).join("")}
    <div class="az"><a class="btn primario" href="/api/preventivo-pdf?id=${p.id}" target="_blank">${ico("download")}PDF</a>
      <button class="btn ok" data-s="accettato">Approva</button><button class="btn ko" data-s="rifiutato">Annulla</button></div></div>`;
  nodo.querySelectorAll("[data-s]").forEach((b) => b.onclick = async () => {
    nodo.querySelectorAll("[data-s]").forEach((x) => x.disabled = true);
    const r2 = await fetch("/api/preventivo-stato", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, stato: b.dataset.s }) }).catch(() => null);
    if (!r2?.ok) { nodo.querySelectorAll("[data-s]").forEach((x) => x.disabled = false); return; }
    const badge = nodo.querySelector(".h .badge");
    badge.textContent = b.dataset.s; badge.style.setProperty("--c", b.dataset.s === "accettato" ? "var(--ok)" : "var(--ko)");
    nodo.querySelectorAll("[data-s]").forEach((x) => x.remove());
    if (b.dataset.s === "accettato") bollaIa(`<p style="margin:0">Preventivo <b>${esc(p.numero)}</b> approvato per ${esc(cliente)}.</p>`);
  });
}

avvia();
