# Setup: PC fisso come server, portatile come client

Obiettivo: il **PC fisso** fa girare il modello LLM (Ollama) e il server.
Dal **portatile**, anche su un'altra rete WiFi, scrivi e vedi i risultati nel browser.

La connessione tra i due PC passa per **Tailscale** (VPN privata gratuita):
crea una rete sicura tra i tuoi dispositivi, raggiungibile da qualsiasi WiFi.

---

## Sul PC FISSO (una volta sola)

```bash
git clone https://github.com/granial/IA_PER_DATABASE_STATISTICI.git
cd IA_PER_DATABASE_STATISTICI
bash setup/setup-fisso.sh
```

Lo script installa Tailscale, Ollama, il modello `qwen2.5:7b`, Node.js,
le dipendenze, crea il database e prepara `avvia-server.sh`.

Durante l'installazione ti chiederà di **autenticarti su Tailscale**
(account gratuito su https://login.tailscale.com/start).

### Avviare il server (ogni volta che riaccendi il fisso)

```bash
cd ~/assistente-gestionale
bash avvia-server.sh
```

Mostra l'indirizzo da usare dal portatile, es. `http://100.x.x.x:8787/`.

---

## Sul PORTATILE (una volta sola)

```bash
git clone https://github.com/granial/IA_PER_DATABASE_STATISTICI.git
cd IA_PER_DATABASE_STATISTICI
bash setup/setup-portatile.sh
```

Lo script installa **solo Tailscale** (sul portatile non serve Ollama né Node).

IMPORTANTE: autenticati con lo **stesso account Tailscale** usato sul fisso.

Alla fine ti chiede l'IP del fisso e crea `~/apri-gestionale.sh`.

### Usare il gestionale dal portatile

1. Verifica che il server sia avviato sul fisso (`bash avvia-server.sh`)
2. Apri il browser su `http://<IP-fisso-tailscale>:8787/`
   oppure esegui `bash ~/apri-gestionale.sh`

Funziona da qualsiasi rete WiFi, purché entrambi i PC siano accesi e
connessi a Tailscale.

---

## Note

- **macOS**: su Mac conviene installare Tailscale dall'App Store (gratuito).
- **Windows**: gli script sono per Linux/macOS. Su Windows installa a mano
  Tailscale (https://tailscale.com/download/windows) e Ollama
  (https://ollama.com/download/windows), poi usa i comandi `npm` dal
  README principale.
- **Firewall**: se il portatile non raggiunge il fisso, controlla che la
  porta 8787 non sia bloccata dal firewall del fisso. Con Tailscale di
  solito non serve aprire nulla, perché il traffico passa dentro la VPN.
- **Spegnere il fisso** = server offline. Il portatile non vedrà più il
  gestionale finché non riaccendi il fisso e riavvii il server.
