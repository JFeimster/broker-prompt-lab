import { useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { VariableField } from '../components/VariableField';
import { assembleFields } from '../lib/assemble';
import { contextProfiles } from '../lib/registry';

export function MasterPrompt() {
  const [id,setId]=useState(contextProfiles[0].id);
  const [values,setValues]=useState<Record<string,string>>({});
  const profile=contextProfiles.find(p=>p.id===id)||contextProfiles[0];
  const result=assembleFields(profile.template,profile.variables,values);
  return <div className="page-wrap"><div className="page-heading"><span className="eyebrow">BASE CONTEXT / APPROVED SOURCE</span><h1>MASTER CONTEXT<span className="period">.</span></h1><p>Choose the broker or business funding context. Approved instructions remain intact except for the fields you fill.</p></div><label className="input-group"><span>CONTEXT PROFILE</span><select value={id} onChange={e=>{setId(e.target.value);setValues({});}}>{contextProfiles.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><div className="builder-layout"><section className="workspace-panel"><div className="panel-header"><span>01 / VERIFIED CONTEXT</span><span>{profile.variables.length} FIELDS</span></div>{profile.variables.map(v=><VariableField key={v.key} variable={v} value={values[v.key]||''} onChange={value=>setValues(current=>({...current,[v.key]:value}))}/>)}<button className="text-action" onClick={()=>setValues({})}>RESET FIELDS ↺</button></section><section className="workspace-panel preview-panel"><div className="panel-header"><span>02 / COPY MASTER PROMPT</span><span>{profile.title}</span></div><div className="preview-text">{result.text}</div><div className="unresolved">{result.unresolved.length?`${result.unresolved.length} unresolved: ${result.unresolved.join(' · ')}`:'All recognized fields filled'}</div><CopyButton text={result.text} label="COPY FULL CONTEXT"/><p className="privacy-note">Use verified information or explicit unknowns. Do not paste confidential borrower records here.</p></section></div></div>;
}
