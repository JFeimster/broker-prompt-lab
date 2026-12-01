import raw from '../data/registry.json';
import workflowRaw from '../data/workflows.json';
import fundingRaw from '../data/collections/business-funding-ai-prompts/registry.json';
import fundingWorkflowRaw from '../data/collections/business-funding-ai-prompts/workflows.json';

export type VariableType = 'textarea' | 'text' | 'number' | 'currency' | 'select' | 'multiselect' | 'boolean' | 'date' | 'url';
export type Variable = { key: string; placeholder: string; label: string; type: VariableType; required: boolean; options?: string[] };
export type SourcePrompt = { id: string; number: number; slug: string; title: string; category: string; use_case: string; template: string; variables: Variable[]; expected_output: string; human_review_required: true; version: string; source_url: string; collection_id?: string; category_ids?: string[]; audiences?: string[]; tags?: string[]; output_format?: string; guardrails?: string[]; related_prompt_ids?: string[]; review_status?: string; visibility?: string };
export type Prompt = SourcePrompt & { collection_id: string; category_ids: string[]; audiences: string[]; tags: string[]; output_format: string; guardrails: string[]; related_prompt_ids: string[] };
export type Category = { id: string; title: string; tagline: string; prompt_ids: string[] };
export type ContextProfile = { id: string; title: string; template: string; variables: Variable[] };
export const registry = raw as unknown as { collection: { id: string; title: string; version: string; source: { url: string; sha256: string }; categories: Category[]; master_prompt: { paragraphs: string[]; variables: Variable[] }; disclaimer: string; training_url: string }; prompts: SourcePrompt[] };
export const fundingRegistry = fundingRaw as unknown as typeof registry;
const collectionId = 'loan-broker-ai-playbook';
export const fundingCollectionId = 'business-funding-ai-prompts';
export const brokerCategories=registry.collection.categories;
export const fundingCategories=fundingRegistry.collection.categories;
export const brokerIds=Object.freeze(Array.from({length:25}, (_,i) => 'LB-'+String(i+1).padStart(3,'0')));
export const fundingIds=Object.freeze(Array.from({length:15}, (_,i) => 'BF-'+String(i+1).padStart(3,'0')));
export const approvedIds=Object.freeze([...brokerIds,...fundingIds]);
const formats = ['Opportunity map','Email','Message sequence','Campaign','Content calendar','Questionnaire','Summary','Checklist','Explanation','Action plan','Checklist','Table','Report','Calculations','Checklist','Table','Questions','Summary','Table','Response','Email','Message sequence','CRM handoff','Report','SOP','Report','Action plan','Action plan','Table','Table','Calculations','Report','Report','Forecast','Checklist','Business plan','Statement','Shortlist','Table','Interview'];
const related: Record<string,string[]> = {'LB-006':['LB-007','LB-008','LB-010'],'LB-007':['LB-008','LB-011'],'LB-013':['LB-012','LB-014'],'LB-015':['LB-011','LB-018'],'LB-016':['LB-017','LB-019'],'LB-019':['LB-016','LB-020'],'LB-021':['LB-022','LB-023'],'LB-023':['LB-024','LB-025']};
export function projectPublic(records: readonly SourcePrompt[], allowlist: readonly string[]): Prompt[] {
  const allowed = new Set(allowlist);
  const eligible = records.filter(p => allowed.has(p.id) && (p.review_status === 'approved' || (p.review_status === undefined && approvedIds.includes(p.id))) && (p.visibility === 'public' || (p.visibility === undefined && approvedIds.includes(p.id))));
  const ids = new Set(eligible.map(p=>p.id));
  if (ids.size !== eligible.length || new Set(eligible.map(p=>p.slug)).size !== eligible.length) throw Error('Duplicate public prompt identity');
  return eligible.map(p => ({
    id:p.id,number:p.number,slug:p.slug,title:p.title,category:p.category,use_case:p.use_case,template:p.template,
    variables:p.variables.map(v=>({key:v.key,placeholder:v.placeholder,label:v.label,type:v.type,required:v.required,...(v.options?{options:[...v.options]}:{})})),
    expected_output:p.expected_output,human_review_required:true,version:p.version,source_url:p.source_url,
    collection_id:p.collection_id || collectionId,category_ids:[...new Set([p.category,...(p.category_ids||[])])],
    audiences:p.audiences || ['Broker',...(p.id==='LB-024'||p.id==='LB-025'?['Agency owner']:[])],
    tags:p.tags || [],output_format:p.output_format || formats[approvedIds.indexOf(p.id)] || 'Other',
    guardrails:p.guardrails || [],related_prompt_ids:[...new Set(p.related_prompt_ids || related[p.id] || [])].filter(id=>id!==p.id&&ids.has(id))
  }));
}
export const prompts = projectPublic([...registry.prompts,...fundingRegistry.prompts.map(p=>({...p,collection_id:fundingCollectionId,audiences:['Business owner','Funding applicant'],review_status:'approved',visibility:'public',related_prompt_ids:fundingRegistry.collection.categories.find(c=>c.id===p.category)?.prompt_ids.filter(id=>id!==p.id)||[]}))],approvedIds);
export const categories = [...brokerCategories,...fundingCategories];
export const workflow = workflowRaw.workflows[0];
export const workflows = [workflow,...fundingWorkflowRaw.workflows];
export const findPrompt = (id: string) => prompts.find(prompt => prompt.id === id);
export function facetValues(records: readonly Prompt[], field: 'collection_id'|'audiences'|'output_format') {
  return [...new Set(records.flatMap(p=>p[field]))].sort();
}
export function collectionLabel(id:string) { return id===collectionId ? registry.collection.title : id===fundingCollectionId ? fundingRegistry.collection.title : id; }
export type Filters = {collection?:string;audience?:string;output?:string};
export function filterPrompts(records: readonly Prompt[], query:string, category='all', filters:Filters={}) {
  const q=query.trim().toLocaleLowerCase();
  return records.filter(p => (category==='all'||p.category_ids.includes(category)) &&
    (!filters.collection||filters.collection==='all'||p.collection_id===filters.collection) &&
    (!filters.audience||filters.audience==='all'||p.audiences.includes(filters.audience)) &&
    (!filters.output||filters.output==='all'||p.output_format===filters.output) &&
    (!q||[p.id,p.title,...p.category_ids,...p.category_ids.map(id=>categories.find(c=>c.id===id)?.title||id),p.use_case,p.template,p.expected_output,...p.tags,p.output_format,collectionLabel(p.collection_id)].some(v=>v.toLocaleLowerCase().includes(q))));
}
export const searchPrompts=(query:string,category='all',filters:Filters={})=>filterPrompts(prompts,query,category,filters);
export const contextProfiles: ContextProfile[] = [{id:'broker-master',title:'Broker master context',template:registry.collection.master_prompt.paragraphs.join('\n\n'),variables:registry.collection.master_prompt.variables},{id:'business-funding-master',title:'Business funding context',template:fundingRegistry.collection.master_prompt.paragraphs.join('\n\n'),variables:fundingRegistry.collection.master_prompt.variables}];
