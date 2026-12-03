import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadPlayerCatalog, type PlayerRecord } from '../player/catalog';
export default function OverviewPage(){
  const [records,setRecords]=useState<PlayerRecord[]>([]);const [query,setQuery]=useState('');const [error,setError]=useState('');
  useEffect(()=>{loadPlayerCatalog().then(r=>{setRecords(r.records);setError(r.errors.join(' '));}).catch(()=>setError('Не удалось открыть библиотеку.'));},[]);
  const labels={items:'Предметы',monsters:'Существа',materials:'Материалы',recipes:'Рецепты'};
  const matches=query.trim()?records.filter(r=>`${r.name} ${r.aliases??''} ${r.searchAliases??''}`.toLocaleLowerCase('ru').replaceAll('ё','е').includes(query.toLocaleLowerCase('ru').replaceAll('ё','е'))).slice(0,12):[];
  return <div className="page"><p className="eyebrow gold">M4C9 · инструмент мастера</p><h1>От добычи<br/>к <em>артефакту</em></h1><p className="lead">Найдите существо, соберите компоненты и выберите способ изготовления.</p>
    <section className="panel"><label className="roll-field">Поиск по всей библиотеке<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название на русском или английском"/></label>{matches.map(r=><Link className="ref-link" key={`${r.section}:${r.id}`} to={`/${r.section}?entry=${encodeURIComponent(r.id)}`}>{r.name} · {labels[r.section]}</Link>)}{query&&!matches.length&&<p>Ничего не найдено.</p>}</section>
    {error&&<p role="alert">{error}</p>}<div className="tiles">{Object.entries(labels).map(([section,label])=><Link className="tile" key={section} to={`/${section}`}><span><strong>{label}</strong><small>{records.filter(r=>r.section===section).length} записей</small></span><span>→</span></Link>)}</div>
    <div className="action-row"><Link className="action-button" to="/workshop">Открыть мастерскую</Link><Link className="quiet-button" to="/inventory">Запасы и история</Link><Link className="quiet-button" to="/library">Управление библиотекой</Link></div>
  </div>;
}
