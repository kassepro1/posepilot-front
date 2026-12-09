#!/usr/bin/env bash
# Harnais du dépôt, exécuté en CI (job « harness ») et à la main : bash scripts/check-harness.sh
# Vérifie : 1) chaque specs/*/ contient spec.md, plan.md, tasks.md, tracking.md ;
#           2) chaque AC-xx d'un spec.md est cité par au moins un test (src/**/*.test.ts(x)) et n'est défini que par une spec ;
#           3) les liens relatifs d'AGENTS.md pointent sur des fichiers existants ;
#           4) docs/contrat-api.md est identique dans les deux dépôts (s'ils sont côte à côte)
#              et aucun plan ne porte de seconde copie du contrat ;
#           5) aucune ancienne valeur française de Trade dans src/ (hors labels.ts).
# Sortie : 0 = vert ; 1 = rouge, avec une ligne « ECHEC » par défaut constaté.
set -uo pipefail
cd "$(dirname "$0")/.."

fail=0
err() { echo "ECHEC : $*" >&2; fail=1; }

ac_cited() { grep -rqE --include='*.test.ts' --include='*.test.tsx' "\b$1\b" src 2>/dev/null; }

CONTRACT=docs/contrat-api.md
OTHER_CONTRACT=../posepilot-api/docs/contrat-api.md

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

# 2 bis — un identifiant AC-xx n'est défini que par une seule spec du dépôt (ligne « **AC-xx — … »)
for ac in $(grep -hoE '^\*\*AC-[0-9]{2,}\b' specs/*/spec.md </dev/null 2>/dev/null | tr -d '*' | sort | uniq -d); do
  err "$ac est défini par plusieurs specs : la numérotation continue d'une spec à l'autre."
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

# 4 — contrat API : un seul fichier, identique dans les deux dépôts, et aucune seconde copie dans un plan
if [[ ! -s $CONTRACT ]]; then
  err "$CONTRACT manquant ou vide : c'est la seule source du contrat API."
elif [[ -f $OTHER_CONTRACT ]]; then
  cmp -s "$CONTRACT" "$OTHER_CONTRACT" \
    || err "le contrat diffère entre $CONTRACT et $OTHER_CONTRACT (diff des deux fichiers)."
else
  # En CI (variable CI posée par GitHub Actions), l'autre dépôt est extrait : son absence est un défaut.
  [[ -n ${CI:-} ]] && err "$OTHER_CONTRACT absent en CI : extraire l'autre dépôt à côté." \
    || echo "note : $OTHER_CONTRACT absent, comparaison du contrat ignorée."
fi
for plan in specs/*/plan.md; do
  grep -q -- '<!-- CONTRAT:' "$plan" \
    && err "$plan contient un bloc CONTRAT : le contrat ne vit que dans $CONTRACT."
done

# 5 — code en anglais : plus aucune ancienne valeur française de Trade dans le code
#     (hors table de traduction : fichiers labels.ts)
OLD_TRADES='\b(CUISINE|SALLE_DE_BAIN|MENUISERIE|REVETEMENT_SOL)\b'
while IFS= read -r file; do
  err "valeur française de Trade dans $file (KITCHEN, BATHROOM, CARPENTRY, FLOORING)."
done < <(grep -rlE "$OLD_TRADES" src --exclude=labels.ts 2>/dev/null | sort)

if (( fail )); then
  echo "check-harness : ROUGE" >&2
  exit 1
fi
echo "check-harness : VERT"
