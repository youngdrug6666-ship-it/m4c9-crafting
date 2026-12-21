import {Link} from 'react-router-dom';
import type {PlayerRecord} from '../player/catalog';
import type {HuntLoot} from '../encyclopedia/huntLoot';

export default function HuntLootReference({loot,records,mealsFor}:{mealsFor?:(card:PlayerRecord)=>string[];loot:HuntLoot;records:readonly PlayerRecord[]}){
 const cards=new Map(records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2').map(r=>[r.id,r]));
 return <div className="stack">
  <p>Каждая выбранная единица увеличивает общую СЛ на указанное значение. Предел относится ко всей туше.</p>
  <div className="reference-ingredients"><table>
   <thead><tr><th>Компонент</th><th>К СЛ за единицу</th><th>Предел</th></tr></thead>
   <tbody>{loot.parts.map(part=>{
    const card=cards.get(part.id);
    const meals=card&&mealsFor?mealsFor(card):[];
    return <tr key={part.id}><td>{card?<Link to={'/materials?entry='+encodeURIComponent(part.id)+'&donor='+encodeURIComponent(loot.donorId)}>{card.name}</Link>:'Карточка недоступна'}
     {meals.length>0&&<small>Кулинария · {meals.join(', ')}</small>}{part.note&&<small>{part.note}</small>}{card?.componentGuide?.hazard&&part.id.endsWith(':lifespark')&&<small>{card.componentGuide.hazard}</small>}</td>
     <td data-label="К СЛ за единицу">+{part.dc}</td><td data-label="Предел">{part.limit===null?'Не указан':part.limit+' шт.'}</td></tr>;
   })}</tbody>
  </table></div>
  {!!loot.essences.length&&<div><strong>Эссенция · не более одной</strong>
   {loot.essences.map(part=><div key={part.id+'-'+part.note}>{part.note&&<small>{part.note} · </small>}
    {cards.has(part.id)?<Link className="text-link" to={'/materials?entry='+encodeURIComponent(part.id)+'&donor='+encodeURIComponent(loot.donorId)}>{cards.get(part.id)!.name}</Link>:'Карточка недоступна'} · к СЛ +{part.dc}
   </div>)}</div>}
  {loot.warning&&<p className="note">{loot.warning}</p>}
 </div>;
}
