# Broker Prompt Lab

Local, execution-free utility for 40 approved prompts (25 loan broker + 15 business funding). React, TypeScript, Vite. The app consumes a local, generated snapshot of the immutable AI Agent Arsenal `loan-broker-ai-playbook` v1.0.0 package. `data/source-lock.json` records its full source commit and SHA-256 hashes; the app does not fetch GitHub at runtime.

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

Canonical package files are vendored under `data/packages/loan-broker-ai-playbook/`. `src/data/registry.json` and `src/data/workflows.json` are generated consumer artifacts protected by the same source lock. Do not edit prompt copy or these generated artifacts separately. Builder and master inputs live in React state only. Favorite IDs are stored in local storage. No backend, model call, CRM write, analytics, or lead capture is included.

## Import or upgrade a collection

Use the importer with a semantic version and full immutable Arsenal commit SHA. The initial import is pinned to merged Arsenal commit `a66cc61151134e96e4390de32ccb8229dbe4d651`:

```bash
npm run import:package -- --repo JFeimster/ai-agent-arsenal --path ai-tools/prompts/loan-broker-ai-playbook --version 1.0.0 --commit a66cc61151134e96e4390de32ccb8229dbe4d651
```

The command fetches only files at that commit, checks the canonical JSON Schema and source hashes, and writes a local source package, provenance record, consumer files, and lock. A full upgrade command and configurable output paths are documented in [the importer guide](docs/prompt-package-import.md). Review content changes before passing `--allow-content-changes`. Runtime builds and source validation use only the vendored files and do not require GitHub.

## Routes

`/`, `/prompts`, five category routes, `/builder`, `/master-prompt`, `/workflows`, `/playbook`, `/embed`, `/privacy`, `/about`. `/prompts?prompt=LB-001` opens a prompt directly; `/builder?prompt=LB-001` selects it.

The workflow exports raw approved instructions for human review. It does not execute them.

Phase 3 adds the independently version-pinned business funding collection and keeps the original broker package unchanged. See `docs/prompt-package-import.md`.
