#!/bin/bash
# Cài các mod trong dự án này cho Claude Code (cấp user, mọi phiên đều nạp).
# Chạy lại bao nhiêu lần cũng được.
#
#   bash install.sh                  cài vào mọi thư mục cấu hình Claude tìm thấy
#   bash install.sh DIR [DIR ...]    chỉ cài vào các thư mục đã chỉ định
#
# Tự tìm: $CLAUDE_CONFIG_DIR, ~/.claude và mọi ~/.claude-* trông giống thư mục
# cấu hình Claude (có history.jsonl, projects/ hoặc plugins/). Không thấy thư mục
# nào thì dùng mặc định ~/.claude.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MARKET="claude-mods"
DEFAULT_DIR="$HOME/.claude"

is_claude_dir() {
  [ -d "$1" ] && { [ -e "$1/history.jsonl" ] || [ -d "$1/projects" ] || [ -d "$1/plugins" ]; }
}

# Danh sách thư mục, bỏ trùng (so theo đường dẫn thật).
DIRS=()
add_dir() {
  local real d
  real="$(cd "$1" 2>/dev/null && pwd -P)" || return 0
  for d in ${DIRS[@]+"${DIRS[@]}"}; do
    [ "$(cd "$d" && pwd -P)" = "$real" ] && return 0
  done
  DIRS+=("$1")
}

if [ $# -gt 0 ]; then
  for d in "$@"; do
    mkdir -p "$d"
    add_dir "$d"
  done
else
  if [ -n "${CLAUDE_CONFIG_DIR:-}" ]; then
    if [ -d "$CLAUDE_CONFIG_DIR" ]; then
      add_dir "$CLAUDE_CONFIG_DIR"
    else
      echo "!! CLAUDE_CONFIG_DIR=$CLAUDE_CONFIG_DIR không tồn tại, bỏ qua"
    fi
  fi
  for d in "$DEFAULT_DIR" "$HOME"/.claude-*; do
    is_claude_dir "$d" && add_dir "$d"
  done
  if [ ${#DIRS[@]} -eq 0 ]; then
    mkdir -p "$DEFAULT_DIR"
    add_dir "$DEFAULT_DIR"
  fi
fi

echo "==> Sẽ cài vào ${#DIRS[@]} thư mục:"
printf '    %s\n' "${DIRS[@]}"

SUMMARY=()

install_into() {
  local dir="$1" settings="$1/settings.json" backup tmp

  # ~/.claude là mặc định: chạy claude không đặt CLAUDE_CONFIG_DIR để giữ đúng
  # chỗ lưu cấu hình mặc định. Thư mục khác thì đặt biến này.
  if [ "$(cd "$dir" && pwd -P)" = "$(cd "$DEFAULT_DIR" 2>/dev/null && pwd -P)" ]; then
    unset CLAUDE_CONFIG_DIR
  else
    export CLAUDE_CONFIG_DIR="$dir"
  fi

  echo
  echo "######## $dir"

  echo "==> Gỡ bản cài cũ local-mods (nếu có)"
  claude plugin uninstall chat-history@local-mods --scope user >/dev/null 2>&1 || true
  claude plugin marketplace remove local-mods >/dev/null 2>&1 || true

  echo "==> Thêm marketplace $MARKET từ $ROOT"
  if ! claude plugin marketplace list 2>/dev/null | grep -q "$MARKET"; then
    claude plugin marketplace add "$ROOT" || echo "!! Không thêm được marketplace"
  fi

  echo "==> Cài chat-history"
  claude plugin install "chat-history@$MARKET" --scope user || true

  echo "==> Trỏ status line vào $ROOT/statusline/statusline.sh"
  if [ -f "$settings" ]; then
    # Mỗi lần chạy một bản sao riêng, không đè bản sao của lần trước.
    backup="$settings.bak.$(date +%Y%m%d-%H%M%S)"
    cp -p "$settings" "$backup" || { echo "!! Không sao lưu được $settings, để nguyên"; return 1; }
    echo "    Bản cũ: $backup"
  else
    echo '{}' > "$settings"
  fi
  tmp="$(mktemp)"
  if jq --arg cmd "bash $ROOT/statusline/statusline.sh" \
       '.statusLine = { "type": "command", "command": $cmd }' "$settings" > "$tmp"; then
    cat "$tmp" > "$settings"
  else
    echo "!! $settings không phải JSON hợp lệ, để nguyên"
    rm -f "$tmp"
    return 1
  fi
  rm -f "$tmp"
}

# Mỗi thư mục chạy trong subshell riêng: biến môi trường không lẫn sang nhau,
# một thư mục lỗi không chặn các thư mục còn lại.
FAILED=()
for d in "${DIRS[@]}"; do
  if ( install_into "$d" ); then SUMMARY+=("$d"); else FAILED+=("$d"); fi
done

echo
echo "Xong. Trong từng phiên Claude Code chạy /reload-plugins (hoặc mở lại claude)."
if [ ${#SUMMARY[@]} -gt 0 ]; then
  echo "Đã cài:"
  printf '    %s\n' "${SUMMARY[@]}"
fi
if [ ${#FAILED[@]} -gt 0 ]; then
  echo "Lỗi:"
  printf '    %s\n' "${FAILED[@]}"
  exit 1
fi
