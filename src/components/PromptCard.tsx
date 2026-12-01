import { Link } from 'react-router-dom';
import type { Prompt } from '../lib/registry';
import { categories } from '../lib/registry';

export function PromptCard({ prompt, favorite, onFavorite, onOpen }: { prompt: Prompt; favorite: boolean; onFavorite: (id: string) => void; onOpen: (id: string) => void }) {
  return <article className="prompt-row"><div className="prompt-row-index">{prompt.id}</div><div className="prompt-row-body"><div className="eyebrow">{prompt.category_ids.map(id=>categories.find(category=>category.id===id)?.title||id).join(' / ')}</div><h3>{prompt.title}</h3><p>{prompt.use_case}</p><p className="field-help">{prompt.output_format} · {prompt.audiences.join(' / ')}</p><div className="row-actions"><button className="text-action" onClick={() => onOpen(prompt.id)}>View prompt <span aria-hidden="true">↗</span></button><Link className="text-action" to={`/builder?prompt=${prompt.id}`}>Customize <span aria-hidden="true">→</span></Link></div></div><button type="button" className={`favorite ${favorite ? 'is-favorite' : ''}`} aria-label={`${favorite ? 'Remove' : 'Add'} ${prompt.title} ${favorite ? 'from' : 'to'} favorites`} aria-pressed={favorite} onClick={() => onFavorite(prompt.id)}>{favorite ? '★' : '☆'}</button></article>;
}
