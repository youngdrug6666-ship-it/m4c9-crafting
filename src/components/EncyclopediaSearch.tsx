import {knownSpell} from '../encyclopedia/search';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Search,X} from 'lucide-react';
import {loadUnifiedCatalogForView as loadUnifiedCatalog,type PlayerRecord} from '../player/referenceCatalog';
import {groupEquivalentItems} from '../player/itemMatches';
import {createCatalogSearch,spellReason} from '../encyclopedia/search';
import {searchReferenceEntries} from '../encyclopedia/referenceSearch';

const sections=[['monsters','Существа'],['items','Предметы'],['materials','Материалы'],['recipes','Рецепты']] as const;
export default function EncyclopediaSearch(){
 const [query,setQuery]=useState(''),[open,setOpen]=useState(false);
 const [records,setRecords]=useState<PlayerRecord[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [requested,setRequested]=useState(false);
 const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null);
 const location=useLocation();
 useEffect(()=>{setOpen(false);setQuery('');},[location.key]);
 useEffect(()=>{
  if(!requested)return;
  let active=true;setLoading(true);
  loadUnifiedCatalog().then(result=>{if(active){setRecords(result.records);setError(result.errors.join(' '));}})
   .catch(()=>{if(active)setError('Не удалось открыть справочник.');})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[requested,location.pathname]);
 useEffect(()=>{
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);
 },[]);
 const search=useMemo(()=>createCatalogSearch(records),[records]);
 const {representativeById}=useMemo(()=>groupEquivalentItems(records),[records]);
 const found=useMemo(()=>query.trim()?search(query,{related:false,descriptions:false}):[],[search,query]);
 const spell=knownSpell(query);
 const extra=useMemo(()=>searchReferenceEntries(query),[query]);
 const linked=new Set(found.flatMap(({record:r})=>r.section==='items'?r.related??[]:[]));
 const visible=sections.map(([section,label])=>{
  const seen=new Set<string>();
  const matches=found.filter(row=>row.record.section===section&&(section!=='recipes'||!linked.has(row.record.id))).flatMap(({record})=>{
   const id=section==='items'?representativeById.get(record.id)??record.id:record.id;
   if(seen.has(id))return [];seen.add(id);
   return [record];
  });
  return {section,label,matches,rank:found.find(x=>x.record.section===section)?.rank??10};
 });
 return <div className="encyclopedia-search" ref={root} onKeyDown={event=>{
  if(event.key==='Escape'){event.preventDefault();setOpen(false);input.current?.focus();event.stopPropagation();}
 }}>
  <div className="encyclopedia-search-field"><Search size={17} aria-hidden="true"/>
   <input ref={input} type="search" aria-label="Поиск по справочнику" placeholder="Поиск по справочнику"
    value={query} onFocus={()=>{setRequested(true);setOpen(true);}} onChange={event=>{setRequested(true);setQuery(event.target.value);setOpen(true);}}
    aria-expanded={open&&!!query.trim()} aria-controls="encyclopedia-search-results"/>
   {query&&<button type="button" className="icon-button" aria-label="Очистить поиск" onClick={()=>{setQuery('');input.current?.focus();}}><X size={15}/></button>}
  </div>
  {open&&query.trim()&&<div id="encyclopedia-search-results" className="encyclopedia-search-results" aria-label="Результаты поиска">
   {loading?<p role="status">Открываем справочник…</p>:!spell&&!found.length&&!extra.length&&<p role="status">Ничего не найдено.</p>}
   {spell&&<p><a className="text-link" href={spell.url} target="_blank" rel="noreferrer">Заклинание «{spell.name}» ↗</a>{!loading&&!found.some(x=>x.record.section==='items'&&spellReason(x.record,query))&&' · связанных предметов в каталоге не указано'}</p>}
   {visible.filter(group=>group.matches.length).sort((a,b)=>a.rank-b.rank).map(group=><section key={group.section}>
    <h2>{group.label}</h2>{group.matches.slice(0,5).map(record=><Link key={record.id} to={'/'+group.section+'?entry='+encodeURIComponent(record.id)}>{record.displayName??record.name}{spellReason(record,query)&&<small className="spell-match">{spellReason(record,query)}</small>}</Link>)}
   </section>)}
   {(['dishes','rules'] as const).map(group=>extra.some(row=>row.group===group)&&<section key={group}><h2>{group==='dishes'?'Блюда':'Правила'}</h2>
    {extra.filter(row=>row.group===group).slice(0,5).map(row=><Link key={row.id} to={row.url}>{row.name}</Link>)}</section>)}
   {error&&<p role="alert">{error}</p>}
  </div>}
 </div>;
}
