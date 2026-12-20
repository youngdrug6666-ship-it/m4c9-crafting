import ReferenceTooltip from './ReferenceTooltip';
import LootUse from './LootUse';
import {Link} from 'react-router-dom';
import {anatomyLabels,anatomyStatus} from '../encyclopedia/anatomyStatus';
import type {PlayerRecord} from '../player/catalog';


function Part({donor,part,records,onChoose}:{donor:PlayerRecord;part:PlayerRecord;records:PlayerRecord[];onChoose:(id:string)=>void}){
 const info=anatomyStatus(donor,part);
 if(!info)return null;
 const price=part.componentGuide?.trade;
 return <div className="part-guide">
 <div><LootUse m={part} rows={records} only="label"/> <strong>{part.facts?.[0]?.value}</strong>
 {price&&<span className="guide-price"> · {price.ordinary.sell} / {price.supplied.sell} зм</span>}
 <small title={info.reason}>{anatomyLabels[info.status]}{part.componentGuide?.hazard&&<strong className="hazard-label"> · Опасно</strong>}</small></div>
 <LootUse m={part} rows={records} only="uses"/>
 <button type="button" className="quiet-button" onClick={()=>onChoose(part.id)}>К сбору</button>
 <details><summary>{part.componentGuide?.hazard?'Риск и условия':'Почему эта часть'}</summary>{info.reason} {part.componentGuide?.hazard}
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
  <p>Количество решает мастер. Цена за штуку без расходников / с ними <ReferenceTooltip label="Как читать цены разделки">Базовые цены без поправок спроса и торга. Для второго варианта стоимость расходников в золотых равна сложности каждой начатой единицы. Расходники не вычтены из цены продажи. Нажмите на название для просмотра закупочной цены.</ReferenceTooltip></p>
   {main.length?main.map(render):<small>Для этой формы нет уверенно установленных частей. Уточните строение у мастера.</small>}
  {!!situational.length&&<details><summary>Зависят от обстоятельств · {situational.length}</summary>{situational.map(render)}</details>}
  {!!unknown.length&&<details><summary>На проверку мастеру · {unknown.length}</summary>{unknown.map(render)}</details>}
 </div>;
}
