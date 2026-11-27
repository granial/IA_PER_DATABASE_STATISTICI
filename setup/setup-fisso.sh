#!/usr/bin/env bash
# setup-fisso.sh — Configura il PC fisso come server LLM accessibile da remoto.
# Installa: Tailscale, Ollama, scarica qwen2.5:7b, avvia il server Node.
#
# Esegui con:  bash setup/setup-fisso.sh
# Richiede: Ubuntu/Debian/Fedora oppure macOS con Homebrew

set -euo pipefail

VERDE='\033[0;32m'; GIALLO='\033[1;33m'; ROSSO='\033[0;31m'; RESET='\033[0m'
ok()  { echo -e "${VERDE}✓${RESET} $*"; }
att() { echo -e "${GIALLO}!${RESET} $*"; }
err() { echo -e "${ROSSO}✗${RESET} $*"; exit 1; }

echo ""
echo "════════════════════════════════════════════════════════"
echo "  Setup PC FISSO — Server LLM + Tailscale"
echo "════════════════════════════════════════════════════════"
echo ""

# ── Rileva OS ────────────────────────────────────────────────────────────────
if [[ "$OSTYPE" == "darwin"* ]]; then
  OS="macos"
elif [[ -f /etc/os-release ]]; then
  . /etc/os-release
  case "$ID" in
    ubuntu|debian|linuxmint) OS="debian" ;;
    fedora|rhel|centos)      OS="fedora" ;;
    arch|manjaro)            OS="arch"   ;;
    *)                       OS="linux"  ;;
  esac
else
  err "Sistema operativo non riconosciuto."
fi
ok "OS rilevato: $OS"

# ── 1. Tailscale ─────────────────────────────────────────────────────────────
echo ""
echo "[ 1/4 ] Installazione Tailscale..."

if command -v tailscale &>/dev/null; then
  ok "Tailscale già installato: $(tailscale version | head -1)"
else
  case "$OS" in
    macos)
      if command -v brew &>/dev/null; then
        brew install tailscale
      else
        att "Installa Homebrew prima: https://brew.sh"
        att "Poi riesegui questo script."
        att "Oppure scarica Tailscale da: https://tailscale.com/download/mac"
        exit 1
      fi
      ;;
    debian)
      curl -fsSL https://tailscale.com/install.sh | sudo sh
      ;;
    fedora)
      sudo dnf install -y tailscale
      sudo systemctl enable --now tailscaled
      ;;
    arch)
      sudo pacman -S --noconfirm tailscale
      sudo systemctl enable --now tailscaled
      ;;
    *)
      curl -fsSL https://tailscale.com/install.sh | sudo sh
      ;;
  esac
  ok "Tailscale installato."
fi

# Avvia daemon se non attivo (Linux)
if [[ "$OS" != "macos" ]]; then
  sudo systemctl enable --now tailscaled 2>/dev/null || true
fi

# Autenticazione Tailscale
echo ""
att "Ora aprirà il browser per autenticarti su Tailscale (account gratuito)."
att "Vai su https://login.tailscale.com/start se il browser non si apre."
echo ""
read -rp "   Premi INVIO quando sei pronto..."

if [[ "$OS" == "macos" ]]; then
  sudo tailscale up --accept-routes
else
  sudo tailscale up --accept-routes
fi

TAILSCALE_IP=$(tailscale ip -4 2>/dev/null || echo "")
if [[ -n "$TAILSCALE_IP" ]]; then
  ok "Tailscale attivo! IP: $TAILSCALE_IP"
else
  att "IP Tailscale non ancora assegnato — riprova dopo l'autenticazione."
fi

# ── 2. Node.js >= 18 ─────────────────────────────────────────────────────────
echo ""
echo "[ 2/4 ] Verifica Node.js..."

NODE_OK=false
if command -v node &>/dev/null; then
  NODE_VER=$(node --version | tr -d 'v' | cut -d. -f1)
  if [[ "$NODE_VER" -ge 18 ]]; then
    ok "Node.js $(node --version) trovato."
    NODE_OK=true
  else
    att "Node.js $(node --version) troppo vecchio (serve >= 18)."
  fi
fi

