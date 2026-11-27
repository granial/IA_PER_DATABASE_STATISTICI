// Bot Telegram per preventivi.
//
// Flusso:
//   1. l'utente scrive es. "preventivo di 3 monitor per Alpha Costruzioni"
//   2. il modello estrae cliente + articoli + quantità
//   3. prezzi presi dal DB (controllati), preventivo salvato come bozza
//   4. il bot invia il PDF con i pulsanti ✅ Approva / ❌ Annulla
//   5. approvando, il preventivo passa a "accettato"
//
// Avvio:
//   TELEGRAM_BOT_TOKEN=... node telegram/bot.mjs
//
// Variabili d'ambiente:
//   TELEGRAM_BOT_TOKEN      (obbligatoria) token di @BotFather
//   TELEGRAM_ALLOWED_CHATS  (opzionale) id chat autorizzate, separati da virgola
//   + le variabili LLM (ANTHROPIC_API_KEY oppure Ollama) e AG_DB
import Database from "better-sqlite3";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { percorsoDb } from "../database/db.mjs";
import { chiediLlm } from "../database/llm.mjs";
import { cercaArticoli, cercaCliente } from "../strumenti/cerca.mjs";
import { creaPreventivo, getPreventivo, aggiornaStato } from "../strumenti/preventivo.mjs";
import { generaPdfPreventivo } from "../strumenti/pdf-preventivo.mjs";

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN) {
  console.error("Manca TELEGRAM_BOT_TOKEN. Crealo con @BotFather e impostalo nel file .env");
  process.exit(1);
}
const API = `https://api.telegram.org/bot${TOKEN}`;
const CHAT_AMMESSE = (process.env.TELEGRAM_ALLOWED_CHATS || "")
  .split(",").map((s) => s.trim()).filter(Boolean);

const db = new Database(percorsoDb());

