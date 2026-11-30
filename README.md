# Broker Prompt Lab

Local, execution-free utility for 25 approved loan broker prompts. React, TypeScript, Vite. The registry is a vendored snapshot of the local Arsenal candidate package; `data/source-lock.json` records its SHA-256 and the approved article provenance. The Arsenal commit is pending.

## Run

```bash
npm ci
npm run validate:source
npm run typecheck
npm run lint
npm test
npm run build
npm run dev
```

Production output is `dist/`. `vercel.json` supplies an SPA fallback, but no project or deployment is created by these commands. All pages default to `noindex,nofollow` until a production canonical host and indexing are approved.

## Data and privacy

`src/data/registry.json` and `src/data/workflows.json` are read-only local artifacts. Re-import from a published immutable Arsenal version and update the hash lock together; do not edit prompt copy here. Builder and master inputs live in React state only. Favorite IDs are stored in local storage. No backend, model call, CRM write, analytics, or lead capture is included.

## Routes

`/`, `/prompts`, five category routes, `/builder`, `/master-prompt`, `/workflows`, `/playbook`, `/embed`, `/privacy`, `/about`. `/prompts?prompt=LB-001` opens a prompt directly; `/builder?prompt=LB-001` selects it.

The workflow exports raw approved instructions for human review. It does not execute them.