if [[ "$NODE_OK" == "false" ]]; then
  case "$OS" in
    macos)
      brew install node
      ;;
    debian)
      curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
      sudo apt-get install -y nodejs
      ;;
    fedora)
      sudo dnf install -y nodejs npm
      ;;
    *)
      att "Installa Node.js 22 da: https://nodejs.org"
      exit 1
      ;;
  esac
  ok "Node.js installato: $(node --version)"
fi

# ── 3. Ollama ────────────────────────────────────────────────────────────────
echo ""
echo "[ 3/4 ] Installazione Ollama + modello qwen2.5:7b..."

if command -v ollama &>/dev/null; then
  ok "Ollama già installato: $(ollama --version 2>/dev/null | head -1)"
else
  curl -fsSL https://ollama.com/install.sh | sh
  ok "Ollama installato."
fi

# Avvia Ollama in background se non attivo
if ! pgrep -x ollama &>/dev/null; then
  att "Avvio Ollama in background..."
  ollama serve &>/tmp/ollama.log &
  sleep 3
fi

# Scarica il modello
echo ""
att "Scarico qwen2.5:7b (~4.7 GB, solo la prima volta)..."
ollama pull qwen2.5:7b
ok "Modello qwen2.5:7b pronto."

# ── 4. Progetto Node ─────────────────────────────────────────────────────────
echo ""
echo "[ 4/4 ] Setup progetto Node.js..."

PROGETTO_DIR="$HOME/assistente-gestionale"

if [[ -d "$PROGETTO_DIR/.git" ]]; then
  ok "Progetto già presente in $PROGETTO_DIR"
  cd "$PROGETTO_DIR"
  git pull --ff-only 2>/dev/null || att "git pull fallito — continuo con la versione locale."
else
  git clone https://github.com/granial/IA_PER_DATABASE_STATISTICI.git "$PROGETTO_DIR"
  cd "$PROGETTO_DIR"
fi

git checkout claude/busy-ptolemy-j82r2j 2>/dev/null || git checkout main 2>/dev/null || true

npm install
ok "Dipendenze npm installate."

# Crea database se non esiste
if [[ ! -f server/dati/gestionale.db ]]; then
  npm run crea-db
  ok "Database creato."
else
  ok "Database già presente."
fi

# Verifica setup
npm run verifica || true

# ── Script di avvio permanente ────────────────────────────────────────────────
cat > "$PROGETTO_DIR/avvia-server.sh" << 'AVVIO'
#!/usr/bin/env bash
# Avvia Ollama e il server Node. Riesegui dopo ogni riavvio del PC.
set -euo pipefail

PROGETTO_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROGETTO_DIR"

# Avvia Ollama se non attivo
if ! pgrep -x ollama &>/dev/null; then
  echo "Avvio Ollama..."
  ollama serve &>/tmp/ollama.log &
  sleep 3
fi

TAILSCALE_IP=$(tailscale ip -4 2>/dev/null || hostname -I | awk '{print $1}')
PORT="${PORT:-8787}"

echo ""
echo "════════════════════════════════════════════════"
echo "  Server assistente gestionale avviato"
echo ""
echo "  Dal portatile (Tailscale):  http://$TAILSCALE_IP:$PORT/"
echo "  Rete locale:                http://$(hostname -I | awk '{print $1}'):$PORT/"
echo "════════════════════════════════════════════════"
echo ""

node server/server.mjs
AVVIO
chmod +x "$PROGETTO_DIR/avvia-server.sh"
ok "Script di avvio creato: $PROGETTO_DIR/avvia-server.sh"

# ── Riepilogo finale ──────────────────────────────────────────────────────────
echo ""
echo "════════════════════════════════════════════════════════"
echo -e "  ${VERDE}Setup PC FISSO completato!${RESET}"
echo ""
TAILSCALE_IP=$(tailscale ip -4 2>/dev/null || echo "N/D (autenticati prima)")
echo "  IP Tailscale: $TAILSCALE_IP"
echo "  Porta server: 8787"
echo ""
echo "  Per avviare il server:"
echo "    cd $PROGETTO_DIR"
echo "    bash avvia-server.sh"
echo ""
echo "  Installa Tailscale anche sul portatile:"
echo "    bash setup/setup-portatile.sh"
echo "════════════════════════════════════════════════════════"
echo ""
