import raw from '../data/registry.json';
import workflowRaw from '../data/workflows.json';

export type Variable = { key: string; placeholder: string; label: string; type: 'textarea'; required: true };
export type Prompt = { id: string; number: number; slug: string; title: string; category: string; use_case: string; template: string; variables: Variable[]; expected_output: string; human_review_required: true; version: string; source_url: string };
export type Category = { id: string; title: string; tagline: string; prompt_ids: string[] };
export const registry = raw as { collection: { title: string; version: string; source: { url: string; sha256: string }; categories: Category[]; master_prompt: { paragraphs: string[]; variables: Variable[] }; disclaimer: string; training_url: string }; prompts: Prompt[] };
export const prompts = registry.prompts;
export const categories = registry.collection.categories;
export const workflow = workflowRaw.workflows[0];
export const findPrompt = (id: string) => prompts.find(prompt => prompt.id === id);
export const searchPrompts = (query: string, category = 'all') => {
  const q = query.trim().toLocaleLowerCase();
  return prompts.filter(prompt => (category === 'all' || prompt.category === category) &&
    (!q || [prompt.id, prompt.title, prompt.category, prompt.use_case, prompt.template, prompt.expected_output].some(value => value.toLocaleLowerCase().includes(q))));
};
