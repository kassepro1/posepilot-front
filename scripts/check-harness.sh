#!/usr/bin/env bash
# Harnais du dépôt, exécuté en CI (job « harness ») et à la main : bash scripts/check-harness.sh
# Vérifie : 1) chaque specs/*/ contient spec.md, plan.md, tasks.md, tracking.md ;
#           2) chaque AC-xx d'un spec.md est cité par au moins un test (src/**/*.test.ts(x)) et n'est défini que par une spec ;
#              une spec au statut « à faire » (pas commencée) est signalée, pas exigée (contrôle 2 ter) ;
#           3) les liens relatifs d'AGENTS.md pointent sur des fichiers existants ;
#           4) docs/contrat-api.md est identique dans les deux dépôts (s'ils sont côte à côte)
#              et aucun plan ne porte de seconde copie du contrat ;
#           5) aucune ancienne valeur française de Trade dans src/ (hors labels.ts) ;
#           6) matrice OWASP d'AGENTS.md §4 septies : pas de « non couvert », une preuve automatique par ligne ;
#           7) aucune espace insécable littérale (U+00A0, U+202F) dans src/ ni e2e/ : séquences d'échappement (leçons L20, L26).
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
todo_specs=0
for dir in "${specs[@]}"; do
  for f in spec.md plan.md tasks.md tracking.md; do
    [[ -s $dir$f ]] || err "$dir$f manquant ou vide."
  done
  [[ -s ${dir}spec.md ]] || continue
  acs=$(grep -oE '\bAC-[0-9]{2,}\b' "${dir}spec.md" | sort -u)
  [[ -n $acs ]] || err "${dir}spec.md ne contient aucun critère AC-xx."
  # 2 ter — spec « à faire » (ligne « Statut : **à faire** ») : ses critères ne sont pas encore exigés,
  #   et le harnais le DIT (ligne « note » + verdict). L'exemption tombe d'elle-même dès que
  #   l'implémentation commence : un seul de ses AC cité par un test, ou une tâche T cochée, et tous
  #   ses AC sont exigés comme pour toute autre spec. Elle ne couvre que la citation des AC.
  if grep -qE '^Statut : \*\*à faire\*\*' "${dir}spec.md"; then
    own=$(grep -oE '^\*\*AC-[0-9]{2,}\b' "${dir}spec.md" | tr -d '*' | sort -u)
    started=""
    for ac in $own; do ac_cited "$ac" && started+=" $ac"; done
    grep -qE '^- \[x\] T[0-9]' "${dir}tasks.md" 2>/dev/null && started+=" tâche-cochée"
    if [[ -z $started ]]; then
      echo "note : ${dir} est « à faire » : $(wc -w <<<"$own") critères pas encore prouvés par un test."
      todo_specs=$((todo_specs + 1))
      continue
    fi
    err "${dir}spec.md dit « à faire » alors que l'implémentation a commencé ($started ) : passer le statut à « à coder »."
  fi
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

# 6 — matrice OWASP d'AGENTS.md (§4 septies) : aucune ligne « non couvert », et chaque ligne cite une preuve
#     automatique (un AC-xx, ESLint, gitleaks, npm audit ou le contrôle SRI du build)
owasp=$(awk '/^## 4 septies/{on=1; next} /^## /{on=0} on && /^\| A[0-9]/' AGENTS.md)
[[ -n $owasp ]] || err "AGENTS.md §4 septies : matrice OWASP introuvable."
while IFS= read -r row; do
  [[ -z $row ]] && continue
  proof=$(awk -F'|' '{print $(NF-1)}' <<<"$row")
  grep -qi 'non couvert' <<<"$row" && err "AGENTS.md §4 septies : « non couvert » interdit : ${row:0:60}…"
  grep -qE 'AC-[0-9]+|ESLint|gitleaks|npm audit|sri\.mjs' <<<"$proof" \
    || err "AGENTS.md §4 septies : ligne sans preuve automatique : ${row:0:60}…"
done <<<"$owasp"

# 7 — espaces insécables invisibles : écrites par un outil à la place de leur séquence d'échappement (L20, revenue en 010)
while IFS= read -r file; do
  err "espace insécable littérale dans $file : écrire \\u00a0 ou \\u202f (leçon L20)."
done < <(grep -rlP '[\x{00a0}\x{202f}]' src e2e 2>/dev/null | grep -v node_modules | sort)

if (( fail )); then
  echo "check-harness : ROUGE" >&2
  exit 1
fi
if (( todo_specs )); then
  echo "check-harness : VERT — $todo_specs spec(s) « à faire », non vérifiée(s) : leurs AC seront exigés dès le premier test ou la première tâche cochée."
else
  echo "check-harness : VERT"
fi
