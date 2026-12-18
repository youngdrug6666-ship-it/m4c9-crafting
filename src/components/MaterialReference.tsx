import {heldHamundUse} from '../encyclopedia/heldHamundUse';
import {Link} from 'react-router-dom';
import {dishLabels,essenceLabels,ingredientLabels} from '../data/helianaCookingLabels';
import {helianaBossMealEffect,helianaCookingTiers,helianaDishes,helianaDishKey} from '../rulesets/helianaCooking';
import {helianaFoodEffect} from '../rulesets/helianaFoodEffects';
import {referenceEffectText} from '../encyclopedia/referenceText';
import type {PlayerRecord} from '../player/catalog';

export function MaterialCookingReference({entry}:{entry:PlayerRecord}) {
 const {cookingIngredient:ingredient,creatureType}=entry;
 const dishes=helianaDishes.filter(dish=>dish.boss===entry.id ||
  (ingredient && dish.slots.some((slot,index)=>slot===ingredient && (!dish.boss || index>0))));
 if(!dishes.length)return null;
 return <section className="panel"><h2>Кулинария Heliana</h2>
  {ingredient&&<p>Вид ингредиента: {ingredientLabels[ingredient]}</p>}
  <details><summary>Подходящие блюда ({dishes.length})</summary>
   <ul className="reference-conditions">{dishes.map(dish=><li key={dish.name}>
    <Link className="text-link" to={'/cooking?dish='+encodeURIComponent(helianaDishKey(dish))}>{dishLabels[dish.name]??dish.name}</Link>
   </li>)}</ul>
  </details>
  {ingredient&&creatureType&&<CookingEffects title="Эффекты ингредиента в блюде"
   effects={helianaCookingTiers.map((_,tier)=>helianaFoodEffect(ingredient,creatureType,tier)?.description)}/>}
  {dishes.filter(dish=>dish.boss===entry.id).map(dish=><CookingEffects key={dish.name}
   title={'Эффект трофея · '+(dishLabels[dish.name]??dish.name)}
   effects={helianaCookingTiers.map(tier=>helianaBossMealEffect(dish,tier))}/>)}

 </section>;
}
function CookingEffects({title,effects}:{title:string;effects:readonly (string|undefined)[]}) {
 if(!effects.some(Boolean))return null;
 return <details><summary>{title}</summary><dl className="recipe-reference-facts">
  {helianaCookingTiers.map((tier,index)=><div key={tier}><dt>{essenceLabels[tier]}</dt>
   <dd>{effects[index]?referenceEffectText(effects[index]):'Эффект не указан'}</dd></div>)}
 </dl></details>;
}
import {findMaterialProperties,materialRuleGroups} from '../encyclopedia/materials';
export function MaterialRuleNotices({ids}:{ids:readonly string[]}){
 return <>{materialRuleGroups(ids).map(group=><aside className="reference-hold" key={group.id}>
  <strong>{group.title}</strong><p>{group.summary}</p><details><summary>Последствия и снятие проклятия</summary><ul className="reference-conditions">{group.effects.map(text=><li key={text}>{text}</li>)}</ul></details>
 </aside>)}</>;
}
export default function MaterialReference({id,name}:{id:string;name?:string}){
 const properties=findMaterialProperties(id);if(!properties)return null;
 return <article className="material-reference">{name&&<h3>{name}</h3>}{properties.verificationStatus!=='confirmed'&&!properties.references.some(ref=>ref.bookId==='mm-2014')&&<p className="reference-hold">Отдельные условия требуют уточнения.</p>}<p>{properties.summary}</p>
  {heldHamundUse(id)&&<aside className="reference-hold"><strong>Изготовление недоступно</strong><p>{heldHamundUse(id)}</p>
    <Link className="text-link" to="/workshop?craftSystem=hamund3&hamundV3Status=blocked">Ограничения в мастерской</Link>
  </aside>}
  {!!properties.independentUses.length&&<div className="material-independent-use"><strong>Самостоятельное применение</strong><ul className="reference-conditions">{properties.independentUses.map(text=><li key={text}>{text}</li>)}</ul></div>}
 </article>;
}
