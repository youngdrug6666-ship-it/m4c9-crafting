import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { loadPlayerCatalog } from '../player/catalog';
import type { Section } from '../data/catalog';
export default function PrivateDetailFallback({section,id}:{section:Section;id:string}){
  const [target,setTarget]=useState<string>();const [loaded,setLoaded]=useState(false);
  useEffect(()=>{let active=true;loadPlayerCatalog().then(data=>{
    const record=data.records.find(r=>r.section===section&&r.id===id)??(section==='items'?data.records.find(r=>r.section==='recipes'&&r.id===id):undefined);
    if(active){if(record)setTarget(`/${record.section}?entry=${encodeURIComponent(record.id)}`);setLoaded(true);}
  }).catch(()=>{if(active)setLoaded(true);});return()=>{active=false;};},[section,id]);
  if(target)return <Navigate replace to={target}/>;
  return <div className="page"><Link className="back-link" to={`/${section}`}>← Вернуться в каталог</Link><h1 className="page-title">{loaded?'Запись не найдена':'Загрузка записи…'}</h1>{loaded&&<p>Проверьте, подключена ли нужная книга в личной библиотеке.</p>}</div>;
}
