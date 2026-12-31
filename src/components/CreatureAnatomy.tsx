import {useState} from 'react';
import ReferenceTooltip from './ReferenceTooltip';
import LootUse from './LootUse';
import {anatomyLabels,anatomyStatus} from '../encyclopedia/anatomyStatus';
import type {PlayerRecord} from '../player/catalog';


function Part({donor,part,records,onChoose}:{donor:PlayerRecord;part:PlayerRecord;records:PlayerRecord[];onChoose:(id:string)=>void}){
 const info=anatomyStatus(donor,part);
 if(!info)return null;
 const price=part.componentGuide?.trade;
 return <div className="part-guide">
 <div><LootUse donor={donor.id} m={part} rows={records} only="label" anatomy={info}/> <strong className="part-dc">{part.facts?.[0]?.value}</strong>
 {price&&<span className="guide-price"> · {price.ordinary.sell} / {price.supplied.sell} зм</span>}
 {part.componentGuide?.hazard&&<strong className="hazard-label"> · Опасно</strong>}</div>
 <details className="loot-applications"><summary>Применение</summary><LootUse donor={donor.id} m={part} rows={records} only="uses"/></details>
 <button type="button" className="add-part" aria-label={'К сбору · '+part.name} onClick={()=>onChoose(part.id)}>К сбору</button>
 </div>;
}
export default function CreatureAnatomy({donor,records,onChoose}:{donor:PlayerRecord;records:PlayerRecord[];onChoose:(id:string)=>void}){
 const [all,expand]=useState(false);
 const ranked=records.flatMap(part=>{
  if(part.section!=='materials'||part.source!=='heliana-en-v2'||!part.creatureType)return [];
  const info=anatomyStatus(donor,part);
  return info?[{part,rank:Object.keys(anatomyLabels).indexOf(info.status),excluded:info.status==='excluded'}]:[];
 }).sort((a,b)=>a.rank-b.rank);
 const render=({part}:typeof ranked[number])=><Part key={part.id} donor={donor} part={part} records={records} onChoose={onChoose}/>;
 const situational=ranked.filter(r=>r.rank===2),unknown=ranked.filter(r=>r.rank===3);
 const confirmed=ranked.filter(r=>r.rank===0),likely=ranked.filter(r=>r.rank===1);
 return <div className="anatomy-options">
  <p>Количество решает мастер. Цена за штуку без расходников / с ними <ReferenceTooltip label="Как читать цены разделки">Базовые цены без поправок спроса и торга. Для второго варианта стоимость расходников в золотых равна сложности каждой начатой единицы. Расходники не вычтены из цены продажи. Наведите на название или нажмите, чтобы узнать, почему часть подходит и сколько стоит её купить.</ReferenceTooltip></p>
   {!!confirmed.length&&<section className="part-group"><h3>{anatomyLabels.confirmed} · {confirmed.length}</h3>{confirmed.map(render)}</section>}
   {!!likely.length&&<section className="part-group"><h3>{anatomyLabels.plausible} · {likely.length}</h3>{likely.slice(0,all?undefined:4).map(render)}
   {likely.length>4&&<button type="button" className="quiet-button" aria-expanded={all} onClick={()=>expand(!all)}>{all?'Свернуть возможные части':'Ещё возможных частей · '+(likely.length-4)}</button>}</section>}
   {!confirmed.length&&!likely.length&&<small>Для этой формы нет уверенно установленных частей. Уточните строение у мастера.</small>}
  {!!situational.length&&<details><summary>Зависят от обстоятельств · {situational.length}</summary>{situational.map(render)}</details>}
  {!!unknown.length&&<details><summary>Недостаточно данных · {unknown.length}</summary>{unknown.map(render)}</details>}
 </div>;
}
