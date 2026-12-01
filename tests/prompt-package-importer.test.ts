import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  assertPreservedContent,
  jsonBytes,
  parseImportArguments,
  validatePromptPackage,
} from '../scripts/lib/prompt-package-importer.mjs';
import { registry } from '../src/lib/registry';

const packageRoot = resolve('data/packages/loan-broker-ai-playbook');
const packageFiles = new Map([
  'collection.json',
  'prompts.json',
  'prompts.schema.json',
  'master-prompt.md',
  'workflows.json',
].map(file => [file, readFileSync(resolve(packageRoot, file))]));
const sourceOptions = {
  version: '1.0.0',
  commit: 'a66cc61151134e96e4390de32ccb8229dbe4d651',
  repository: 'JFeimster/ai-agent-arsenal',
  sourcePath: 'ai-tools/prompts/loan-broker-ai-playbook',
};

function packageWith(file: string, value: unknown) {
  const copy = new Map(packageFiles);
  copy.set(file, jsonBytes(value));
  return copy;
}

describe('version-pinned prompt package importer', () => {
  it('validates the vendored source package and projects the existing registry', () => {
    const result = validatePromptPackage(packageFiles, sourceOptions);
    expect(result.promptsPackage.prompts).toHaveLength(25);
    expect(result.registry.prompts).toEqual(registry.prompts);
    expect(result.registry.collection.master_prompt.paragraphs).toEqual(registry.collection.master_prompt.paragraphs);
    expect(result.articleHash).toBeNull();
  });

  it('rejects content that violates the canonical JSON Schema', () => {
    const promptsPackage = JSON.parse(packageFiles.get('prompts.json')!.toString('utf8'));
    promptsPackage.prompts[0].variables[0].required = false;
    expect(() => validatePromptPackage(packageWith('prompts.json', promptsPackage), sourceOptions)).toThrow(/does not satisfy prompts.schema.json/);
  });

  it('requires and verifies a declared source artifact during import', () => {
    expect(() => validatePromptPackage(packageFiles, { ...sourceOptions, requireSourceArtifact: true })).toThrow(/Missing source artifact/);
    const withCorruptedArticle = new Map(packageFiles);
    withCorruptedArticle.set('approved-article.md', Buffer.from('tampered source artifact'));
    expect(() => validatePromptPackage(withCorruptedArticle, sourceOptions)).toThrow(/Source artifact hash differs/);
  });

  it('rejects workflow references outside the imported prompt set', () => {
    const workflows = JSON.parse(packageFiles.get('workflows.json')!.toString('utf8'));
    workflows.workflows[0].steps[0].prompt_id = 'unknown-prompt';
    expect(() => validatePromptPackage(packageWith('workflows.json', workflows), sourceOptions)).toThrow(/references unknown prompt/);
  });

  it('requires explicit confirmation when an existing prompt or master paragraph changes', () => {
    const changed = structuredClone(registry);
    changed.prompts[0].template += ' Extra text.';
    expect(() => assertPreservedContent(registry, changed)).toThrow(/--allow-content-changes/);
    expect(() => assertPreservedContent(registry, changed, { allowContentChanges: true })).not.toThrow();
    changed.prompts[0].template = registry.prompts[0].template;
    changed.collection.master_prompt.paragraphs[0] += ' Extra text.';
    expect(() => assertPreservedContent(registry, changed)).toThrow(/--allow-content-changes/);
  });

  it('requires explicit repository, version, and full immutable commit arguments', () => {
    expect(() => parseImportArguments(['--repo', 'owner/repo', '--path', 'collection', '--version', '1.0.0'])).toThrow(/commit/);
    expect(() => validatePromptPackage(packageFiles, { ...sourceOptions, commit: 'main' })).toThrow(/immutable 40-character/);
    expect(() => validatePromptPackage(packageFiles, { ...sourceOptions, sourcePath: '../mutable' })).toThrow(/path is invalid/);
    expect(parseImportArguments([
      '--repo', 'owner/repo', '--path', 'collection', '--version', '1.0.0', '--commit', sourceOptions.commit,
      '--allow-content-changes',
    ])).toMatchObject({ repository: 'owner/repo', sourcePath: 'collection', allowContentChanges: true });
  });
});

describe('additive collection import',()=>{
 it('accepts the reviewed no-inline-variable templates',()=>{
  const dir=resolve('data/packages/business-funding-ai-prompts');
  const files=new Map(['collection.json','prompts.json','prompts.schema.json','master-prompt.md','workflows.json'].map(file=>[file,readFileSync(resolve(dir,file))]));
  const result=validatePromptPackage(files,{version:'1.0.0',commit:'39a3f837924554b3fa46b945d5a03ff7acee3e3c',repository:'JFeimster/ai-agent-arsenal',sourcePath:'ai-tools/prompts/business-funding-ai-prompts'});
  expect(result.registry.prompts).toHaveLength(15);
  expect(result.registry.prompts.filter((p:{variables:unknown[]})=>p.variables.length===0)).toHaveLength(4);
 });
 it('parses the additive import option',()=>{expect(parseImportArguments(['--repo','JFeimster/ai-agent-arsenal','--path','ai-tools/prompts/business-funding-ai-prompts','--version','1.0.0','--commit','39a3f837924554b3fa46b945d5a03ff7acee3e3c','--add-collection'])).toMatchObject({addCollection:true});});
});
