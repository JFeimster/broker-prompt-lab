import type { Variable } from './registry';
import { findPrompt } from './registry';

export function substitute(template: string, variables: Variable[], values: Record<string, string>) {
  const byPlaceholder = new Map(variables.map(variable => [variable.placeholder, variable]));
  const tokens = [...byPlaceholder.keys()].sort((a, b) => b.length - a.length);
  const unresolved = new Set<string>();
  if (!tokens.length) return { text: template, unresolved: [] };
  const parts: string[] = [];
  let cursor = 0;
  while (cursor < template.length) {
    const token = tokens.find(item => template.startsWith(item, cursor));
    if (token) {
      const variable = byPlaceholder.get(token)!;
      const value = values[variable.key]?.trim();
      if (value) parts.push(value);
      else { parts.push(token); unresolved.add(token); }
      cursor += token.length;
    } else { parts.push(template[cursor]); cursor += 1; }
  }
  return { text: parts.join(''), unresolved: [...unresolved] };
}

export function workflowBundle(ids: string[]) {
  return ['BROKER PROMPT LAB / MANUAL WORKFLOW', 'Review every step before use. No AI execution or external submission occurs here.',
    ...ids.map((id, index) => { const prompt = findPrompt(id); if (!prompt) throw new Error(`Unknown prompt: ${id}`); return `${index + 1}. ${prompt.title} (${id})\n${prompt.template}\nHuman review required before continuing.`; })].join('\n\n');
}

export function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a'); link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
