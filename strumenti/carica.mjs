// Carica il widget e una configurazione dentro Node, senza browser,
// così valutazione e analisi usano esattamente la stessa logica di ricerca del widget.
import vm from "node:vm";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function esegui(file) {
  const contesto = { console };
  contesto.window = contesto;
  vm.createContext(contesto);
  vm.runInContext(readFileSync(file, "utf8"), contesto, { filename: file });
  return contesto;
}

export function caricaWidget() {
  return esegui(path.join(RADICE, "widget/assistente.js")).AssistenteGestionale._interno;
}

// Il file di configurazione deve impostare window.AG_CONFIG (come demo/config-demo.js).
export function caricaConfig(file) {
  const config = esegui(path.resolve(file)).AG_CONFIG;
  if (!config) throw new Error(`${file} non imposta window.AG_CONFIG`);
  return config;
}
