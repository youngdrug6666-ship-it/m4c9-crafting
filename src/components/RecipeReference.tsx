import SupplyDetails from './SupplyDetails';
import {RecipeMark} from './Artisan';
import RuleHint from '../components/RuleHint';
import {PotionWorkNote,TradeNote,readSettings,type Settings} from './Trades';
import {catalogPreview} from '../encyclopedia/catalogPreview';
import {ingredientOrigin,distinctRecipeNote} from '../encyclopedia/recipeDisplay';
import {findItemDescription} from '../encyclopedia/descriptions';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {playerSourceName,type PlayerRecord} from '../player/catalog';
import ItemPropertyDetails from './ItemPropertyDetails';
import {playerText} from '../player/text';
import {recipeBlockReason,recipeMethodLabel} from '../player/recipeDistinctions';
import ReferenceTooltip from './ReferenceTooltip';
import {MaterialRuleNotices} from './MaterialReference';
import {referenceAmount,referenceRarity} from '../encyclopedia/format';
export default function RecipeReference({record,records,matchedId,initialVariant,makeBase=false,prefs=readSettings(),showItem=false,standalone=false}:{record:PlayerRecord;records:readonly PlayerRecord[];matchedId?:string;initialVariant?:string;makeBase?:boolean;prefs?:Settings;showItem?:boolean;standalone?:boolean}){
 const variants=record.referenceVariants??[],[selection,setSelection]=useState(initialVariant??'');
 const variant=variants.find(row=>row.id===(selection||matchedId))??
   (makeBase?variants.find(row=>row.status==='supported'&&row.potionWork):undefined)??variants[0];
 const ingredients=variant?.ingredients??record.ingredients??[];
 const facts=variant?.facts??record.facts??[];
 const blocked=variant?variant.status==='blocked':record.blocked;
 const note=blocked&&!variant?undefined:distinctRecipeNote(record.note,ingredients);
 const conditions=[...new Set([...(variant?.conditions??[]),...(note?[note]:[]),...(record.recipeRequirement?[record.recipeRequirement]:[])].map(playerText).filter(Boolean))];
 const label=recipeMethodLabel(record);
 const title=label?record.name+' · '+label:record.name;
 const choice=variant?.workshopChoice;
 const suffix=variant?.catalogChoice?'&plan='+encodeURIComponent(variant.catalogChoice):choice?('beads' in choice?'&beads='+choice.beads:
   '&tier='+choice.tier+(choice.time?'&time='+choice.time:'')):'';
 return <article className="recipe-reference">
  {!standalone&&<header><div><h3>{showItem?<ReferenceTooltip titleButton label={title}>{()=>catalogPreview(
    variant?{...record,referenceVariants:[variant]}:record,records,size=>size
   )}</ReferenceTooltip>:title}</h3><span className="recipe-source">{playerSourceName(record.source)}</span></div>
   {record.rarity&&!variant&&!(showItem&&findItemDescription(record.id,record.aliases,record.related)?.variantIds?.length)&&<span className="rarity">{referenceRarity(record.rarity)}</span>}</header>}
  {showItem&&<ItemPropertyDetails shownSource={standalone?undefined:record.source} key={record.id} id={record.id} englishName={record.aliases} related={record.related} compact/>}
  {variants.length>1&&<label className="reference-variant">Вариант
   <select value={variant?.id} onChange={event=>setSelection(event.target.value)}>{variants.map((row,index)=><option key={row.id} value={row.id}>{row.label}{variants.some(other=>other.id!==row.id&&other.label===row.label)?' · '+(index+1):''}{row.status==='blocked'?' · ограничение':''}</option>)}</select></label>}
  {variants.length===1&&<p className="recipe-variant-name">{variant.label}</p>}
  {matchedId&&variant&&variant.id!==matchedId&&<p className="reference-hold">Это другой способ. Запасы выше рассчитаны для подобранного варианта. <button className="text-link" onClick={()=>setSelection('')}>Вернуть подбор</button></p>}
  {variant?.potionWork&&<PotionWorkNote key={variant.id} recipe={record} variant={variant} prefs={prefs}/>}
  {standalone&&<h2 className="current-recipe">Рецепт · {playerSourceName(record.source)}</h2>}
  <RecipeMark r={record} variant={variant?.id}/>
  {(prefs.enabled||prefs.known.length>0)&&<TradeNote recipe={variant?{...record,ingredients:ingredients.flatMap(i=>i.id?[{...i,id:i.id}]:[]),facts,blocked:!!blocked}:record} prefs={prefs}/>}
  {variant?.base&&<p className="recipe-base"><strong>Основа:</strong> {variant.base}</p>}
  <div className="reference-ingredients recipe-supplies"><table><caption>Необходимые компоненты</caption><thead><tr><th>Компонент</th><th>Количество</th><th>Где получить</th></tr></thead><tbody>
   {ingredients.map((part,index)=>{
    const material=part.id?records.find(row=>row.section==='materials'&&row.id===part.id):undefined;
    const donors=material?records.filter(row=>row.section==='monsters'&&material.related?.includes(row.id)):[];
    const name=blocked&&part.name!==part.id?part.name:material?.name??(part.name===part.id?'Название компонента не подтверждено':part.name);
    return <tr key={(part.id??part.name)+':'+index}><td>{material?<Link to={'/materials?entry='+encodeURIComponent(material.id)}>{name}</Link>:name}</td>
     <td data-label="Количество">{referenceAmount(part.quantity,part.unit)}</td><td data-label="Где получить">{donors.length?donors.map((donor,index)=><span key={donor.id}>{index>0?', ':''}<Link to={'/monsters?entry='+encodeURIComponent(donor.id)}>{donor.name}</Link></span>):material?<Link to={'/materials?entry='+encodeURIComponent(material.id)}>{ingredientOrigin(material)}</Link>:'Источник не подтверждён'}{material&&<SupplyDetails material={material} records={records}/>}</td></tr>;
   })}
   {!ingredients.length&&<tr><td colSpan={3}>Компоненты этого способа пока не представлены в справочнике.</td></tr>}
  </tbody></table></div>
  {!!facts.length&&<dl className="recipe-reference-facts">{facts.map((fact,index)=><div key={fact.label+index}><dt>{fact.label}{/инструмент|владение/iu.test(fact.label)&&<RuleHint term="Владение инструментами"/>}{fact.label==='Успешные проверки'&&record.source==='kibbles-ru'&&<ReferenceTooltip label="Как считать проверки">Каждая попытка занимает 2 часа. Итог не ниже СЛ даёт 2 часа прогресса и прерывает серию провалов. При неудаче прогресса нет. Три провала подряд срывают изготовление и расходуют материалы.</ReferenceTooltip>}{/Проверка|Сложность/.test(fact.label)&&<RuleHint term="Проверка изготовления"/>}</dt><dd>{playerText(fact.value)}</dd></div>)}</dl>}
  {!variant&&!!record.enchantmentMethods?.length&&<ul className="reference-conditions">{record.enchantmentMethods.map(method=><li key={method}>{playerText(method)}</li>)}</ul>}
  {!!conditions.length&&<ul className="reference-conditions">{conditions.map((text,index)=><li key={index}>{text}</li>)}</ul>}
  <MaterialRuleNotices ids={ingredients.flatMap(part=>part.id?[part.id]:[])}/>
  {blocked&&<p className="reference-hold">{playerText(recipeBlockReason(record,variant))}</p>}
  {blocked&&record.id==='second-chance'&&<Link className="text-link" to="/harvest?helianaTrophy=second-chance#heliana-loose-trophies">Записать найденные часы →</Link>}
  {record.action&&!blocked&&<Link className="text-link" to={record.action+suffix}>Перейти к изготовлению →</Link>}
 </article>;
}
