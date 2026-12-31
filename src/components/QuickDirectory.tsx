import {useEffect,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {searchDirectory,type DirectoryRow} from '../player/directory';

let pending: Promise<DirectoryRow[]>|undefined;
export function getDirectory(){
  return pending??=import('virtual:m4c9-directory').then(m=>m.default).catch(()=>[]);
}
const headings={items:'Предметы',monsters:'Существа',materials:'Материалы',recipes:'Рецепты'} as const;
function useDirectory(){
  const [rows,setRows]=useState<DirectoryRow[]>([]);
  useEffect(()=>{let mounted=true;void getDirectory().then(data=>{if(mounted)setRows(data)});
    return ()=>{mounted=false}},[]);
  return rows;
}
export function SearchResult({section,id,title,hint,reason}:{section:string;id:string;title:string;hint?:string;reason?:string}){
  return <div className="lookup-row"><Link className="ref-link" to={'/'+section+'?entry='+encodeURIComponent(id)}>{title}</Link>
    {reason&&<small className="spell-match">{reason}</small>}
    {hint&&<small className="lookup-hint">{hint}</small>}</div>;
}
export function QuickDirectory({query}:{query:string}){
  const rows=useDirectory();
  if(!query.trim())return null;
  const found=searchDirectory(rows,query);
  return <>
    {[...new Set(found.map(r=>r[0]))].map(section=><div key={section} className="stack">
      <h2>{headings[section]}</h2>
      {found.filter(r=>r[0]===section).slice(0,5).map(([s,id,label,,hint])=>
        <SearchResult key={id} section={s} id={id} title={label} hint={hint}/>)}
    </div>)}
    <p className="lookup-status" role="status">{found.length?'Открываем свойства и связи…':'Ищем в справочнике…'}</p>
  </>;
}
export function QuickCard(){
  const {pathname,search}=useLocation();
  const id=new URLSearchParams(search).get('entry');
  return id?<PendingEntry section={pathname.slice(1)} id={id}/>:<p className="lookup-status" role="status">Открываем раздел…</p>;
}
function PendingEntry({section,id}:{section:string;id:string}){
  const rows=useDirectory();
  const row=rows.find(r=>r[0]===section&&r[1]===id);
  return <div className="lookup-placeholder" role="status">
    {row&&<><h1>{row[2]}</h1>{row[4]&&<p>{row[4]}</p>}</>}
    <small>Загружаем карточку…</small>
  </div>;
}
