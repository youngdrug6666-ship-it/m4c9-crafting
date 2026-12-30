import {KMealLinks} from './KibblesMeals';
import {useState} from 'react';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {useTrades} from '../player/artisans';
import {approval,eligible} from '../player/perks';
import {preserveTrophy,trophyBatch,trophyMaterial,trophyValue} from '../player/kitchenOperation';
import {dishesFor} from '../player/mealFinder';
import {heldHamundUse} from '../encyclopedia/heldHamundUse';
import {Link} from 'react-router-dom';
import {dishLabels,essenceLabels,ingredientLabels} from '../data/helianaCookingLabels';
import {helianaBossMealEffect,helianaCookingTiers,helianaCookingDc,helianaDishKey} from '../rulesets/helianaCooking';
import {helianaFoodEffect} from '../rulesets/helianaFoodEffects';
import {referenceEffectText} from '../encyclopedia/referenceText';
import type {PlayerRecord} from '../player/catalog';

export function MaterialCookingReference({entry}:{entry:PlayerRecord}) {
 const {cookingIngredient:ingredient,creatureType}=entry;
 if(entry.source==='kibbles-ru')return <>{entry.id===trophyMaterial&&<TrophyPreservation/>}<KMealLinks entry={entry}/></>;
 const dishes=dishesFor(entry);
 if(!dishes.length)return null;
 return <section className="panel"><h2>Кулинария · Хелиана</h2><p>Пригодность для блюда не означает, что компонент безопасно есть сырым. Проверьте ограничения трофея.</p>
  {ingredient&&<p>Вид ингредиента: {ingredientLabels[ingredient]}</p>}
  <details><summary>Подходящие блюда ({dishes.length})</summary>
   <ul className="reference-conditions">{dishes.map(dish=><li key={dish.name}>
    <Link className="text-link" to={'/cooking?'+new URLSearchParams({dish:helianaDishKey(dish),...Object.fromEntries(dish.slots.flatMap((k,i)=>k===ingredient&&(!dish.boss||i>0)?[['part'+i,entry.id]]:[]))})}>{dishLabels[dish.name]??dish.name}</Link><small> · СЛ {helianaCookingDc(dish)} · {dish.slots.map((k,i)=>i===0&&dish.boss?'трофей охоты':ingredientLabels[k]).join(' + ')} + эссенция</small>
   </li>)}</ul>
  </details>
  {ingredient&&creatureType&&<CookingEffects title="Эффекты ингредиента в блюде"
   effects={helianaCookingTiers.map((_,tier)=>helianaFoodEffect(ingredient,creatureType,tier)?.description)}/>}
  {dishes.filter(dish=>dish.boss===entry.id).map(dish=><CookingEffects key={dish.name}
   title={'Эффект трофея · '+(dishLabels[dish.name]??dish.name)}
   effects={helianaCookingTiers.map(tier=>helianaBossMealEffect(dish,tier))}/>)}

 </section>;
}
function TrophyPreservation(){
 const {prefs,revision,current}=useTrades();
 const {selected:c,commit,previewOnly,saving}=useWorkspace();
 const [review,set]=useState('');
 const permission=approval(prefs);
 if(!eligible(permission,4))return null;
 const fresh=c&&!previewOnly?trophyBatch(c):undefined;
 const scope=JSON.stringify([revision,c?.id,fresh?.subjectId]);
 const saved=c?.entries.find(row=>row.materialId===trophyMaterial&&row.sourceBookId==='kibbles-ru')?.note;
 return <section className="trade-note stack">
 <strong>Мастер трофеев · M4C9</strong>
 {saved?.includes('Мастер трофеев')?<p role="status">{saved}. Повторная консервация недоступна.</p>:<>
 <p>Хранение обычного мяса от момента добычи · {trophyValue}. Свежесть и пригодность проверяет мастер.</p>
 {!prefs.held.includes('cook')?<Link className="text-link" to="/profile">Отметьте инструменты повара при себе</Link>:
 !fresh||!c?<small>Нужна одна целая партия в общих запасах. Смешанные партии учитывайте вручную.</small>:<>
 <strong>Ваш персонаж может применить специализацию</strong>
 <small>{c.name} · {fresh.line.quantity} шт. · {fresh.origin}. Количество не изменится.</small>
 {review!==scope?<button type="button" className="quiet-button" onClick={()=>set(scope)}>Законсервировать</button>:
 <div className="action-row"><button type="button" disabled={saving} className="quiet-button" onClick={()=>set('')}>Отмена</button>
 <button type="button" disabled={saving} className="action-button" onClick={()=>{
   const id=crypto.randomUUID();
   void commit(s=>preserveTrophy(s,c.id,id,fresh.subjectId,approval(current()),new Date().toISOString()))
 }}>Мастер подтвердил свежесть · сохранить срок</button></div>}
 </>}
 </>}
 </section>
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
