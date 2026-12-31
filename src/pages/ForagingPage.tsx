import {useEffect,useMemo,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {ChevronDown,Dices} from 'lucide-react';
import {activities,findOdds,forestFlavour,foragingRows,localFinds} from '../player/foraging';
import {expeditionBiomes,expeditionKinds,expeditionTargets,kibblesBiomes} from '../rulesets/kibblesGathering';
import {asMode,methods,useGatherCheck} from '../components/GatherCheck';
import {chance,useTrades} from '../player/artisans';
import {recipeKey} from '../components/Artisan';
import {referenceMaterialPrice} from '../encyclopedia/materials';
import {expeditionChecks} from '../encyclopedia/kibblesAcquisition';
import {loadUnifiedCatalogForView as loadUnifiedCatalog,type PlayerRecord} from '../player/referenceCatalog';
import {kDishRecord} from '../player/culinaryRecords';
import {kMeals,kUses} from '../player/kibblesMeals';
import '../forest322.css';

const categories={reagents:'Травы и реагенты',materials:'Сырьё',hunting:'Еда и охота'};
const interval=({from,to}:{from:number;to:number})=>from===to?String(from):from+'–'+to;

export default function ForagingPage(){
 const [params,change]=useSearchParams();
 const biome=kibblesBiomes.find(b=>b===params.get('biome'))??'Лес';
 const kinds=activities.filter(k=>expeditionBiomes(k).includes(biome));
 const kind=kinds.find(k=>k===params.get('kind'))??'reagents';
 const mode=asMode(params.get('mode')),travel=mode==='travel';
 const targeted=mode==='target',free=mode==='ubiquitous';
 const roll=targeted||free?'':params.get('roll')??'';
 const playing=params.has('mode')||!!roll;
 const {bonus,fields,carry}=useGatherCheck(kind,mode);
 const {prefs}=useTrades();
 const [records,set]=useState<PlayerRecord[]>([]);
 const [error,warn]=useState(false);
 useEffect(()=>{let active=true;loadUnifiedCatalog().then(r=>{if(active)set(r.records.filter(x=>x.source==='kibbles-ru'))}).catch(()=>{if(active)warn(true)});return()=>{active=false}},[]);
 const finds=useMemo(()=>localFinds(biome),[biome]);
 const targets=useMemo(()=>expeditionTargets(kind,biome),[kind,biome]);
 const counts=useMemo(()=>new Map(activities.map(k=>[k,targeted?expeditionTargets(k,biome).length:finds.filter(f=>f.ways.some(w=>w.kind===k)).length])),[biome,finds,targeted]);
 const rows=useMemo(()=>foragingRows(biome,kind),[kind,biome]);
 const value=Number(roll);
 const range=Number.isInteger(value)?rows.find(r=>r.from<=value&&r.to>=value):undefined;
 const desired=new Set(records.filter(r=>prefs.wishes.includes(recipeKey(r))).flatMap(r=>r.ingredients?.map(i=>i.id)??[]))
 for(const dish of kMeals)if(prefs.wishes.includes(recipeKey(kDishRecord(dish))))for(const slot of dish.parts)for(const id of slot.ids)desired.add(id);
 const material=params.get('material');
 const priority=(id:string)=>id===material?2:Number(desired.has(id));
 const shown=finds.filter(f=>(!targeted||targets.some(t=>t.id===f.id))&&f.ways.some(w=>w.kind===kind)&&(!roll||range?.find.drops.some(d=>d.id===f.id)))
   .sort((a,b)=>priority(b.id)-priority(a.id));
 const place={biome,kind,...(material?{material}:{})};
 const search={...place,mode};
 const setRoll=(value:string)=>change({...search,roll:value},{replace:true});
 const url=(extra:Record<string,string>)=>'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',mode,kind,biome,...extra});

 return <div className="page stack wild-page forest-guide">
  <header>
   <p className="eyebrow gold">Кибблз · сбор и охота</p>
   <h1 className="page-title">Что найти в этой местности?</h1>
  </header>
  {!free&&<div className="forest-filters">
   <label className="roll-field">Местность
    <select value={biome} onChange={e=>change({biome:e.target.value,kind,...(playing?{mode}:{})})}>
     {kibblesBiomes.map(b=><option key={b}>{b}</option>)}
    </select>
   </label>
   <div className="forest-kinds" role="group" aria-label="Категории находок">
    {kinds.map(k=><button className="book-switch" type="button" key={k} aria-pressed={kind===k}
      onClick={()=>change({biome,kind:k,...(playing?{mode}:{})})}>
     {categories[k]} <span>{counts.get(k)}</span>
    </button>)}
   </div>
  </div>}
  <div className="forest-actions">
   <div>{!targeted&&!free&&<><strong>к100</strong> — что нашли. </>}<strong>к20 + бонус</strong> — удалось ли собрать. Нужен итог не ниже СЛ.</div>
   <button type="button" className="quiet-button" aria-expanded={playing} aria-controls="forest-play"
     onClick={()=>change(playing?place:search)}>
    <Dices size={17} aria-hidden="true"/> Броски <ChevronDown size={15} aria-hidden="true"/>
   </button>
   {!targeted&&<Link className="text-link" state={carry} to={url(range?{roll}:{})}>{free?'Выбрать ресурс и бросить':'Провести вылазку'} →</Link>}
  </div>
  <section id="forest-play" hidden={!playing} aria-label="Броски и вылазка">
   {playing&&<>
    <div className="forest-options">
     <label className="roll-field">Как ищем?
      <select value={mode} onChange={e=>change({...place,mode:e.target.value})}>
       {Object.entries(methods).map(([v,name])=><option key={v} value={v}>{name}</option>)}
      </select>
     </label>
     {!targeted&&!free&&<>
      <label className="roll-field">к100 · если уже бросили
       <input type="number" min="1" max="100" placeholder="Все находки" value={roll} onChange={e=>setRoll(e.target.value)}/>
      </label>
      <button type="button" className="action-button" onClick={()=>setRoll(String(1+Math.floor(Math.random()*100)))}>Бросить к100</button>
      {roll&&<button type="button" className="quiet-button" onClick={()=>change(search)}>Все находки</button>}
     </>}
    </div>
    {targeted&&<p>Выберите ресурс в списке. За 8 часов при успехе вы получите одну единицу. Эссенции исключены.</p>}
    {free&&<p>Выберите распространённый ресурс. Таблица местности не нужна. СЛ 8, при успехе вы получите 1к12 единиц.</p>}
    {roll&&<strong role="status">{!range?'Введите целое число от 1 до 100':'к100 · '+roll+' → '+(range.find.issue??(shown.length?shown.map(r=>r.name).join(', '):'Ничего не найдено'))}</strong>}
    <details>
     <summary>Бонус к к20{bonus!==undefined&&' · '+(bonus>=0?'+':'')+bonus}</summary>
     {fields}
    </details>
   </>}
  </section>
  {!free&&<>
   <div className="forest-heading">
    <h2>{expeditionKinds[kind]} · {biome}</h2>
    <details>
     <summary>Условия и правила сбора</summary>
     <p>{expeditionChecks[kind]}</p>
     <p>За 8 часов поиска бросьте к100 дважды. Один результат может дать несколько находок. При медленном переходе от 8 часов по дикой местности вне поселений и сельхозугодий доступна одна попытка с помехой.</p>
     <p>К к20 прибавьте модификатор характеристики и применимый бонус мастерства. При помехе бросьте дважды и берите меньший итог. Если итог не ниже СЛ, определите количество каждой находки отдельно.</p>
     <p>Целенаправленный поиск занимает 8 часов и при успехе даёт одну единицу выбранного ресурса, кроме эссенций. Для повсеместного ресурса СЛ 8, количество 1к12. Характеристику и владение уточните у мастера.</p>
     <p>Всего в этой местности разных ресурсов — {finds.length}. Одна находка может встречаться в нескольких категориях. Выбор в справочнике ничего не добавляет в запасы.</p>
    </details>
   </div>
   {error&&<p>Не удалось загрузить связи рецептов. Таблицы сбора доступны.</p>}
   <div className="forest-list" key={biome+kind+mode}>
    {shown.map(f=>{
     const m=records.find(r=>r.section==='materials'&&r.id===f.id);
     const recipes=records.filter(r=>r.section==='recipes'&&r.ingredients?.some(i=>i.id===f.id));
     const dishes=m?kUses(m):[];
     const allWays=f.ways.filter(w=>w.kind===kind);
     const ways=allWays.filter(w=>!roll||w.from<=value&&w.to>=value);
     const odds=findOdds(allWays,bonus,travel),price=m?.facts?.find(row=>/Цена по категории|Стоимость единицы/.test(row.label))?.value??referenceMaterialPrice(f.id)??m?.marketSource?.price;
     const target=targets.find(t=>t.id===f.id);
     const direct=targeted||material===f.id;
     const findLink=target&&<Link className="text-link" state={carry} to={url({mode:'target',material:f.id})}>Искать целенаправленно · 8 ч</Link>;
     return <article key={f.id} className={material===f.id?'forest-selected':undefined}>
      <div className="forest-row">
       <h3><Link className="text-link" to={'/materials?entry='+encodeURIComponent(f.id)}>{f.name}</Link>
        {material===f.id&&<small>Выбранный ресурс</small>}
        {desired.has(f.id)&&<small className="success-text">Нужно по плану</small>}
       </h3>
       <div className="forest-yields">
        {targeted&&target?<div><strong>СЛ {target.dc}</strong> · 1 шт.{bonus!==undefined?' · шанс '+chance(target.dc,bonus)+'%':''}</div>
         :ways.map(w=><div key={w.from} className="forest-way">
          <span>к100 · {interval(w)}</span><strong>СЛ {w.dc}</strong><span>Количество <b>{w.quantity}</b></span>
         </div>)}
       </div>
       {direct&&findLink}
      </div>
      <details>
       <summary>Цена · {price??'уточните у мастера'}{!targeted&&' · Выпадение '+odds.encounter+'%'}{recipes.length>0&&' · Рецепты '+recipes.length}{dishes.length>0&&' · Блюда '+dishes.length}</summary>
       {!targeted&&odds.daily!==undefined&&<p>Шанс собрать за попытку {Number(odds.perAttempt!.toFixed(2))}%{!travel&&<> · хотя бы раз за день {Number(odds.daily.toFixed(2))}%</>}</p>}
       {!targeted&&bonus!==undefined&&ways.map(w=><p key={w.from}>к100 · {interval(w)} · проверка {chance(w.dc,bonus,travel?'disadvantage':'normal')}%</p>)}
       <div className="forest-links">
        <Link className="text-link" to={'/materials?entry='+encodeURIComponent(f.id)}>Свойства и применение</Link>
        {!direct&&findLink}
       </div>
       {biome==='Лес'&&forestFlavour[f.id]&&<details><summary>Как описать находку</summary><small>Художественный пример без новых свойств</small><p>{forestFlavour[f.id]}</p></details>}
       {!!recipes.length&&<details><summary>Рецепты · {recipes.length} · например, {recipes[0].name}</summary>
        <ul>{recipes.map(r=><li key={r.id}><Link className="text-link" to={'/recipes?entry='+encodeURIComponent(r.id)}>{r.name}</Link></li>)}</ul></details>}
       {!!dishes.length&&<details><summary>Блюда · {dishes.length}</summary>
        <ul>{dishes.map(d=><li key={d.id}><Link className="text-link" to={'/cooking?kmeal='+d.id}>{d.name}</Link></li>)}</ul></details>}
      </details>
     </article>
    })}
    {!roll&&!targeted&&rows.filter(r=>!r.find.drops.length).map(r=><p key={r.from}>к100 · {interval(r)} — {r.find.issue??'ничего не найдено'}</p>)}
   </div>
  </>}
 </div>;
}
