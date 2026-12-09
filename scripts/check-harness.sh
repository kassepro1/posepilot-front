#!/usr/bin/env bash
# Harnais du dépôt, exécuté en CI (job « harness ») et à la main : bash scripts/check-harness.sh
# Vérifie : 1) chaque specs/*/ contient spec.md, plan.md, tasks.md, tracking.md ;
#           2) chaque AC-xx d'un spec.md est cité par au moins un test (src/**/*.test.ts(x)) ;
#           3) les liens relatifs d'AGENTS.md pointent sur des fichiers existants ;
#           4) le bloc CONTRAT est identique dans les deux dépôts (s'ils sont côte à côte).
# Sortie : 0 = vert ; 1 = rouge, avec une ligne « ECHEC » par défaut constaté.
set -uo pipefail
cd "$(dirname "$0")/.."

fail=0
err() { echo "ECHEC : $*" >&2; fail=1; }

ac_cited() { grep -rqE --include='*.test.ts' --include='*.test.tsx' "\b$1\b" src 2>/dev/null; }

MY_PLAN=specs/001-ecrans-pilotage/plan.md
OTHER_PLAN=../posepilot-api/specs/001-interventions-api/plan.md

# 1 et 2 — specs complètes, critères prouvés
shopt -s nullglob
specs=(specs/*/)
(( ${#specs[@]} )) || err "aucun dossier dans specs/ : pas de code sans spec."
for dir in "${specs[@]}"; do
  for f in spec.md plan.md tasks.md tracking.md; do
    [[ -s $dir$f ]] || err "$dir$f manquant ou vide."
  done
  [[ -s ${dir}spec.md ]] || continue
  acs=$(grep -oE '\bAC-[0-9]{2,}\b' "${dir}spec.md" | sort -u)
  [[ -n $acs ]] || err "${dir}spec.md ne contient aucun critère AC-xx."
  for ac in $acs; do
    ac_cited "$ac" || err "$ac (${dir}spec.md) n'est cité par aucun test."
  done
done

# 3 — liens relatifs d'AGENTS.md
if [[ -f AGENTS.md ]]; then
  while IFS= read -r link; do
    case $link in http://*|https://*|mailto:*|\#*) continue ;; esac
    [[ -e ${link%%#*} ]] || err "AGENTS.md pointe sur « $link », qui n'existe pas."
  done < <(grep -oE '\]\([^)]+\)' AGENTS.md | sed -E 's/^\]\(//; s/\)$//')
else
  err "AGENTS.md manquant."
fi

# 4 — contrat API identique dans les deux dépôts
contract() { sed -n '/<!-- CONTRAT:DEBUT -->/,/<!-- CONTRAT:FIN -->/p' "$1"; }
if [[ -z $(contract "$MY_PLAN" 2>/dev/null) ]]; then
  err "$MY_PLAN : bloc CONTRAT introuvable (marqueurs CONTRAT:DEBUT / CONTRAT:FIN)."
elif [[ -f $OTHER_PLAN ]]; then
  diff <(contract "$MY_PLAN") <(contract "$OTHER_PLAN") >/dev/null \
    || err "le contrat diffère entre $MY_PLAN et $OTHER_PLAN (diff des deux blocs CONTRAT)."
else
  echo "note : $OTHER_PLAN absent, comparaison du contrat ignorée."
fi

if (( fail )); then
  echo "check-harness : ROUGE" >&2
  exit 1
fi
echo "check-harness : VERT"
