import type { ContextProfile, Variable } from './registry';
import { findPrompt } from './registry';

export function substitute(template: string, variables: Variable[], values: Record<string, string>) {
  const byPlaceholder = new Map<string,Variable>();
  const keys = new Set<string>();
  for (const variable of variables) {
    if (!variable.placeholder || byPlaceholder.has(variable.placeholder) || keys.has(variable.key)) throw Error('Ambiguous variable definition');
    keys.add(variable.key); byPlaceholder.set(variable.placeholder,variable);
  }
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
      if (value && validValue(variable,value)) parts.push(value);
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

export function validValue(variable:Variable,value:string):boolean {
  if (!value.trim()) return false;
  switch(variable.type) {
    case 'number': case 'currency': return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)&&Number.isFinite(Number(value));
    case 'select': return (variable.options||[]).includes(value);
    case 'multiselect': { try { const selected:unknown=JSON.parse(value); return Array.isArray(selected)&&selected.length>0&&selected.every(v=>typeof v==='string'&&(variable.options||[]).includes(v)); } catch { return false; } }
    case 'boolean': return value==='true'||value==='false';
    case 'date': { const date=new Date(value+'T00:00:00Z'); return /^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value; }
    case 'url': { try { return ['https:','http:'].includes(new URL(value).protocol); } catch { return false; } }
    default: return true;
  }
}
export function assembleFields(template:string,variables:Variable[],values:Record<string,string>) {
  const clean:Record<string,string>={};
  const missing:string[]=[], invalid:string[]=[], optional:string[]=[];
  for (const v of variables) {
    const value=Object.hasOwn(values,v.key)?values[v.key].trim():'';
    if (!value) { if(v.required) missing.push(v.label); else optional.push(v.label); }
    else if (!validValue(v,value)) invalid.push(v.label);
    else clean[v.key]=v.type==='multiselect'?(JSON.parse(value) as string[]).join(', '):value;
  }
  // Multiselect is validated above; its display representation is plain text.
  const displayVariables=variables.map(v=>v.type==='multiselect'?{...v,type:'text' as const}:v);
  const result=substitute(template,displayVariables,clean);
  return {...result,missing,invalid,optional,complete:missing.length===0&&invalid.length===0};
}
export function composeContext(promptText:string,profile:ContextProfile|undefined,values:Record<string,string>) {
  if(!profile) return {text:promptText,missing:[],invalid:[],complete:true};
  const context=assembleFields(profile.template,profile.variables,values);
  return {text:context.text+'\n\n--- TASK ---\n\n'+promptText,missing:context.missing,invalid:context.invalid,complete:context.complete};
}
