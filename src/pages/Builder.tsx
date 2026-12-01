import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CopyButton } from '../components/CopyButton';
import { VariableField } from '../components/VariableField';
import { assembleFields, composeContext, downloadFile } from '../lib/assemble';
import { contextProfiles, findPrompt, prompts, type Prompt } from '../lib/registry';

export function Builder() {
  const [params,setParams]=useSearchParams();
  const prompt=findPrompt(params.get('prompt')||'')||prompts[0];
  const [contextValues,setContextValues]=useState<Record<string,string>>({});
  const [profileId,setProfileId]=useState('');
  return <div className="page-wrap"><div className="page-heading"><span className="eyebrow">WORKSPACE / LOCAL ASSEMBLY</span><h1>PROMPT WORKSTATION<span className="period">.</span></h1><p>Choose an approved task, customize inputs and review the result. No AI execution or external submission.</p></div>
    <label className="input-group"><span>APPROVED PROMPT</span><select value={prompt.id} onChange={e=>setParams({prompt:e.target.value})}>{prompts.map(p=><option key={p.id} value={p.id}>{p.id} — {p.title}</option>)}</select></label>
    <Workspace key={prompt.id} prompt={prompt} profileId={profileId} setProfileId={setProfileId} contextValues={contextValues} setContextValues={setContextValues}/>
  </div>;
}
function Workspace({prompt,profileId,setProfileId,contextValues,setContextValues}:{prompt:Prompt;profileId:string;setProfileId:(id:string)=>void;contextValues:Record<string,string>;setContextValues:(v:Record<string,string>)=>void}) {
  const [values,setValues]=useState<Record<string,string>>({});
  const [attach,setAttach]=useState(false);
  const task=assembleFields(prompt.template,prompt.variables,values);
  const profile=contextProfiles.find(p=>p.id===profileId);
  const context=composeContext(task.text,attach?profile:undefined,contextValues);
  const complete=task.complete&&context.complete;
  const missing=[...task.missing,...context.missing],invalid=[...task.invalid,...context.invalid];
  const text=context.text+(prompt.guardrails.length?'\n\nReview restrictions:\n'+prompt.guardrails.map(g=>'- '+g).join('\n'):'');
  const filename=prompt.id.toLowerCase()+'-prompt';
  return <div className="builder-layout"><section className="workspace-panel"><div className="panel-header"><span>01 / CUSTOMIZE</span><span>{prompt.id}</span></div>
  <h2>{prompt.title}</h2><p className="field-help">{prompt.use_case}</p>
  <p className="field-help"><strong>Expected output:</strong> {prompt.expected_output}</p><div className="field-divider"/>
  {!prompt.variables.length&&<p>No inline variables. Use your verified business context or attach the business funding profile below.</p>}{prompt.collection_id==='business-funding-ai-prompts'&&<p className="field-help">These templates are designed for funding applicants. Attach the Business funding context if you have not already established your profile in the AI conversation.</p>}
  {prompt.variables.map(v=><VariableField key={v.key} variable={v} value={values[v.key]||''} onChange={value=>setValues(current=>({...current,[v.key]:value}))}/>)}
  <button className="text-action" onClick={()=>setValues({})}>RESET TASK FIELDS ↺</button><div className="field-divider"/>
  <label className="input-group"><span>CONTEXT PROFILE (optional)</span><select value={profileId} onChange={e=>{setProfileId(e.target.value);setContextValues({});setAttach(Boolean(e.target.value));}}><option value="">No context profile</option>{contextProfiles.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
  {profile&&<><label className="context-toggle"><input type="checkbox" checked={attach} onChange={e=>setAttach(e.target.checked)}/> Attach context to result</label>{attach&&profile.variables.map(v=><VariableField key={v.key} variable={v} value={contextValues[v.key]||''} onChange={value=>setContextValues({...contextValues,[v.key]:value})}/>)}<button className="text-action" onClick={()=>setContextValues({})}>CLEAR CONTEXT ↺</button></>}
  </section><section className="workspace-panel preview-panel"><div className="panel-header"><span>02 / REVIEW RESULT</span><span>NO AUTO-RUN</span></div><h2>{prompt.title}</h2><div className="preview-text">{text}</div>
  <div aria-live="polite" className={'unresolved '+(complete?'complete':'')}><strong>{complete?'READY TO REVIEW AND COPY':'INPUTS NEED ATTENTION'}</strong>{missing.length>0&&<span>Required: {missing.join(' · ')}</span>}{invalid.length>0&&<span>Invalid: {invalid.join(' · ')}</span>}{task.optional.length>0&&<span>Optional unknowns: {task.optional.join(' · ')}</span>}</div>
  <div className="action-row"><CopyButton key={prompt.id+'-raw'} text={prompt.template} label="COPY RAW"/>{complete?<CopyButton key={prompt.id+'-configured'} text={text} label="COPY CONFIGURED"/>:<button className="button button-dark" disabled>FILL REQUIRED INPUTS</button>}
  <button className="button button-outline" disabled={!complete} onClick={()=>downloadFile(filename+'.txt',text,'text/plain;charset=utf-8')}>TXT ↓</button><button className="button button-outline" disabled={!complete} onClick={()=>downloadFile(filename+'.md',text,'text/markdown;charset=utf-8')}>MD ↓</button><button className="button button-outline" disabled={!complete} onClick={()=>downloadFile(filename+'.json',JSON.stringify({id:prompt.id,title:prompt.title,text,unresolved:task.unresolved,context:attach?profile?.id:undefined},null,2),'application/json;charset=utf-8')}>JSON ↓</button></div>
  <p className="privacy-note">Human review required. Raw copy preserves the approved source exactly; configured copy includes selected context and any explicit review restrictions. Inputs stay in page memory. Avoid confidential borrower data.</p>
  {prompt.related_prompt_ids.length>0&&<div className="related-prompts"><span className="eyebrow">RELATED APPROVED TASKS</span>{prompt.related_prompt_ids.map(id=>{const p=findPrompt(id);return p?<Link key={id} to={'/builder?prompt='+id}>{p.title} →</Link>:null;})}</div>}
  </section></div>;
}
