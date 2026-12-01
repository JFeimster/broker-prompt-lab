# Version-pinned prompt package importer

The importer turns an immutable Arsenal package into a local source snapshot and consumer artifacts. It runs during development only. The app build and browser read local files and never request GitHub.

## Import a package

Pass the GitHub repository, package path, package version, and full 40-character commit SHA:

```bash
npm run import:package -- --repo JFeimster/ai-agent-arsenal --path ai-tools/prompts/loan-broker-ai-playbook --version 1.0.0 --commit a66cc61151134e96e4390de32ccb8229dbe4d651
```

The command fetches the package files at that commit and then:

1. Validates `prompts.json` with the package's declared JSON Schema.
2. Checks metadata, prompt variables, categories, master instructions, workflow references, human review requirements, and the approved article hash.
3. Compares same-collection prompt records and master paragraphs with the current consumer snapshot. Changed copy stops the import by default. After reviewing an approved copy change, pass `--allow-content-changes`.
4. Writes canonical package files and provenance under `data/packages/<collection-id>/`, then regenerates `src/data/registry.json`, `src/data/workflows.json`, and `data/source-lock.json`.
5. Omits `approved-article.md` from the vendored package. The importer fetches it at the pinned commit and verifies its SHA-256 against collection metadata; the source hash remains in provenance and the lock.

Do not edit vendored or generated prompt content by hand. The only prompt source is the canonical package. The app registry is a generated projection for the current consumer.

## Upgrading

Select the new published package version and its immutable commit SHA. Run the same command with those values. If prompts or master paragraphs changed, review the canonical diff and use `--allow-content-changes` to confirm that content change. A different collection ID requires `--replace-collection` after reviewing that the app should switch collections.

All consumer paths can be set for reuse from another application:

```bash
npm run import:package -- --repo OWNER/REPOSITORY --path path/to/collection --version 1.2.0 --commit FULL_40_CHARACTER_SHA --package-dir data/packages/collection-id --registry-output src/data/registry.json --workflows-output src/data/workflows.json --lock-file data/source-lock.json
```

Applications can also consume the vendored canonical `prompts.json`, `collection.json`, and `workflows.json` directly instead of generating the Broker Prompt Lab registry projection. Keep their package and source lock in that application's repository so builds remain independent of GitHub availability.

## Validation and provenance

`npm run validate:source` is offline. It checks the pinned source identity, every vendored package file hash, the provenance record, the canonical schema, and the generated consumer artifact hashes. CI therefore validates the committed snapshot without reaching GitHub. `data/source-lock.json` and `data/packages/<collection-id>/provenance.json` record the repository, source path, immutable commit, version, source file hashes, and consumer artifact hashes.

The core importer is in `scripts/lib/prompt-package-importer.mjs`; the CLI is a thin wrapper. Its CLI supports output-path overrides for consumer applications while preserving the same commit, schema, hash, and copy-preservation checks.

## Add a reviewed collection without replacing the broker package

```bash
npm run import:package -- --repo JFeimster/ai-agent-arsenal --path ai-tools/prompts/business-funding-ai-prompts --version 1.0.0 --commit 39a3f837924554b3fa46b945d5a03ff7acee3e3c --add-collection
```

The additive switch derives independent package and consumer paths and stores an independent source lock alongside the package. The original source lock and original 25 prompts are unchanged. Validation checks both sets offline, including unique IDs and slugs; explicit public allowlisting is still required before rendering. No draft content belongs in this repository.
