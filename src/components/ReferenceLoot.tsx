import MaterialReference,{MaterialRuleNotices} from './MaterialReference';
import RecipeReference from './RecipeReference';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import type {PlayerRecord} from '../player/catalog';
import {playerText} from '../player/text';
import {harvestValueIsPerUnit,referenceMaterialPrice} from '../encyclopedia/materials';
import {groupLootVariants,type LootReferenceGroup} from '../encyclopedia/lootVariants';
import ReferenceTooltip from './ReferenceTooltip';
function LootRow({group,all}:{group:LootReferenceGroup;all?:readonly PlayerRecord[]}){
 const [id,setId]=useState(group.variants[0].id),material=group.variants.find(row=>row.id===id)??group.variants[0];
 const [open,toggle]=useState(false);
 const recipes=open?all?.filter(r=>r.section==='recipes'&&r.ingredients?.some(i=>i.id===material.id)):[];
 return <><tr><td>{group.variants.length>1&&<label className="reference-variant">{group.name}<select value={material.id} onChange={event=>setId(event.target.value)}>{group.variants.map(row=><option key={row.id} value={row.id}>{row.name.includes('·')?row.name.split('·').slice(1).join('·').trim():row.name}</option>)}</select></label>}
 <button className="loot-toggle" aria-expanded={open} onClick={()=>toggle(!open)}>{open?'▾':'▸'} {material.name}</button>
 {group.note&&<small>{group.note}</small>}{material.note&&<small>{playerText(material.note)}</small>}{material.harvest?.supplies&&<small>{material.harvest.supplies}</small>}</td>
 <td data-label="Сложность">{material.harvest?.dc==null?(material.harvest?.difficultyCondition??'Не подтверждена'):'СЛ '+material.harvest.dc}</td><td data-label="Количество">{material.harvest?.quantity==null?(material.harvest?.quantityCondition??'Не подтверждено'):material.harvest.quantity+' '+(material.unit??'')}</td><td data-label={harvestValueIsPerUnit(material.source,'price')?'Цена / ед.':'Цена по книге'}>{material.harvest?.price??referenceMaterialPrice(material.id)??'Не указана'}</td><td data-label={harvestValueIsPerUnit(material.source,'weight')?'Вес / ед.':'Вес по книге'}>{material.harvest?.weight??'Не указан'}</td></tr>{open&&<tr className="loot-extra"><td colSpan={5}>
 <MaterialReference id={material.id} name={material.name}/><MaterialRuleNotices ids={[material.id]}/>
 {recipes?.map(r=><details key={r.id}><summary>{r.name}</summary><RecipeReference record={r} records={all??[]} showItem/></details>)}
 <Link className="text-link" to={'/materials?entry='+encodeURIComponent(material.id)}>Все сведения о материале</Link>
 </td></tr>}</>;
}
export default function ReferenceLoot({records,source,all}:{all?:readonly PlayerRecord[];records:readonly PlayerRecord[];source:string}){
 const unitPrice=harvestValueIsPerUnit(source,'price'),unitWeight=harvestValueIsPerUnit(source,'weight');
 return <div className="reference-ingredients"><table><thead><tr><th>Компонент</th><th>СЛ <ReferenceTooltip label="Сложность разделки">Сравните применимую проверку разделки со СЛ компонента по правилам выбранной книги.</ReferenceTooltip></th><th>Количество</th><th>{unitPrice?'Цена / ед.':'Цена по книге'} <ReferenceTooltip label="Объём цены и веса">{unitPrice?'Цена и вес относятся к одной указанной единице: компоненту, флакону или упаковке. Для нескольких единиц значение таблицы не является общей суммой.':'Единичная или общая база цены и веса ещё не сверена для этого источника.'}</ReferenceTooltip></th><th>{unitWeight?'Вес / ед.':'Вес по книге'}</th></tr></thead><tbody>{groupLootVariants(records).map(group=><LootRow key={group.id} group={group} all={all}/>)}</tbody></table>{unitPrice&&unitWeight&&<small>Цена и вес приведены за одну табличную единицу материала: часть, флакон или целый мешок. Цена — базовая стоимость перепродажи.</small>}</div>;
}
