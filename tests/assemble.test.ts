import { describe, expect, it } from 'vitest';
import { substitute, workflowBundle } from '../src/lib/assemble';
import { categories, prompts, registry, searchPrompts, workflow } from '../src/lib/registry';

describe('approved collection', () => {
  it('has exact category and workflow coverage', () => {
    expect(prompts).toHaveLength(40);
    expect(new Set(prompts.map(prompt => prompt.id)).size).toBe(40);
    expect(categories.map(category => category.prompt_ids.length)).toEqual([5,5,5,5,5,3,3,3,3,3]);
    expect(registry.collection.master_prompt.paragraphs).toHaveLength(10);
    expect(workflow.steps).toHaveLength(10);
    expect(workflow.steps.every(step => prompts.some(prompt => prompt.id === step.prompt_id))).toBe(true);
  });
  it('searches prompt text and filters categories', () => {
    expect(searchPrompts('distressed').length).toBeGreaterThan(0);
    expect(searchPrompts('', 'pipeline')).toHaveLength(5);
    expect(searchPrompts('zzzz-unknown')).toHaveLength(0);
  });
});
describe('literal substitution', () => {
  const variables = [{key:'one',placeholder:'[one]',label:'One',type:'textarea' as const,required:true as const}];
  it('preserves empty and missing values', () => {
    expect(substitute('[one] + [one]',variables,{})).toEqual({text:'[one] + [one]',unresolved:['[one]']});
    expect(substitute('[one]',variables,{one:'  '})).toEqual({text:'[one]',unresolved:['[one]']});
  });
  it('replaces duplicates literally and does not recurse', () => {
    expect(substitute('[one] + [one]',variables,{one:'$& [one]'}).text).toBe('$& [one] + $& [one]');
  });
  it('exports JSON safely and rejects unknown workflow IDs', () => {
    const value = substitute('[one]',variables,{one:'"\\\n'}).text;
    expect(JSON.parse(JSON.stringify({text:value})).text).toBe(value);
    expect(() => workflowBundle(['BAD'])).toThrow('Unknown prompt');
    expect(workflowBundle(['LB-001'])).toContain('Human review required');
  });
});
