import {useTrades} from '../player/artisans';
import {useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {mealPlans,mealName} from '../player/mealFinder';
import type {InventoryLine} from '../types/catalog';
import type {PlayerRecord} from '../player/catalog';
import {helianaCookingDc,helianaCookingTiers,helianaDishKey,helianaBossMealEffect} from '../rulesets/helianaCooking';
import {helianaFoodEffect} from '../rulesets/helianaFoodEffects';
import {essenceLabels} from '../data/helianaCookingLabels';
import {referenceEffectText} from '../encyclopedia/referenceText';
import {matchesSearch,prepareSearchText} from '../encyclopedia/search';
import {MealBenefit} from './Trades';
import {CheckHelp} from './FieldGuide';

function IngredientLinks({items,title}:{items:PlayerRecord[];title:string}){
 if(!items.length)return null;
 return <details><summary>{title} · {items.length}</summary>
  <ul>{items.map(m=><li key={m.id}><Link className="text-link" to={'/materials?entry='+encodeURIComponent(m.id)}>{m.displayName??m.name}</Link></li>)}</ul>
 </details>;
}

export default function MealMatches({records,lines,only,text}:{records:PlayerRecord[];lines:InventoryLine[];only:boolean;text:string}){
 const plans=useMemo(()=>mealPlans(records,lines),[records,lines]);
 const [filter,set]=useState(''),[more,expand]=useState(false);
 const {prefs:prefs}=useTrades();
 const [owned,limit]=useState(false);
 const [tools,utensils]=useState(prefs.held.includes('cook')),[heat,fire]=useState(false);
 const ready=(p:typeof plans[number])=>p.status!=='Состав собран'?p.status:tools&&(heat||p.dish.cold)?'Можно приготовить':'Нужны условия приготовления';
 const query=prepareSearchText(text);
 const matches=plans.filter(p=>(!owned||prefs.known.includes('cook'))&&(!filter||(filter==='Не хватает одного ингредиента'?p.missing.length+Number(!p.tiers.length)===1:filter==='Требуется эссенция'?!p.tiers.length:filter==='Не хватает ингредиентов'?p.missing.some(s=>!s.required):ready(p)===filter))&&matchesSearch(p.search,query));
 if(!only&&!matches.some(p=>p.matched||p.tiers.length))return null;
 return <section className="stack"><h3>Блюда Хелианы · {matches.length}</h3>
 {only&&<><div className="action-row"><label className="checkbox-label"><input type="checkbox" checked={tools} onChange={e=>utensils(e.target.checked)}/>Есть кухонная утварь</label>
 <label className="checkbox-label"><input type="checkbox" checked={heat} onChange={e=>fire(e.target.checked)}/>Есть источник тепла</label></div>
 <label className="checkbox-label"><input type="checkbox" checked={owned} onChange={()=>limit(!owned)}/>По владению повара · все блюда за 1 ч</label>
 <label className="roll-field">Готовность<select value={filter} onChange={e=>set(e.target.value)}><option value="">Все блюда</option>{['Можно приготовить','Не хватает одного ингредиента','Нужны условия приготовления','Не хватает ингредиентов','Требуется эссенция','Требуется особый трофей'].map(s=><option key={s}>{s}</option>)}</select></label></>}
 <small>Для каждого блюда запас проверяется заново. Для приготовления также нужны утварь, время и проверка.</small>
 {!matches.length&&<p>Нет блюд по выбранным условиям.</p>}
 {matches.slice(0,only||more?undefined:3).map(plan=>{const {dish,tiers,slots,status,matched}=plan;return <details key={dish.name} className="panel">
 <summary>{mealName(dish)} · {status}{status==='Состав собран'?' · '+ready(plan):''} · {matched}/{slots.length}</summary>
 <p>Эссенция × 1 · {tiers.map(t=>essenceLabels[t]).join(', ')||'нет подходящей'}</p>
 {!tiers.length&&<IngredientLinks items={plan.essences} title="Где добыть подходящую эссенцию"/>}
 {slots.map(({choice,required,label,kind,held,options},i)=><div key={i}>
 <strong>{label} × 1 · </strong>{choice?<Link className="text-link" to={'/materials?entry='+encodeURIComponent(choice.id)}>{choice.displayName??choice.name}</Link>:required?<Link className="text-link" to={'/materials?entry='+encodeURIComponent(required)}>Найти трофей</Link>:'не хватает'}
 {!choice&&!required&&<IngredientLinks items={options} title="Что подойдёт и где добыть"/>}
 {choice?.componentGuide?.hazard&&<small>При сборе · {choice.componentGuide.hazard}</small>}
 {held.length>1&&<small> · вместо выбранного подойдут {held.slice(1).map(m=>m.displayName??m.name).join(', ')}</small>}
 {choice&&tiers.map(t=>{
 const effect=required?helianaBossMealEffect(dish,t):choice.creatureType&&helianaFoodEffect(kind,choice.creatureType,helianaCookingTiers.indexOf(t))?.description;
 return effect?<p key={t}>{essenceLabels[t]} · {referenceEffectText(effect)}</p>:null;
 })}
 </div>)}
 <p><CheckHelp ability="Телосложение" skill="кухонная утварь"/> · СЛ {helianaCookingDc(dish)} · 1 ч · {dish.cold?'нагрев необязателен':'нужен нагрев'} · 4 порции. Съесть в течение часа, действие 8 ч.</p>
 <MealBenefit/>
 <small>Немагические замены не засчитаны. Кроме эссенции нужен хотя бы один магический ингредиент. {dish.boss&&'Замена трофея требует решения мастера и лишает блюдо особого эффекта.'}</small>
 <p><Link className="text-link" to={'/cooking?'+new URLSearchParams({dish:helianaDishKey(dish),essence:tiers[0]??'',...Object.fromEntries(slots.map((s,i)=>['part'+i,s.choice?.id??'']))})}>Варианты ингредиентов и эффекты</Link></p>
 </details>})}
 {!only&&matches.length>3&&<button className="text-link" onClick={()=>expand(!more)}>{more?'Свернуть блюда':'Все блюда · '+matches.length}</button>}
 </section>
}
