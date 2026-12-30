import {ranked} from '../encyclopedia/search';
import LootUse from './LootUse';
import {useState} from 'react';
import type {PlayerRecord} from '../player/catalog';
import {playerText} from '../player/text';
import {harvestValueIsPerUnit,referenceMaterialPrice} from '../encyclopedia/materials';
import {groupLootVariants,type LootReferenceGroup} from '../encyclopedia/lootVariants';
import ReferenceTooltip from './ReferenceTooltip';
function LootRow({group,all}:{group:LootReferenceGroup;all?:readonly PlayerRecord[]}){
 const [id,setId]=useState(group.variants[0].id),material=group.variants.find(row=>row.id===id)??group.variants[0];
 return <><tr><td>{group.variants.length>1&&<label className="reference-variant">{group.name}<select value={material.id} onChange={event=>setId(event.target.value)}>{group.variants.map(row=><option key={row.id} value={row.id}>{row.name.includes('·')?row.name.split('·').slice(1).join('·').trim():row.name}</option>)}</select></label>}
 <LootUse m={material} rows={all??[]} only="label"/>
 {group.note&&<small>{group.note}</small>}{material.note&&<small>{playerText(material.note)}</small>}{material.harvest?.supplies&&<small>{material.harvest.supplies}</small>}</td>
 <td data-label="Сложность">{material.harvest?.dc==null?(material.harvest?.difficultyCondition??'Не подтверждена'):'СЛ '+material.harvest.dc}</td><td data-label="Количество">{material.harvest?.quantity==null?(material.harvest?.quantityCondition??'Не подтверждено'):material.harvest.quantity+' '+(material.unit??'')}</td><td data-label={harvestValueIsPerUnit(material.source,'price')?'Цена / ед.':'Цена по книге'}>{material.harvest?.price??referenceMaterialPrice(material.id)??'Не указана'}</td><td data-label={harvestValueIsPerUnit(material.source,'weight')?'Вес / ед.':'Вес по книге'}>{material.harvest?.weight??'Не указан'}</td><td data-label="Применение"><LootUse m={material} rows={all??[]} only="uses"/></td></tr></>;
}
export default function ReferenceLoot({records,source,all}:{all?:readonly PlayerRecord[];records:readonly PlayerRecord[];source:string}){
 const [expanded,expand]=useState(false),[query,filter]=useState('');
 const groups=groupLootVariants(records);
 const found=ranked(groups,query,g=>[g.name,g.variants.map(x=>x.name).join(';')]);
 const unitPrice=harvestValueIsPerUnit(source,'price'),unitWeight=harvestValueIsPerUnit(source,'weight');
 return <div className="reference-ingredients field-loot">{groups.length>6&&<label className="roll-field">Найти трофей · {groups.length}<input type="search" value={query} onChange={e=>filter(e.target.value)}/></label>}<div className="small-loot-help">СЛ <ReferenceTooltip label="Сложность разделки">Сравните применимую проверку разделки со СЛ компонента по правилам выбранной книги.</ReferenceTooltip> · Цена и вес <ReferenceTooltip label="Объём цены и веса">{unitPrice?'Цена и вес относятся к одной указанной единице: компоненту, флакону или упаковке. Для нескольких единиц значение таблицы не является общей суммой.':'Единичная или общая база цены и веса ещё не сверена для этого источника.'}</ReferenceTooltip></div><table><thead><tr><th>Компонент</th><th>СЛ <ReferenceTooltip label="Сложность разделки">Сравните применимую проверку разделки со СЛ компонента по правилам выбранной книги.</ReferenceTooltip></th><th>Количество</th><th>{unitPrice?'Цена / ед.':'Цена по книге'} <ReferenceTooltip label="Объём цены и веса">{unitPrice?'Цена и вес относятся к одной указанной единице: компоненту, флакону или упаковке. Для нескольких единиц значение таблицы не является общей суммой.':'Единичная или общая база цены и веса ещё не сверена для этого источника.'}</ReferenceTooltip></th><th>{unitWeight?'Вес / ед.':'Вес по книге'}</th><th>Применение и рецепты</th></tr></thead><tbody>{found.slice(0,expanded||query||groups.length<=6?undefined:5).map(group=><LootRow key={group.id} group={group} all={all}/>)}</tbody></table>{!found.length&&<p>Нет совпадений</p>}{groups.length>6&&!query&&<button type="button" className="quiet-button all-loot" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Свернуть трофеи':'Ещё трофеев · '+(groups.length-5)}</button>}{unitPrice&&unitWeight&&<small>Цена и вес приведены за одну табличную единицу материала: часть, флакон или целый мешок. Цена — базовая стоимость перепродажи.</small>}</div>;
}
