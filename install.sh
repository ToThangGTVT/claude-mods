#!/bin/bash
# Cài các mod trong dự án này cho Claude Code (cấp user, mọi phiên đều nạp).
# Chạy lại bao nhiêu lần cũng được.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SETTINGS="$HOME/.claude/settings.json"
MARKET="claude-mods"

echo "==> Gỡ bản cài cũ từ ~/.claude/local-mods (nếu có)"
claude plugin uninstall chat-history@local-mods --scope user >/dev/null 2>&1 || true
claude plugin marketplace remove local-mods >/dev/null 2>&1 || true

echo "==> Thêm marketplace $MARKET từ $ROOT"
if ! claude plugin marketplace list 2>/dev/null | grep -q "$MARKET"; then
  claude plugin marketplace add "$ROOT"
fi

echo "==> Cài chat-history"
claude plugin install "chat-history@$MARKET" --scope user || true

echo "==> Trỏ status line vào $ROOT/statusline/statusline.sh"
mkdir -p "$(dirname "$SETTINGS")"
[ -f "$SETTINGS" ] || echo '{}' > "$SETTINGS"
cp "$SETTINGS" "$SETTINGS.bak"
tmp="$(mktemp)"
jq --arg cmd "bash $ROOT/statusline/statusline.sh" \
  '.statusLine = { "type": "command", "command": $cmd }' "$SETTINGS" > "$tmp"
mv "$tmp" "$SETTINGS"

echo
claude plugin list 2>/dev/null | grep -A4 "chat-history" || true
echo
echo "Xong. Trong Claude Code chạy /reload-plugins (hoặc mở lại claude)."
echo "Bản sao settings cũ: $SETTINGS.bak"
