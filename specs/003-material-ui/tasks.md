# Tâches 003 — Passage à Material UI et CSP à nonce (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : test qui cite l'AC d'abord, vu rouge, puis code, vu vert ; preuve dans le suivi.

- [x] T01 — Spec, plan, tâches, suivi ; dépendances MUI installées, sources lues. (tous)
- [x] T02 — Tests AC-30 à AC-33 écrits et vus rouges. (AC-30, AC-31, AC-32, AC-33)
- [x] T03 — `theme.ts`, cache Emotion à nonce, `main.tsx`, `render.tsx` sous `ThemeProvider`. (AC-30, AC-32)
- [x] T04 — `shared/ui` et `Layout` en MUI ; `Field.tsx` et `theme.css` supprimés. (AC-32, AC-33)
- [x] T05 — Écrans interventions et artisans en MUI ; tests adaptés au DOM, aucun affaibli. (AC-01 à AC-29, AC-33)
- [x] T06 — nginx `sub_filter` + CSP à nonce, `index.html`. (AC-31)
- [x] T07 — Commande complète, audit, harnais, image Docker et `curl` ; taille du bundle. (tous)
- [x] T08 — `AGENTS.md`, `tasks/lessons.md`, `tasks/todo.md`. (tous)
- [x] T09 — Revue visuelle contre le vrai back (orchestrateur).
