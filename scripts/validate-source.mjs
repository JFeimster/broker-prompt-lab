import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = path => readFileSync(new URL(path, import.meta.url));
const registryBytes = read('../src/data/registry.json');
const articlePath = new URL('../data/approved-article.md', import.meta.url);
const articleBytes = existsSync(articlePath) ? readFileSync(articlePath) : null;
const registry = JSON.parse(registryBytes);
const workflows = JSON.parse(read('../src/data/workflows.json'));
const lock = JSON.parse(read('../data/source-lock.json'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function assert(condition, message) { if (!condition) throw new Error(message); }
assert(hash(registryBytes) === lock.registry_sha256, 'Registry snapshot hash differs from lock');
if (articleBytes) assert(hash(articleBytes) === lock.approved_article_sha256, 'Approved article hash differs from lock');
assert(registry.collection.source.sha256 === lock.approved_article_sha256, 'Article provenance differs');
assert(registry.collection.prompt_count === 25 && registry.prompts.length === 25, 'Expected exactly 25 prompts');
assert(registry.collection.categories.length === 5, 'Expected five categories');
assert(registry.collection.master_prompt.paragraphs.length === 10, 'Expected ten master paragraphs');
assert(registry.collection.master_prompt.variables.length === 3, 'Expected three master fields');
const ids = new Set();
const article = articleBytes?.toString('utf8');
for (const prompt of registry.prompts) {
  assert(/^LB-\d{3}$/.test(prompt.id) && !ids.has(prompt.id), `Invalid or duplicate ID ${prompt.id}`); ids.add(prompt.id);
  assert(prompt.id === `LB-${String(prompt.number).padStart(3,'0')}`, `Number mismatch ${prompt.id}`);
  assert([prompt.title,prompt.use_case,prompt.template,prompt.expected_output].every(Boolean), `Missing content ${prompt.id}`);
  assert(prompt.human_review_required === true && prompt.variables.length > 0, `Invalid review/variables ${prompt.id}`);
  const placeholders = [...prompt.template.matchAll(/\[[^\]]+\]/g)].map(match => match[0]);
  const defined = prompt.variables.map(variable => variable.placeholder);
  assert(placeholders.length > 0 && placeholders.every(value => defined.includes(value)), `Unrecognized placeholder ${prompt.id}`);
  assert(defined.every(value => placeholders.includes(value)), `Unused variable ${prompt.id}`);
  assert(new Set(defined).size === defined.length, `Duplicate variable ${prompt.id}`);
  if (article) {
    assert(article.includes(prompt.template), `Template differs from approved article ${prompt.id}`);
    assert(article.includes(prompt.use_case) && article.includes(prompt.expected_output), `Use case or output differs ${prompt.id}`);
  }
}
for (const category of registry.collection.categories) {
  assert(category.prompt_ids.length === 5, `Category count ${category.id}`);
  assert(category.prompt_ids.every(id => ids.has(id) && registry.prompts.find(prompt => prompt.id === id)?.category === category.id), `Category references ${category.id}`);
}
assert(new Set(registry.collection.categories.flatMap(category => category.prompt_ids)).size === 25, 'Category coverage differs');
if (article) for (const paragraph of registry.collection.master_prompt.paragraphs) assert(article.includes(paragraph), 'Master paragraph differs from article');
const workflow = workflows.workflows[0];
assert(workflow.steps.length === 10 && workflow.execution_mode === 'manual-reviewed', 'Workflow structure differs');
for (const [index,step] of workflow.steps.entries()) assert(step.order === index+1 && ids.has(step.prompt_id) && step.human_review_required, `Workflow step ${index+1}`);
console.log(`Source validated: 25 prompt records, five categories, ten master paragraphs, ten reviewed workflow steps, SHA-256 locks${article ? ', approved article exact-copy check' : ''}.`);
if (!article) console.warn('Approved article artifact is excluded from the public repository; source provenance hash remains recorded in data/source-lock.json.');
