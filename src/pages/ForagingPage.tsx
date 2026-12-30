import {useEffect,useMemo,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {activities,findOdds,forestFlavour,foragingRows,localFinds} from '../player/foraging';
import {expeditionBiomes,expeditionKinds,expeditionTargets,kibblesBiomes} from '../rulesets/kibblesGathering';
import {asMode,methods,useGatherCheck} from '../components/GatherCheck';
import {chance,useTrades} from '../player/artisans';
import {recipeKey} from '../components/Artisan';
import {referenceMaterialPrice} from '../encyclopedia/materials';
import {loadUnifiedCatalogForView as loadUnifiedCatalog,type PlayerRecord} from '../player/referenceCatalog';
import {kDishRecord} from '../player/culinaryRecords';
import {kMeals,kUses} from '../player/kibblesMeals';

export default function ForagingPage(){
 const [params,change]=useSearchParams();
 const biome=kibblesBiomes.find(b=>b===params.get('biome'))??'Лес';
 const kinds=activities.filter(k=>expeditionBiomes(k).includes(biome));
 const kind=kinds.find(k=>k===params.get('kind'))??'reagents';
 const mode=asMode(params.get('mode')),travel=mode==='travel';
 const {bonus,fields,carry}=useGatherCheck(kind,mode);
 const {prefs}=useTrades();
 const roll=params.get('roll')??'';
 const [records,set]=useState<PlayerRecord[]>([]);
 const [error,warn]=useState(false);
 useEffect(()=>{let active=true;loadUnifiedCatalog().then(r=>{if(active)set(r.records.filter(x=>x.source==='kibbles-ru'))}).catch(()=>{if(active)warn(true)});return()=>{active=false}},[]);
 const finds=useMemo(()=>localFinds(biome),[biome]);
 const targets=useMemo(()=>expeditionTargets(kind,biome),[kind,biome]);
 const range=foragingRows(biome,kind).find(r=>r.from<=Number(roll)&&r.to>=Number(roll)&&Number.isInteger(Number(roll)));
 const desired=new Set(records.filter(r=>prefs.wishes.includes(recipeKey(r))).flatMap(r=>r.ingredients?.map(i=>i.id)??[]))
 for(const dish of kMeals)if(prefs.wishes.includes(recipeKey(kDishRecord(dish))))for(const slot of dish.parts)for(const id of slot.ids)desired.add(id);
 const shown=finds.filter(f=>(mode!=='target'||targets.some(t=>t.id===f.id))&&f.ways.some(w=>w.kind===kind)&&(!roll||range?.find.drops.some(d=>d.id===f.id))).sort((a,b)=>Number(desired.has(b.id))-Number(desired.has(a.id)));
 const url=(extra:Record<string,string>)=>'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',mode,kind,biome,...extra});
 return <div className="page stack wild-page">
 <p className="eyebrow gold">Кибблз · сбор и охота</p><h1 className="page-title">Что можно найти?</h1>
 <div className="wild-pickers"><label className="roll-field gather-mode">Как ищем?<select value={mode} onChange={e=>change({biome,kind,mode:e.target.value})}>{Object.entries(methods).map(([v,name])=><option key={v} value={v}>{name}</option>)}</select></label>
 {mode!=='ubiquitous'&&
 <div className="catalog-toolbar"><label className="roll-field">Местность<select value={biome} onChange={e=>change({mode,biome:e.target.value,kind})}>{kibblesBiomes.map(b=><option key={b}>{b}</option>)}</select></label>
 {mode!=='target'&&<label className="roll-field">к100 · если уже бросили<input type="number" min="1" max="100" placeholder="Показать всё" value={roll} onChange={e=>change({mode,biome,kind,roll:e.target.value},{replace:true})}/></label>}</div>
 }</div>
 {mode==='ubiquitous'?<><p>Выберите распространённый ресурс. Таблица местности не нужна.</p><Link className="action-button" state={carry} to={url({})}>Выбрать ресурс и бросить</Link></>:<>
 <p>{finds.length} разных ресурсов в этой местности. Одна находка может встречаться в нескольких категориях.</p>
 <div className="action-row">{kinds.map(k=><button className="book-switch" type="button" key={k} aria-pressed={kind===k} onClick={()=>change({mode,biome,kind:k})}>
 {k==='reagents'?'Травы и реагенты':k==='materials'?'Сырьё':'Еда и охота'}&nbsp;·&nbsp;{finds.filter(f=>f.ways.some(w=>w.kind===k)).length}</button>)}</div>
 <section className="panel stack"><h2>{expeditionKinds[kind]} · {biome}</h2>
 {fields}
 {mode==='target'?<p>Один выбранный ресурс при успехе. Эссенции исключены. Ниже только допустимые цели.</p>:<>
 <div className="action-row"><button className="action-button" onClick={()=>change({mode,biome,kind,roll:String(1+Math.floor(Math.random()*100))},{replace:true})}>Бросить к100</button>
 {roll&&<button className="quiet-button" onClick={()=>change({mode,biome,kind})}>Все находки</button>}
 <Link className="text-link" state={carry} to={url(range?{roll}:{})}>Провести вылазку</Link></div>
 {roll&&<strong role="status">{!range?'Введите целое число от 1 до 100':range.find.issue??(shown.length?'к100 · '+roll+' → '+shown.map(r=>r.name).join(', '):'Ничего не найдено')}</strong>}
 <details><summary>Как провести сбор и определить количество</summary>
 <p>За 8 часов поиска — два броска к100. При медленном переходе — одна попытка с помехой на проверку. Один результат к100 может дать несколько находок сразу.</p>
 <p>Прибавьте модификатор характеристики к к20. Если итог не ниже СЛ, бросьте кость количества для каждой находки. При помехе бросьте дважды и берите меньший итог. Выбор в справочнике ничего не добавляет в запасы.</p></details></>}
 </section>
 {error&&<p>Не удалось загрузить связи рецептов. Таблицы сбора доступны.</p>}
 <div className="wild-finds">{shown.map(f=>{
 const m=records.find(r=>r.section==='materials'&&r.id===f.id);
 const recipes=records.filter(r=>r.section==='recipes'&&r.ingredients?.some(i=>i.id===f.id));
 const dishes=m?kUses(m):[];
 const ways=f.ways.filter(w=>w.kind===kind&&(!roll||w.from<=Number(roll)&&w.to>=Number(roll)));
 const odds=findOdds(f.ways.filter(w=>w.kind===kind),bonus,travel),price=m?.facts?.find(row=>/Цена по категории|Стоимость единицы/.test(row.label))?.value??referenceMaterialPrice(f.id)??m?.marketSource?.price;
 const target=targets.find(t=>t.id===f.id);
 return <section key={f.id} className="panel">
 <h3><Link className="text-link" to={'/materials?entry='+encodeURIComponent(f.id)}>{f.name}</Link>{desired.has(f.id)&&<small className="success-text"> · нужно по плану</small>}</h3>
 <small>Цена · {price??'уточните у мастера'}</small>
 {mode==='target'&&target?<p>СЛ {target.dc} · 1 шт.{bonus!==undefined?' · шанс '+chance(target.dc,bonus)+'%':''}</p>:<>
 <p>Выпадение · {odds.encounter}%{odds.daily!==undefined&&<> · с проверкой за попытку {Number(odds.perAttempt!.toFixed(2))}%{!travel&&<> · хотя бы раз за день {Number(odds.daily.toFixed(2))}%</>}</>}</p>
 {ways.map(w=><p key={w.from}><strong>к100 · {w.from===w.to?w.from:w.from+'–'+w.to}</strong> · СЛ {w.dc} · количество {w.quantity}{bonus!==undefined?' · проверка '+chance(w.dc,bonus,travel?'disadvantage':'normal')+'%':''}</p>)}</>}
 {biome==='Лес'&&forestFlavour[f.id]&&<details><summary>Как описать находку</summary><small>Художественный пример без новых свойств</small><p>{forestFlavour[f.id]}</p></details>}
 {!!recipes.length&&<details><summary>Рецепты · {recipes.length} · например, {recipes[0].name}</summary>
 <ul>{recipes.map(r=><li key={r.id}><Link className="text-link" to={'/recipes?entry='+encodeURIComponent(r.id)}>{r.name}</Link></li>)}</ul></details>}
 {!!dishes.length&&<details><summary>Блюда · {dishes.length}</summary><ul>{dishes.map(d=><li key={d.id}><Link className="text-link" to={'/cooking?kmeal='+d.id}>{d.name}</Link></li>)}</ul></details>}
 <div className="action-row"><Link className="text-link" to={'/materials?entry='+encodeURIComponent(f.id)}>Свойства и применение</Link>
 {targets.some(t=>t.id===f.id)&&<Link className="text-link" state={carry} to={url({mode:'target',material:f.id})}>Искать целенаправленно · 8 ч</Link>}</div></section>
 })}</div></>}</div>;
}
