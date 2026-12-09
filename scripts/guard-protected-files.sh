#!/usr/bin/env bash
# Garde-fou exécuté AVANT un appel d'outil d'agent (hook PreToolUse, voir .claude/settings.json).
# Entrée : le JSON de l'appel sur stdin (tool_name, tool_input.file_path | tool_input.command).
# Sortie : 0 = laisser passer ; 2 = bloquer (le message sur stderr est renvoyé à l'agent).
# Bloque : 1) toute écriture d'un fichier .env* (sauf .env.example) ;
#          2) toute modification d'une migration Flyway V*__*.sql déjà commitée ;
#          3) toute commande shell qui nomme un fichier .env* (sauf .env.example).
# Limite connue : le point 3 est une heuristique sur le texte de la commande. Le filet
# réel contre une migration modifiée par le shell est scripts/check-harness.sh en CI.
set -uo pipefail

block() { echo "BLOQUÉ (guard-protected-files) : $1" >&2; exit 2; }

command -v jq >/dev/null 2>&1 || block "jq est introuvable : la garde ne peut pas lire l'appel, elle refuse par défaut."

input=$(cat)
tool=$(jq -r '.tool_name // empty' <<<"$input") || block "entrée JSON illisible."
root=${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/.." && pwd)}

if [[ $tool == "Bash" ]]; then
  cmd=$(jq -r '.tool_input.command // empty' <<<"$input")
  cmd=${cmd//.env.example/}
  if grep -Eq "(^|[[:space:]/'\"=<>(])\.env(\.[[:alnum:]_-]+)?($|[[:space:]'\";|&<>)])" <<<"$cmd"; then
    block "la commande touche un fichier .env. Les secrets ne se lisent ni ne s'écrivent par un agent ; demander à l'humain."
  fi
  exit 0
fi

path=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // empty' <<<"$input")
[[ -z $path ]] && exit 0
base=$(basename "$path")

if [[ $base == .env || ( $base == .env.* && $base != .env.example ) ]]; then
  block "$base est un fichier de secrets. Documenter la variable dans .env.example et demander à l'humain de renseigner sa valeur."
fi

if [[ $path == *db/migration/* && $base == V*__*.sql ]]; then
  rel=$(realpath -m --relative-to="$root" "$path")
  if git -C "$root" cat-file -e "HEAD:$rel" 2>/dev/null; then
    block "$rel est une migration Flyway déjà commitée : elle ne se modifie plus (somme de contrôle). Créer une nouvelle migration V<n+1>__description.sql."
  fi
fi
exit 0
