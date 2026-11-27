#!/usr/bin/env bash
# setup-portatile.sh — Configura il portatile come CLIENT che si connette al server del fisso.
# Installa solo Tailscale (non serve Ollama né Node sul portatile).
#
# Esegui con:  bash setup/setup-portatile.sh
# Richiede: Ubuntu/Debian/Fedora oppure macOS con Homebrew

set -euo pipefail

VERDE='\033[0;32m'; GIALLO='\033[1;33m'; ROSSO='\033[0;31m'; RESET='\033[0m'
ok()  { echo -e "${VERDE}✓${RESET} $*"; }
att() { echo -e "${GIALLO}!${RESET} $*"; }
err() { echo -e "${ROSSO}✗${RESET} $*"; exit 1; }

echo ""
echo "════════════════════════════════════════════════════════"
echo "  Setup PORTATILE — Client Tailscale"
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
echo "[ 1/2 ] Installazione Tailscale..."

if command -v tailscale &>/dev/null; then
  ok "Tailscale già installato: $(tailscale version | head -1)"
else
  case "$OS" in
    macos)
      if command -v brew &>/dev/null; then
        brew install tailscale
      else
        echo ""
        att "Su macOS puoi installare Tailscale dall'App Store (è gratuito):"
        att "  https://apps.apple.com/app/tailscale/id1475387142"
        att "Oppure installa Homebrew (https://brew.sh) e riesegui."
        echo ""
        read -rp "   Premi INVIO dopo aver installato Tailscale dall'App Store..."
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

# Autenticazione — usa lo stesso account del fisso
echo ""
att "Ora aprirà il browser per autenticarti su Tailscale."
att "IMPORTANTE: accedi con lo STESSO account usato sul PC fisso!"
att "  → https://login.tailscale.com/start"
echo ""
read -rp "   Premi INVIO quando sei pronto..."

if [[ "$OS" == "macos" ]]; then
  sudo tailscale up --accept-routes 2>/dev/null || tailscale up --accept-routes
else
  sudo tailscale up --accept-routes
fi

TAILSCALE_IP=$(tailscale ip -4 2>/dev/null || echo "")
if [[ -n "$TAILSCALE_IP" ]]; then
  ok "Tailscale attivo! IP di questo portatile: $TAILSCALE_IP"
else
  att "IP non ancora assegnato. Verifica l'autenticazione."
fi

# ── 2. Trova l'IP del fisso ───────────────────────────────────────────────────
echo ""
echo "[ 2/2 ] Ricerca del PC fisso sulla rete Tailscale..."
echo ""

# Lista i dispositivi connessi
DISPOSITIVI=$(tailscale status 2>/dev/null || echo "")
if [[ -n "$DISPOSITIVI" ]]; then
  echo "  Dispositivi connessi alla tua rete Tailscale:"
  echo ""
  echo "$DISPOSITIVI" | grep -v "^#" | head -20 | while IFS= read -r line; do
    echo "    $line"
  done
  echo ""
fi

echo "  Inserisci l'IP Tailscale del PC fisso (lo trovi nell'output sopra"
echo "  o su https://login.tailscale.com/admin/machines dopo il login):"
echo ""
read -rp "  IP del fisso (es. 100.64.0.1): " IP_FISSO

if [[ -z "$IP_FISSO" ]]; then
  att "IP non inserito. Puoi trovarlo su https://login.tailscale.com/admin/machines"
  IP_FISSO="<IP-del-fisso>"
fi

# ── Crea scorciatoia nel browser ──────────────────────────────────────────────
URL_SERVER="http://${IP_FISSO}:8787/"

echo ""
ok "URL del server gestionale: $URL_SERVER"

# Crea uno script di apertura rapida
cat > "$HOME/apri-gestionale.sh" << APRI
#!/usr/bin/env bash
# Apre il gestionale sul PC fisso tramite Tailscale
URL="$URL_SERVER"
echo "Apertura: \$URL"
if command -v xdg-open &>/dev/null; then
  xdg-open "\$URL"
elif command -v open &>/dev/null; then
  open "\$URL"
else
  echo "Apri manualmente: \$URL"
fi
APRI
chmod +x "$HOME/apri-gestionale.sh"
ok "Scorciatoia creata: ~/apri-gestionale.sh"

# ── Riepilogo finale ──────────────────────────────────────────────────────────
echo ""
echo "════════════════════════════════════════════════════════"
echo -e "  ${VERDE}Setup PORTATILE completato!${RESET}"
echo ""
echo "  Assicurati che sul PC fisso il server sia avviato:"
echo "    bash avvia-server.sh"
echo ""
echo "  Dal portatile, apri il browser su:"
echo -e "  ${VERDE}$URL_SERVER${RESET}"
echo ""
echo "  Oppure esegui: bash ~/apri-gestionale.sh"
echo "════════════════════════════════════════════════════════"
echo ""
