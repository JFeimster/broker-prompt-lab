import {describe,it,expect} from 'vitest';
import {assembleFields,composeContext,validValue,substitute} from '../src/lib/assemble';
import {approvedIds,projectPublic,prompts,registry,fundingRegistry,fundingCollectionId,filterPrompts,facetValues,contextProfiles,type Variable,type SourcePrompt} from '../src/lib/registry';
const field=(type:Variable['type']='text',required=true):Variable=>({key:'one',placeholder:'[one]',label:'One',type,required});
describe('Phase 2 public projection',()=>{
 it('preserves source IDs and template text',()=>{expect(prompts.map(p=>p.id)).toEqual(approvedIds);expect(prompts.map(p=>p.template)).toEqual([...registry.prompts,...fundingRegistry.prompts].map(p=>p.template));});
 it('excludes drafts and private candidates even if included in allowlist',()=>{const candidate={...registry.prompts[0],id:'BV-001',slug:'draft-test',review_status:'draft',visibility:'internal'};expect(projectPublic([candidate],['BV-001'])).toEqual([]);});
 it('requires explicitly approved public new records and resolves only public relations',()=>{const candidate:SourcePrompt={...registry.prompts[0],id:'TEST-001',slug:'fixture',review_status:'approved',visibility:'public',category_ids:['test'],collection_id:'synthetic',related_prompt_ids:['BAD','LB-001']};const result=projectPublic([candidate,registry.prompts[0]],['TEST-001','LB-001']);expect(result[0].related_prompt_ids).toEqual(['LB-001']);expect(filterPrompts(result,'','test',{collection:'synthetic'})).toHaveLength(1);expect(facetValues(result,'collection_id')).toContain('synthetic');expect(projectPublic([candidate],[])).toEqual([]);});
 it('filters roles, outputs and category titles',()=>{expect(filterPrompts(prompts,'','all',{audience:'Agency owner'})).toHaveLength(2);expect(filterPrompts(prompts,'','all',{output:'Email'})).toHaveLength(2);expect(filterPrompts(prompts,'Borrower Intake and Preliminary Review').length).toBeGreaterThan(0);});
});
describe('typed assembly',()=>{
 it('supports zero variables and optional unknowns',()=>{expect(assembleFields('plain',[],{}).complete).toBe(true);const r=assembleFields('[one]',[field('text',false)],{});expect(r.complete).toBe(true);expect(r.text).toBe('[one]');});
 it('rejects invalid values and ambiguity',()=>{expect(assembleFields('[one]',[field('currency')],{one:'abc'}).complete).toBe(false);expect(validValue(field('number'),'0')).toBe(true);expect(validValue(field('url'),'javascript:alert(1)')).toBe(false);expect(validValue(field('date'),'2026-02-30')).toBe(false);expect(()=>substitute('[one]',[field(),{...field(),key:'two'}],{})).toThrow('Ambiguous');});
 it('supports select, multiselect and false',()=>{expect(validValue({...field('select'),options:['a']},'b')).toBe(false);expect(assembleFields('[one]',[{...field('multiselect'),options:['a','b']}],{one:'["a","b"]'}).text).toBe('a, b');expect(assembleFields('[one]',[field('boolean')],{one:'false'}).text).toBe('false');});
 it('preserves literal inserted content and excludes unknown fields',()=>{expect(assembleFields('[one] [one]',[field()],{one:'$& [one]\nline',extra:'secret'}).text).toBe('$& [one]\nline $& [one]\nline');});
 it('composes only explicitly attached context',()=>{expect(composeContext('task',undefined,{}).text).toBe('task');expect(composeContext('task',contextProfiles[0],{}).complete).toBe(false);expect(composeContext('task',contextProfiles[0],{industries:'Retail',market:'US',verified_product_information:'Unknown'}).complete).toBe(true);});
});

describe('Phase 3 additive package',()=>{
 it('preserves separate collections and the exact approved 15 new records',()=>{const found=filterPrompts(prompts,'','all',{collection:fundingCollectionId});expect(found).toHaveLength(15);expect(found.map(p=>p.id)).toEqual(fundingRegistry.prompts.map(p=>p.id));expect(found.filter(p=>p.variables.length===0).map(p=>p.id)).toEqual(['BF-001','BF-003','BF-005','BF-015']);expect(contextProfiles[1].variables).toHaveLength(13);});
 it('does not replace distinct amount fields together',()=>{const p=prompts.find(p=>p.id==='BF-006')!;expect(new Set(p.variables.map(v=>v.placeholder)).size).toBe(6);const values=Object.fromEntries(p.variables.map((v,i)=>[v.key,String(i)]));const result=assembleFields(p.template,p.variables,values);expect(result.complete).toBe(true);expect(result.text).toContain('Existing monthly debt service: 1');});
});
