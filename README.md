# PosePilot — Front

Écrans de pilotage des prestations de pose réalisées par des artisans partenaires :
liste des interventions, détail avec planification, artisans. Projet de démonstration
(nom fictif). Le front n'embarque aucune règle métier : il affiche ce que l'API autorise.

React 19 · Vite 8 · TypeScript strict · TanStack Query 5 · Vitest

## Lancer

```bash
npm ci
(cd ../posepilot-api && docker compose up -d postgres api)
npm run dev
```

Ou l'ensemble en conteneurs : `docker compose up --build` depuis `../posepilot-api`, puis http://localhost:3000.

## Tester

```bash
npm run lint && npm run typecheck && npm test && npm run build
bash scripts/check-harness.sh    # specs, critères d'acceptation, contrat
```

## Où lire

- [AGENTS.md](AGENTS.md) : règles du dépôt, pour les humains et les agents (Copilot, OpenCode, Claude Code).
- [docs/contrat-api.md](docs/contrat-api.md) : contrat API, copie identique de celui du back.
- [specs/](specs/) : une spec par dossier (spec, plan, tâches, suivi) ; en cours : `002-rendez-vous-concurrence`.
- [tasks/todo.md](tasks/todo.md) et [tasks/lessons.md](tasks/lessons.md).
