import {useState} from 'react';
import {Link} from 'react-router-dom';
import {anatomyLabels,anatomyStatus} from '../encyclopedia/anatomyStatus';
import type {PlayerRecord} from '../player/catalog';
import RecipeReference from './RecipeReference';

function Part({donor,part,records,onChoose}:{donor:PlayerRecord;part:PlayerRecord;records:PlayerRecord[];onChoose:(id:string)=>void}){
 const [open,setOpen]=useState(false);
 const info=anatomyStatus(donor,part);
 if(!info)return null;
 const recipes=open?records.filter(r=>r.section==='recipes'&&r.source===part.source&&
  (r.ingredients?.some(i=>i.id===part.id)||r.referenceVariants?.some(v=>v.ingredients.some(i=>i.id===part.id)))):[];
 const proof=open&&info.evidence?records.find(r=>r.section==='materials'&&r.id===info.evidence):undefined;
 return <details className="anatomy-part" onToggle={event=>setOpen(event.currentTarget.open)}>
  <summary>{part.name} · {part.facts?.[0]?.value} <small>{anatomyLabels[info.status]}</small></summary>
  {open&&<>
   <p>{info.reason} {proof&&<Link className="text-link" to={'/materials?entry='+encodeURIComponent(proof.id)}>{proof.name}</Link>}</p>
   <p>{part.componentGuide?.summary}</p>
   {part.componentGuide?.hazard&&<p className="reference-hold">{part.componentGuide.hazard}</p>}
   <Link className="text-link" to={'/materials?entry='+encodeURIComponent(part.id)}>Карточка материала</Link>
   {info.status!=='excluded'&&<> · <button type="button" className="quiet-button" onClick={()=>onChoose(part.id)}>Выбрать для сбора</button></>}
   {recipes.length>0&&<p>Способы изготовления · {recipes.length}</p>}
   {recipes.map(r=><RecipeChoice key={r.id} record={r} records={records}/>)}
  </>}
 </details>;
}
function RecipeChoice({record,records}:{record:PlayerRecord;records:PlayerRecord[]}){
 const [open,setOpen]=useState(false);
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>{record.name}{record.blocked?' · ограничение':''}</summary>
  {open&&<RecipeReference record={record} records={records} showItem/>}
 </details>;
}
export default function CreatureAnatomy({donor,records,onChoose}:{donor:PlayerRecord;records:PlayerRecord[];onChoose:(id:string)=>void}){
 const ranked=records.flatMap(part=>{
  if(part.section!=='materials'||part.source!=='heliana-en-v2'||!part.creatureType)return [];
  const info=anatomyStatus(donor,part);
  return info?[{part,rank:Object.keys(anatomyLabels).indexOf(info.status),excluded:info.status==='excluded'}]:[];
 }).sort((a,b)=>a.rank-b.rank);
 const render=({part}:typeof ranked[number])=><Part key={part.id} donor={donor} part={part} records={records} onChoose={onChoose}/>;
 const situational=ranked.filter(r=>r.rank===2),unknown=ranked.filter(r=>r.rank===3);
 const main=ranked.filter(r=>r.rank<2);
 return <div className="anatomy-options">
  <p>Проверьте наличие и сохранность частей. Сложность каждой выбранной единицы прибавляется к предыдущей. Раскройте компонент, чтобы увидеть его свойства и рецепты.</p>
   {main.length?main.map(render):<small>Для этой формы нет уверенно установленных частей. Уточните строение у мастера.</small>}
  {!!situational.length&&<details><summary>Зависят от обстоятельств · {situational.length}</summary>{situational.map(render)}</details>}
  {!!unknown.length&&<details><summary>На проверку мастеру · {unknown.length}</summary>{unknown.map(render)}</details>}
 </div>;
}
