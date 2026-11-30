import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Library } from './pages/Library';
import { Builder } from './pages/Builder';
import { MasterPrompt } from './pages/MasterPrompt';
import { Workflows } from './pages/Workflows';
import { About, Embed, Playbook, Privacy } from './pages/Info';
import { categories } from './lib/registry';
import './styles/app.css';

function PageMeta() { const location=useLocation(); React.useEffect(() => { const names: Record<string,string> = {'/':'Overview','/prompts':'Prompt library','/builder':'Prompt builder','/workflows':'Workflow lab','/master-prompt':'Master context','/playbook':'Playbook','/embed':'Embed','/about':'About','/privacy':'Privacy'}; document.title=`${names[location.pathname] || categories.find(item=>`/${item.id}`===location.pathname)?.title || 'Broker Prompt Lab'} | Broker Prompt Lab`; document.documentElement.classList.toggle('embed-mode', location.pathname==='/embed'); document.documentElement.classList.toggle('embed-neutral',location.pathname==='/embed' && new URLSearchParams(location.search).get('theme')==='neutral'); },[location]); return null; }
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><PageMeta/><Routes><Route element={<Layout/>}><Route index element={<Home/>}/><Route path="prompts" element={<Library/>}/>{categories.map(category=><Route key={category.id} path={category.id} element={<Library category={category.id}/>}/>)}<Route path="builder" element={<Builder/>}/><Route path="master-prompt" element={<MasterPrompt/>}/><Route path="workflows" element={<Workflows/>}/><Route path="playbook" element={<Playbook/>}/><Route path="embed" element={<Embed/>}/><Route path="about" element={<About/>}/><Route path="privacy" element={<Privacy/>}/><Route path="*" element={<div className="page-wrap info-page"><h1>PAGE NOT FOUND.</h1><p>This route is not in the Lab.</p><a href="/">Return home</a></div>}/></Route></Routes></BrowserRouter></React.StrictMode>);
