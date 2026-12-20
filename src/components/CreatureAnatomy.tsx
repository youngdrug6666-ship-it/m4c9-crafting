import LootUse from './LootUse';
import {Link} from 'react-router-dom';
import {anatomyLabels,anatomyStatus} from '../encyclopedia/anatomyStatus';
import type {PlayerRecord} from '../player/catalog';


function Part({donor,part,records,onChoose}:{donor:PlayerRecord;part:PlayerRecord;records:PlayerRecord[];onChoose:(id:string)=>void}){
 const info=anatomyStatus(donor,part);
 if(!info)return null;
 return <div className="part-guide">
 <div><LootUse m={part} rows={records} only="label"/> <strong>{part.facts?.[0]?.value}</strong>
 <small title={info.reason}>{anatomyLabels[info.status]}</small></div>
 <LootUse m={part} rows={records} only="uses"/>
 <button type="button" className="quiet-button" onClick={()=>onChoose(part.id)}>К сбору</button>
 <details><summary>Основание и условия</summary>{info.reason} {part.componentGuide?.hazard}
 {info.evidence&&<Link className="text-link" to={'/materials?entry='+encodeURIComponent(info.evidence)}> Таблица Хамунда</Link>}</details>
 </div>;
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
  <p>Берите только сохранившиеся части. Нажмите на название для подробностей.</p>
   {main.length?main.map(render):<small>Для этой формы нет уверенно установленных частей. Уточните строение у мастера.</small>}
  {!!situational.length&&<details><summary>Зависят от обстоятельств · {situational.length}</summary>{situational.map(render)}</details>}
  {!!unknown.length&&<details><summary>На проверку мастеру · {unknown.length}</summary>{unknown.map(render)}</details>}
 </div>;
}
