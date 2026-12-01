import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CopyButton } from './CopyButton';
import { findPrompt, type Prompt } from '../lib/registry';

export function PromptDialog({ prompt, onClose }: { prompt: Prompt | undefined; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (prompt && node && !node.open) node.showModal();
    if (!prompt && node?.open) node.close();
  }, [prompt]);
  return <dialog ref={dialog} className="prompt-dialog" onClose={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}><div className="dialog-head"><span className="eyebrow">{prompt?.id} / APPROVED TEMPLATE</span><button className="icon-button" onClick={onClose} aria-label="Close prompt">×</button></div>{prompt && <><h2>{prompt.title}</h2><dl className="prompt-meta"><div><dt>Use case</dt><dd>{prompt.use_case}</dd></div><div><dt>Expected output</dt><dd>{prompt.expected_output}</dd></div></dl><div className="template-block">{prompt.template}</div>{prompt.guardrails.length>0&&<ul>{prompt.guardrails.map(g=><li key={g}>{g}</li>)}</ul>}{prompt.related_prompt_ids.length>0&&<div className="related-prompts"><span className="eyebrow">RELATED APPROVED TASKS</span>{prompt.related_prompt_ids.map(id=>{const p=findPrompt(id);return p?<Link key={id} to={'/builder?prompt='+id} onClick={onClose}>{p.title} →</Link>:null;})}</div>}<p className="muted">Review the output before use. This tool does not run the prompt.</p><div className="action-row"><CopyButton text={prompt.template} label="Copy raw prompt"/><Link className="button button-yellow" to={`/builder?prompt=${prompt.id}`} onClick={onClose}>Customize prompt →</Link></div></>}</dialog>;
}
