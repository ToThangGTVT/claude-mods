#!/bin/bash
# Claude Code status line: model (effort) | dir | ctx bar | 5h bar | 7d bar
input=$(cat)

RST=$'\e[0m'; DIM=$'\e[2m'
GREEN=$'\e[32m'; YELLOW=$'\e[33m'; RED=$'\e[31m'
WIDTH=10

model=$(echo "$input" | jq -r '.model.display_name // "--"')
effort=$(echo "$input" | jq -r '.effort.level // empty')
[ -n "$effort" ] && model="$model ${DIM}(${effort})${RST}"
dir=$(echo "$input" | jq -r '.workspace.current_dir // .cwd // empty')
dir=${dir:+$(basename "$dir")}
dir=${dir:---}

fmt_tok() {
  awk -v n="$1" 'BEGIN{ if (n>=1000000) printf "%.1fM", n/1000000; else if (n>=1000) printf "%.0fk", n/1000; else printf "%d", n }'
}

fmt_left() {
  local s=$(( $1 - $(date +%s) ))
  [ "$s" -lt 0 ] && s=0
  local d=$((s/86400)) h=$(((s%86400)/3600)) m=$(((s%3600)/60))
  if [ "$d" -gt 0 ]; then echo "${d}d${h}h"
  elif [ "$h" -gt 0 ]; then echo "${h}h${m}m"
  else echo "${m}m"; fi
}

# Colour by usage: <50 green, 50-79 yellow, >=80 red
color_for() {
  if [ "$1" -ge 80 ]; then echo "$RED"
  elif [ "$1" -ge 50 ]; then echo "$YELLOW"
  else echo "$GREEN"; fi
}

# Coloured bar + percent: $1 percent (may be empty or fractional)
bar() {
  if [ -z "$1" ]; then printf '%s%s%s --' "$DIM" "$(printf '░%.0s' $(seq 1 $WIDTH))" "$RST"; return; fi
  local p=$(printf '%.0f' "$1")
  [ "$p" -gt 100 ] && p=100; [ "$p" -lt 0 ] && p=0
  local filled=$(( (p * WIDTH + 50) / 100 ))
  [ "$p" -gt 0 ] && [ "$filled" -eq 0 ] && filled=1
  local empty=$(( WIDTH - filled )) c=$(color_for "$p") f="" e=""
  [ "$filled" -gt 0 ] && f=$(printf '█%.0s' $(seq 1 $filled))
  [ "$empty" -gt 0 ] && e=$(printf '░%.0s' $(seq 1 $empty))
  printf '%s%s%s%s%s%s %s%d%%%s' "$c" "$f" "$RST" "$DIM" "$e" "$RST" "$c" "$p" "$RST"
}

# Context
pct=$(echo "$input" | jq -r '.context_window.used_percentage // empty')
size=$(echo "$input" | jq -r '.context_window.context_window_size // empty')
# current context = tokens of the last request (total_input_tokens is the cumulative session total)
used=$(echo "$input" | jq -r '.context_window.current_usage | if . then ((.input_tokens // 0) + (.cache_creation_input_tokens // 0) + (.cache_read_input_tokens // 0)) else empty end')
if [ -z "$used" ] && [ -n "$pct" ] && [ -n "$size" ]; then
  used=$(awk -v p="$pct" -v s="$size" 'BEGIN{ printf "%d", p*s/100 }')
fi
ctx="ctx $(bar "$pct")"
[ -n "$pct" ] && [ -n "$used" ] && [ -n "$size" ] && ctx="$ctx ${DIM}$(fmt_tok "$used")/$(fmt_tok "$size")${RST}"

# Rate limit window: $1 label, $2 jq key
limit() {
  local p r out
  p=$(echo "$input" | jq -r ".rate_limits.$2.used_percentage // empty")
  r=$(echo "$input" | jq -r ".rate_limits.$2.resets_at // empty")
  out="$1 $(bar "$p")"
  [ -n "$p" ] && [ -n "$r" ] && out="$out ${DIM}$(fmt_left "${r%.*}")${RST}"
  echo "$out"
}

echo "$model | $dir | $ctx | $(limit 5h five_hour) | $(limit 7d seven_day)"
