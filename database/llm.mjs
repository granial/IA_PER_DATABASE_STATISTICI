// Adattatore LLM — usa automaticamente quello disponibile:
//   1. ANTHROPIC_API_KEY impostato → Claude (cloud, a pagamento)
//   2. Ollama in esecuzione su localhost → modello locale gratuito
//   3. Nessuno dei due → errore con istruzioni
//
// Nessun pacchetto extra: Ollama usa fetch standard di Node.js 18+.
//
// Variabili d'ambiente (opzionali):
//   ANTHROPIC_API_KEY  → chiave API Anthropic
//   OLLAMA_HOST        → default http://localhost:11434
//   OLLAMA_MODEL       → default qwen2.5:7b
//   LLM_BACKEND        → forza "anthropic" o "ollama"

const OLLAMA_HOST  = process.env.OLLAMA_HOST  || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

// ── Rilevamento backend ───────────────────────────────────────────────────────

async function ollamaDisponibile() {
  try {
    const r = await fetch(`${OLLAMA_HOST}/api/tags`, {
      signal: AbortSignal.timeout(2000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export async function backendDisponibile() {
  const forzato = process.env.LLM_BACKEND;
  if (forzato === "anthropic") return process.env.ANTHROPIC_API_KEY ? "anthropic" : null;
  if (forzato === "ollama")    return (await ollamaDisponibile()) ? "ollama" : null;

  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (await ollamaDisponibile())     return "ollama";
  return null;
}

// ── Interfaccia principale ────────────────────────────────────────────────────
//
// chiediLlm({ sistema, utente, formatoJson })
//
//   sistema     — stringa: istruzioni di sistema per il modello
//   utente      — stringa: domanda/input dell'utente
//   formatoJson — oggetto opzionale: se presente, il modello deve rispondere
//                 con un JSON con esattamente questi campi (chiave → descrizione)
//                 Es: { sql: "query SQL o null", spiegazione: "frase descrittiva" }
//
// Ritorna: { testo, dati?, backend }
//   testo   — risposta grezza del modello
//   dati    — oggetto JSON parsato (solo se formatoJson era impostato)
//   backend — "anthropic" | "ollama"

export async function chiediLlm({ sistema, utente, formatoJson = null }) {
  const backend = await backendDisponibile();

  if (!backend) {
    throw new Error(
      "Nessun LLM disponibile.\n" +
      "  Opzione A (gratuita): installa Ollama da https://ollama.com poi esegui:\n" +
      `    ollama pull ${OLLAMA_MODEL}\n` +
      "  Opzione B (cloud): imposta ANTHROPIC_API_KEY nel file .env"
    );
  }

  if (backend === "anthropic") return chiediAnthropic({ sistema, utente, formatoJson });
  return chiediOllama({ sistema, utente, formatoJson });
}

// ── Backend Anthropic ─────────────────────────────────────────────────────────

async function chiediAnthropic({ sistema, utente, formatoJson }) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();

  const params = {
    model: "claude-haiku-5-5",
    max_tokens: 1024,
    system: [
      { type: "text", text: sistema, cache_control: { type: "ephemeral" } },
    ],
    messages: [{ role: "user", content: utente }],
  };

  if (formatoJson) {
    const properties = {};
    for (const [k, v] of Object.entries(formatoJson)) {
      properties[k] = { type: ["string", "null"], description: v };
    }
    params.output_config = {
      format: {
        type: "json_schema",
        name: "risposta",
        schema: { type: "object", properties, required: Object.keys(formatoJson) },
      },
    };
  }

  const msg = await client.messages.create(params);
  const testo = msg.content[0]?.text ?? "";
  const dati  = formatoJson ? JSON.parse(testo) : undefined;
  return { testo, dati, backend: "anthropic" };
}

// ── Backend Ollama ────────────────────────────────────────────────────────────

async function chiediOllama({ sistema, utente, formatoJson }) {
  // Se richiesto JSON, aggiungi istruzioni esplicite al sistema
  let sistemaEff = sistema;
  if (formatoJson) {
    const campi = Object.entries(formatoJson)
      .map(([k, v]) => `  "${k}": ${v}`)
      .join(",\n");
    sistemaEff +=
      `\n\nRispondi ESCLUSIVAMENTE con un oggetto JSON valido (nessun testo fuori dalle graffe):\n{\n${campi}\n}`;
  }

  const r = await fetch(`${OLLAMA_HOST}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages: [
        { role: "system", content: sistemaEff },
        { role: "user",   content: utente },
      ],
      format: formatoJson ? "json" : undefined,
      stream: false,
      options: { temperature: 0.1 },   // bassa temperatura per SQL deterministico
    }),
  });

  if (!r.ok) {
    const err = await r.text().catch(() => r.statusText);
    throw new Error(`Ollama ${r.status}: ${err}`);
  }

  const data  = await r.json();
  const testo = data.message?.content ?? "";

  let dati;
  if (formatoJson) {
    try {
      // Estrai JSON anche se il modello ha aggiunto testo fuori
      const match = testo.match(/\{[\s\S]*\}/);
      dati = JSON.parse(match ? match[0] : testo);
    } catch {
      dati = { _parse_error: testo };
    }
  }

  return { testo, dati, backend: "ollama" };
}
