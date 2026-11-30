import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsonBytes, validatePromptPackage } from './lib/prompt-package-importer.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => readFileSync(repoPath(relative));
const lock = JSON.parse(read('data/source-lock.json'));
const registryBytes = read('src/data/registry.json');
const registry = JSON.parse(registryBytes);
const workflowsBytes = read('src/data/workflows.json');
const workflows = JSON.parse(workflowsBytes);
const articlePath = repoPath('data/approved-article.md');
const articleBytes = existsSync(articlePath) ? readFileSync(articlePath) : null;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function assert(condition, message) { if (!condition) throw new Error(message); }
function repoPath(relative) {
  assert(typeof relative === 'string' && relative.length > 0 && !path.isAbsolute(relative), `Unsafe repository path: ${relative}`);
  const normalized = relative.replaceAll('\\', '/');
  assert(!normalized.split('/').some(part => !part || part === '.' || part === '..'), `Unsafe repository path: ${relative}`);
  const absolute = path.resolve(root, normalized);
  const rel = path.relative(root, absolute);
  assert(rel && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel), `Path escapes repository: ${relative}`);
  return absolute;
}

assert(lock.status === 'verified-version-pinned', 'Source lock is not an imported, version-pinned package');
assert(/^[a-f0-9]{40}$/i.test(lock.source_commit ?? ''), 'Source lock must contain a full immutable commit SHA');
assert(hash(registryBytes) === lock.registry_sha256, 'Registry snapshot hash differs from lock');
assert(hash(workflowsBytes) === lock.workflows_sha256, 'Workflow snapshot hash differs from lock');
assert(!articleBytes || hash(articleBytes) === lock.approved_article_sha256, 'Approved article hash differs from lock');
assert(registry.collection.source.sha256 === lock.approved_article_sha256, 'Article provenance differs from lock');
assert(registry.collection.id === lock.collection && registry.collection.version === lock.version, 'Consumer registry metadata differs from source lock');
assert(lock.source_repository === 'JFeimster/ai-agent-arsenal' && lock.source_path === 'ai-tools/prompts/loan-broker-ai-playbook', 'Unexpected canonical source repository or path');
assert(lock.source_artifact_path === 'approved-article.md', 'Canonical approved article provenance path differs');

const packageDirectory = lock.package_directory;
const packageFileNames = ['collection.json', 'prompts.json', 'prompts.schema.json', 'master-prompt.md', 'workflows.json'];
const packageFiles = new Map(packageFileNames.map(file => [file, read(`${packageDirectory}/${file}`)]));
const imported = validatePromptPackage(packageFiles, {
  version: lock.version,
  commit: lock.source_commit,
  repository: lock.source_repository,
  sourcePath: lock.source_path,
});
assert(imported.collection.id === lock.collection, 'Canonical package ID differs from source lock');
assert(imported.articleHash === null, 'Local package validation unexpectedly fetched an external article');
assert(lock.source_commit_url === `https://github.com/${lock.source_repository}/tree/${lock.source_commit}/${lock.source_path}`, 'Source commit URL is not pinned to the locked commit');
assert(lock.source_files_sha256['approved-article.md'] === lock.approved_article_sha256, 'Approved article source hash differs from the source lock');

for (const file of packageFileNames) {
  const sourceHash = lock.source_files_sha256[file];
  assert(sourceHash && hash(packageFiles.get(file)) === sourceHash, `Canonical source file hash differs from lock: ${file}`);
  const snapshotPath = `${packageDirectory}/${file}`;
  assert(lock.package_artifacts_sha256[snapshotPath] === hash(packageFiles.get(file)), `Package artifact hash differs from lock: ${file}`);
}
if (articleBytes) assert(hash(articleBytes) === lock.source_files_sha256['approved-article.md'], 'Local approved article differs from the pinned source hash');

