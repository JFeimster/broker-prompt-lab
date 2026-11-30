import { useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { substitute } from '../lib/assemble';
import { registry } from '../lib/registry';

const master = registry.collection.master_prompt;
export function MasterPrompt() {
  const [values,setValues] = useState<Record<string,string>>({});
  const result = substitute(master.paragraphs.join('\n\n'), master.variables, values);
  return <div className="page-wrap"><div className="page-heading"><span className="eyebrow">BASE CONTEXT / 10 APPROVED PARAGRAPHS</span><h1>MASTER CONTEXT<span className="period">.</span></h1><p>Give your next prompt operational context. The approved paragraphs remain intact except for the fields you fill.</p></div><div className="builder-layout"><section className="workspace-panel"><div className="panel-header"><span>01 / VERIFIED CONTEXT</span><span>3 FIELDS</span></div>{master.variables.map(variable => <label className="input-group" key={variable.key}><span>{variable.label.toUpperCase()}</span><textarea rows={4} value={values[variable.key] || ''} placeholder={variable.placeholder} onChange={event => setValues(current => ({...current,[variable.key]:event.target.value}))}/></label>)}<button className="text-action" onClick={() => setValues({})}>RESET FIELDS ↺</button></section><section className="workspace-panel preview-panel"><div className="panel-header"><span>02 / COPY MASTER PROMPT</span><span>10 PARAGRAPHS</span></div><div className="master-preview">{master.paragraphs.map((paragraph,index) => <p key={index}><span className="paragraph-number">{String(index+1).padStart(2,'0')}</span>{substitute(paragraph,master.variables,values).text}</p>)}</div><div className="unresolved">{result.unresolved.length ? `${result.unresolved.length} unresolved: ${result.unresolved.join(' · ')}` : 'All recognized fields filled'}</div><CopyButton text={result.text} label="COPY FULL CONTEXT"/><p className="privacy-note">Only enter verified product information. Do not paste confidential borrower records here.</p></section></div></div>;
}