// ── Helper API Telegram ─────────────────────────────────────────────────────
async function tg(metodo, params) {
  const r = await fetch(`${API}/${metodo}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const d = await r.json();
  if (!d.ok) throw new Error(`Telegram ${metodo}: ${d.description}`);
  return d.result;
}

async function inviaPdf(chatId, filePath, didascalia, tastiera) {
  const buf = await readFile(filePath);
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("caption", didascalia);
  form.append("parse_mode", "HTML");
  if (tastiera) form.append("reply_markup", JSON.stringify(tastiera));
  form.append("document", new Blob([buf], { type: "application/pdf" }), path.basename(filePath));
  const r = await fetch(`${API}/sendDocument`, { method: "POST", body: form });
  const d = await r.json();
  if (!d.ok) throw new Error(`Telegram sendDocument: ${d.description}`);
  return d.result;
}

const msg = (chatId, text, extra = {}) => tg("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", ...extra });
const autorizzata = (chatId) => CHAT_AMMESSE.length === 0 || CHAT_AMMESSE.includes(String(chatId));

// ── Interpretazione del messaggio con l'LLM ─────────────────────────────────
const SISTEMA_INTENT = `Sei un assistente che prepara preventivi per un'azienda italiana.
Dal messaggio dell'utente estrai cosa vuole preventivare.
Rispondi SOLO con JSON:
{
  "azione": "preventivo" se chiede un preventivo/offerta/quotazione, altrimenti "altro",
  "cliente": nome del cliente citato (stringa) o null,
  "righe": [ { "articolo": testo per cercare il prodotto, "quantita": numero } ],
  "note": eventuali note o null
}
- Se la quantità non è indicata, usa 1.
- "articolo" deve contenere solo le parole chiave del prodotto (es. "monitor", "pc desktop"),
  senza quantità né nomi di cliente.
- Non inventare prodotti o clienti non citati.`;

async function interpreta(testo) {
  const { dati } = await chiediLlm({
    sistema: SISTEMA_INTENT,
    utente: testo,
    formatoJson: {
      azione: "preventivo oppure altro",
      cliente: "nome cliente o null",
      righe: "array di {articolo, quantita}",
      note: "note o null",
    },
  });
  return dati;
}

// ── Costruzione del preventivo dagli elementi riconosciuti ──────────────────
function risolviRighe(richieste) {
  const righe = [], problemi = [];
  for (const req of richieste || []) {
    const testo = String(req.articolo || "").trim();
    if (!testo) continue;
    const trovati = cercaArticoli(db, testo, { limite: 1 });
    if (!trovati.length) { problemi.push(`Nessun articolo per "${testo}"`); continue; }
    const a = trovati[0];
    if (a.prezzo_vendita == null) { problemi.push(`"${a.descrizione}" non ha un prezzo di vendita`); continue; }
    righe.push({
      articoloId: a.id,
      descrizione: a.descrizione,
      quantita: Number(req.quantita) || 1,
      prezzoUnitario: a.prezzo_vendita,
      aliquotaIva: a.aliquota_iva,
    });
  }
  return { righe, problemi };
}

const eur = (n) => Number(n ?? 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";

function riepilogo(prev) {
  const righe = prev.righe.map((r) =>
    `• ${r.quantita}× ${r.descrizione} — ${eur(r.imponibile)}`).join("\n");
  const cli = prev.cliente?.ragione_sociale || prev.cliente_nome || "cliente da definire";
  return `<b>Preventivo ${prev.numero}</b>\nCliente: ${cli}\n\n${righe}\n\n` +
    `Imponibile: ${eur(prev.imponibile)}\nIVA: ${eur(prev.totale_iva)}\n<b>Totale: ${eur(prev.totale)}</b>`;
}

// ── Gestione messaggi ───────────────────────────────────────────────────────
async function gestisciMessaggio(m) {
  const chatId = m.chat.id;
  const testo = (m.text || "").trim();
  if (!testo) return;

  if (!autorizzata(chatId)) {
    await msg(chatId, "Questa chat non è autorizzata. Chiedi all'amministratore di aggiungere il tuo ID: " + chatId);
    return;
  }

  if (testo === "/start" || testo === "/aiuto") {
    await msg(chatId,
      "Ciao! Scrivimi cosa preventivare e per chi.\n\n" +
      "Esempi:\n" +
      "• <i>preventivo di 3 monitor per Alpha Costruzioni</i>\n" +
      "• <i>5 risme di carta e 2 toner per Beta Retail</i>\n\n" +
      "Ti mando il PDF con i prezzi dal listino e tu approvi con ✅.");
    return;
  }

  await tg("sendChatAction", { chat_id: chatId, action: "typing" });

  let intent;
  try {
    intent = await interpreta(testo);
  } catch (e) {
    await msg(chatId, "⚠ Il modello non è raggiungibile. Controlla che Ollama (o la chiave API) sia attivo.\n<code>" + e.message + "</code>");
    return;
  }

  if (!intent || intent.azione !== "preventivo") {
    await msg(chatId, "Non ho capito un preventivo. Prova es. <i>«preventivo di 3 monitor per Alpha Costruzioni»</i>.");
    return;
  }

  // Cliente (facoltativo: se non trovato, si procede con il nome citato)
  let cliente = { id: null, nome: intent.cliente || null };
  if (intent.cliente) {
    const cl = cercaCliente(db, intent.cliente, { limite: 1 });
    if (cl.length) cliente = { id: cl[0].id, nome: cl[0].ragione_sociale };
  }

  const { righe, problemi } = risolviRighe(intent.righe);
  if (!righe.length) {
    await msg(chatId, "Non ho trovato articoli validi.\n" + (problemi.join("\n") || "Riprova specificando i prodotti."));
    return;
  }

  let prev;
  try {
    prev = creaPreventivo(db, cliente, righe, { canale: "telegram", note: intent.note });
  } catch (e) {
    await msg(chatId, "⚠ Errore nel creare il preventivo: " + e.message);
    return;
  }

  // PDF
  const file = path.join(os.tmpdir(), `${prev.numero}.pdf`);
  try {
    await generaPdfPreventivo(prev, file);
  } catch (e) {
    await msg(chatId, "⚠ Errore nel generare il PDF: " + e.message);
    return;
  }

  const avvisi = problemi.length ? "\n\n⚠ " + problemi.join("\n⚠ ") : "";
  const tastiera = { inline_keyboard: [[
    { text: "✅ Approva e invia", callback_data: `app:${prev.id}` },
    { text: "❌ Annulla", callback_data: `ann:${prev.id}` },
  ]] };

  try {
    await inviaPdf(chatId, file, riepilogo(prev) + avvisi, tastiera);
  } finally {
    unlink(file).catch(() => {});
  }
}

// ── Gestione pulsanti (approva / annulla) ───────────────────────────────────
async function gestisciCallback(cb) {
  const chatId = cb.message.chat.id;
  const [azione, idStr] = (cb.data || "").split(":");
  const id = Number(idStr);
  const prev = getPreventivo(db, id);

  if (!prev) {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Preventivo non trovato." });
    return;
  }

  if (azione === "app") {
    aggiornaStato(db, id, "accettato");
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Preventivo approvato ✓" });
    await tg("editMessageReplyMarkup", { chat_id: chatId, message_id: cb.message.message_id, reply_markup: { inline_keyboard: [] } });
    const cli = prev.cliente?.ragione_sociale || prev.cliente_nome || "il cliente";
    await msg(chatId, `✅ <b>${prev.numero}</b> approvato e registrato come inviato a ${cli}.\nTotale ${eur(prev.totale)}.`);
  } else if (azione === "ann") {
    aggiornaStato(db, id, "rifiutato");
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Preventivo annullato." });
    await tg("editMessageReplyMarkup", { chat_id: chatId, message_id: cb.message.message_id, reply_markup: { inline_keyboard: [] } });
    await msg(chatId, `❌ <b>${prev.numero}</b> annullato.`);
  }
}

// ── Loop long-polling ───────────────────────────────────────────────────────
async function main() {
  const me = await tg("getMe", {});
  console.log(`Bot @${me.username} avviato. In ascolto...`);
  if (CHAT_AMMESSE.length) console.log(`Chat autorizzate: ${CHAT_AMMESSE.join(", ")}`);
  else console.log("ATTENZIONE: nessuna restrizione chat (TELEGRAM_ALLOWED_CHATS non impostata).");

  let offset = 0;
  for (;;) {
    let aggiornamenti;
    try {
      aggiornamenti = await tg("getUpdates", { offset, timeout: 30 });
    } catch (e) {
      console.error("getUpdates:", e.message);
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }
    for (const u of aggiornamenti) {
      offset = u.update_id + 1;
      try {
        if (u.message) await gestisciMessaggio(u.message);
        else if (u.callback_query) await gestisciCallback(u.callback_query);
      } catch (e) {
        console.error("Gestione update:", e.message);
      }
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