const provenancePath = `${packageDirectory}/provenance.json`;
const provenanceBytes = read(provenancePath);
const provenance = JSON.parse(provenanceBytes);
assert(lock.package_artifacts_sha256[provenancePath] === hash(provenanceBytes), 'Package provenance hash differs from lock');
assert(provenance.format_version === 1, 'Unsupported package provenance format');
assert(provenance.collection.id === lock.collection && provenance.collection.version === lock.version, 'Package provenance collection differs from lock');
assert(provenance.source.repository === lock.source_repository && provenance.source.path === lock.source_path, 'Package provenance source differs from lock');
assert(provenance.source.commit === lock.source_commit && provenance.source.commit_url === lock.source_commit_url, 'Package provenance commit differs from lock');
assert(JSON.stringify(provenance.source_files_sha256) === JSON.stringify(lock.source_files_sha256), 'Package provenance source hashes differ from lock');

assert(hash(jsonBytes(imported.registry)) === hash(registryBytes), 'Consumer registry is not the generated canonical package artifact');
assert(hash(jsonBytes(imported.workflows)) === hash(workflowsBytes), 'Consumer workflows are not the generated canonical package artifact');
assert(lock.consumer_artifacts_sha256['src/data/registry.json'] === hash(registryBytes), 'Registry consumer artifact hash differs from lock');
assert(lock.consumer_artifacts_sha256['src/data/workflows.json'] === hash(workflowsBytes), 'Workflow consumer artifact hash differs from lock');

assert(registry.collection.prompt_count === 25 && registry.prompts.length === 25, 'Expected exactly 25 prompts');
assert(registry.collection.categories.length === 5, 'Expected five categories');
assert(registry.collection.master_prompt.paragraphs.length === 10, 'Expected ten master paragraphs');
assert(registry.collection.master_prompt.variables.length === 3, 'Expected three master fields');
const ids = new Set();
const article = articleBytes?.toString('utf8');
for (const prompt of registry.prompts) {
  assert(/^LB-\d{3}$/.test(prompt.id) && !ids.has(prompt.id), `Invalid or duplicate ID ${prompt.id}`);
  ids.add(prompt.id);
  assert(prompt.id === `LB-${String(prompt.number).padStart(3, '0')}`, `Number mismatch ${prompt.id}`);
  assert([prompt.title, prompt.use_case, prompt.template, prompt.expected_output].every(Boolean), `Missing content ${prompt.id}`);
  assert(prompt.human_review_required === true && prompt.variables.length > 0, `Invalid review/variables ${prompt.id}`);
  const placeholders = [...prompt.template.matchAll(/\[[^\]]+\]/g)].map(match => match[0]);
  const defined = prompt.variables.map(variable => variable.placeholder);
  assert(placeholders.length > 0 && placeholders.every(value => defined.includes(value)), `Unrecognized placeholder ${prompt.id}`);
  assert(defined.every(value => placeholders.includes(value)), `Unused variable ${prompt.id}`);
  assert(new Set(defined).size === defined.length, `Duplicate variable ${prompt.id}`);
  if (article) {
    assert(article.includes(prompt.template), `Template differs from approved article ${prompt.id}`);
    assert(article.includes(prompt.use_case) && article.includes(prompt.expected_output), `Use case or output differs from approved article ${prompt.id}`);
  }
}
for (const category of registry.collection.categories) {
  assert(category.prompt_ids.length === 5, `Category count ${category.id}`);
  assert(category.prompt_ids.every(id => ids.has(id) && registry.prompts.find(prompt => prompt.id === id)?.category === category.id), `Category references ${category.id}`);
}
assert(new Set(registry.collection.categories.flatMap(category => category.prompt_ids)).size === 25, 'Category coverage differs');
if (article) for (const paragraph of registry.collection.master_prompt.paragraphs) assert(article.includes(paragraph), 'Master paragraph differs from approved article');
for (const workflow of workflows.workflows) {
  assert(workflow.execution_mode === 'manual-reviewed' && workflow.steps.length === 10, `Workflow structure differs: ${workflow.id}`);
  for (const [index, step] of workflow.steps.entries()) {
    assert(step.order === index + 1 && ids.has(step.prompt_id) && step.human_review_required, `Workflow step ${workflow.id}/${index + 1}`);
  }
}

console.log(`Source validated: ${registry.prompts.length} schema-valid prompts, five categories, ten master paragraphs, ${workflows.workflows.length} reviewed workflow(s), immutable source commit, and locked source/artifact SHA-256 hashes${article ? ', approved article exact-copy check' : ''}.`);
if (!article) console.warn('Approved article artifact is excluded from the public repository; its pinned source hash remains recorded and validated in data/source-lock.json.');
