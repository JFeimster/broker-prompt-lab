import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { categories, findPrompt, searchPrompts } from '../lib/registry';
import { PromptCard } from '../components/PromptCard';
import { PromptDialog } from '../components/PromptDialog';

function storedFavorites(): string[] { try { const value = JSON.parse(localStorage.getItem('bpl:favorites') || '[]'); return Array.isArray(value) ? value.filter(item => typeof item === 'string') : []; } catch { return []; } }
export function Library({ category }: { category?: string }) {
  const [params,setParams] = useSearchParams();
  const [query,setQuery] = useState(params.get('q') || '');
  const [filter,setFilter] = useState(category || 'all');
  const [favorites,setFavorites] = useState<string[]>(storedFavorites);
  const [favoritesOnly,setFavoritesOnly] = useState(false);
  const active = params.get('prompt') || '';
  const results = useMemo(() => searchPrompts(query, filter).filter(prompt => !favoritesOnly || favorites.includes(prompt.id)), [query, filter, favoritesOnly, favorites]);
  const categoryData = categories.find(item => item.id === category);
  function toggleFavorite(id: string) { setFavorites(current => { const next = current.includes(id) ? current.filter(item => item !== id) : [...current,id]; localStorage.setItem('bpl:favorites', JSON.stringify(next)); return next; }); }
  function open(id: string) { const next = new URLSearchParams(params); next.set('prompt',id); setParams(next); }
  function close() { const next = new URLSearchParams(params); next.delete('prompt'); setParams(next); }
  return <div className="page-wrap"><div className="page-heading"><span className="eyebrow">{category ? 'WORKFLOW / '+categoryData?.tagline.toUpperCase() : 'INDEX / ALL APPROVED PROMPTS'}</span><h1>{categoryData?.title || 'PROMPT LIBRARY'}<span className="period">.</span></h1><p>{category ? 'Five approved templates for this stage. Select a prompt to read or customize it.' : 'Search the full collection. Every template is sourced from the approved loan broker playbook.'}</p></div><div className="library-toolbar"><label className="search-field"><span className="sr-only">Search prompts</span><span aria-hidden="true">⌕</span><input type="search" placeholder="SEARCH TITLE, USE CASE, OR PROMPT TEXT" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}</label><div className="filter-row"><label className="sr-only" htmlFor="category-filter">Category</label><select id="category-filter" value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All categories</option>{categories.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select><button className={`filter-toggle ${favoritesOnly ? 'active' : ''}`} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}>★ FAVORITES</button></div></div><div className="result-bar"><strong>{results.length} {results.length === 1 ? 'PROMPT' : 'PROMPTS'}</strong><span>HUMAN REVIEW REQUIRED FOR EVERY OUTPUT</span></div><div className="prompt-list">{results.map(prompt => <PromptCard key={prompt.id} prompt={prompt} favorite={favorites.includes(prompt.id)} onFavorite={toggleFavorite} onOpen={open}/>)}</div>{!results.length && <div className="empty-state"><h2>No prompts found.</h2><p>Try another search or clear the filters.</p><button className="button button-dark" onClick={() => { setQuery(''); setFilter(category || 'all'); setFavoritesOnly(false); }}>Clear filters</button></div>}<PromptDialog prompt={findPrompt(active)} onClose={close}/></div>;
}
