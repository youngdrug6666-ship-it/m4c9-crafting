import {kDishRecord} from '../player/culinaryRecords';
import {RecipeMark} from './Artisan';
import {useTrades,checkBonus} from '../player/artisans';
import KitchenCommit from './KitchenCommit';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {grades,kMeals,kOutcome,kPlan,kUses,type KMeal} from '../player/kibblesMeals';
import {kMealSummary} from '../player/mealSummaries';
import {isSystemEnabled} from '../features/gameSystems';
import {loadUnifiedCatalogForView as loadUnifiedCatalog,type PlayerRecord} from '../player/referenceCatalog';
import type {InventoryLine} from '../types/catalog';
import {ranked} from '../encyclopedia/search';
import {MealBenefit} from './Trades';

export function KMealLinks({entry}:{entry:PlayerRecord}){
 const dishes=kUses(entry);
 return dishes.length?<details className="panel"><summary>Кулинария · Кибблз · {dishes.length}</summary>
 <ul>{dishes.map(d=><li key={d.id}><Link className="text-link" to={'/cooking?kmeal='+d.id}>{d.name}</Link>{d.parts.find(p=>p.ids.includes(entry.id))?.condition&&' · проверить донора'}</li>)}</ul></details>:null;
}
function Rolls({d,dc,names,sweet}:{d:KMeal;dc:number;names:Names;sweet:boolean}){
 const {selected}=useWorkspace();
 const [mode,set]=useState(''),[input,write]=useState('');
 const {prefs:p}=useTrades();
 const bonus=checkBonus(p,'Мудрость',undefined,'cook').bonus;
 const vals=input.trim()?input.trim().split(/[,;\s]+/).map(x=>/^-?\d+$/.test(x)?Number(x):NaN):[];
 if(!isSystemEnabled(selected,'kibbles'))return <Link className="text-link" to="/systems">Включить Кибблза для готовки в кампании</Link>;
 return <details><summary>Проверки и приготовление</summary>
 <p>За один подход с нагревом. {d.hours<=2&&'Можно приготовить лагерным действием во время продолжительного отдыха.'}</p>
 <p><strong>к20 + модификатор Мудрости.</strong> При владении инструментами повара добавьте бонус мастерства. Без инструментов почти всегда помеха. Итог не ниже СЛ — успех.</p>
 <p>{p.name} · {p.held.includes('cook')?'утварь при себе':'проверьте утварь и помеху'}{bonus!==undefined&&p.held.includes('cook')?' · 1к20 '+(bonus>=0?'+':'')+bonus:''}</p>
 <p>Два описания исхода различаются. Мастер выбирает правило до бросков. Пробный расчёт не меняет запасы. Списание только после подтверждения.</p>
 <label className="roll-field">Правило<select value={mode} onChange={e=>{set(e.target.value);write('')}}>
 <option value="">Выберите правило</option><option value="majority">Большинство успехов</option><option disabled={d.hours!==d.checks*2} value="progress">Накопление успехов</option></select></label>
 {d.hours!==d.checks*2&&<small>Для этого блюда время в таблице не совпадает с двухчасовыми проверками. Накопление прогресса требует решения мастера.</small>}
 {mode&&<><p><strong>{mode==='majority'?'Кулинария':'Краткое руководство'}</strong></p><p>{mode==='majority'?'Все проверки подряд. Успехов должно быть больше, чем провалов. При равенстве блюдо несъедобно, ингредиенты теряются.':'Успех даёт 2 часа прогресса. Провал не даёт прогресса. Три провала подряд или прерывание после неудачи — потеря ингредиентов.'}</p>
 <label className="roll-field">Итоги с модификаторами через пробел<input value={input} onChange={e=>write(e.target.value)} placeholder="14 18 12"/></label>
 <p aria-live="polite">{mode==='majority'&&vals.length>d.checks?'Лишние результаты':kOutcome(vals,dc,d.checks,mode==='majority'?'majority':'progress')}</p><KitchenCommit reset={()=>write('')} key={selected?.id} dish={d} sweet={sweet} mode={mode} values={vals} names={names}/></>}
 </details>;
}
type Names=Map<string,PlayerRecord>;
function Card({d,lines,names,focus,standalone=false}:{standalone?:boolean;d:KMeal;lines?:InventoryLine[];names:Names;focus:boolean}){
 const {prefs}=useTrades();
 const {selected:campaign}=useWorkspace();
 const [sweet,toggle]=useState(false),[confirmed,confirm]=useState(false),[heat,fire]=useState(false);
 const {slots,dc,missing}=kPlan(d,lines??[],sweet);

 const fresh=d.parts.some(p=>p.ids.some(id=>/meat|fresh-ingredients/.test(id)));
 const status=missing?'Не хватает: '+missing:(fresh&&!confirmed)?'Проверить сырьё':!heat?'Нужен источник тепла':'Можно приготовить';
 const body=<div className="dish-body">
 <div className="dish-facts"><strong>{d.hours} ч</strong><strong>{d.checks} × СЛ {dc}</strong><strong>{d.price} зм за партию</strong></div>
 <p className="dish-effect"><strong>Эффект блюда</strong> {d.effect}</p>
 <p>{grades[d.grade]} · {d.output===5?'перекус × 5 · хранение 1 день':d.output===10?'рацион × 10 · хранение 1 месяц':'пиршество · съесть в течение часа'}</p>
 <RecipeMark r={kDishRecord(d)}/>
 {d.id==='sticks'&&<label className="checkbox-label"><input type="checkbox" checked={sweet} onChange={e=>toggle(e.target.checked)}/>Подсластить · припасы × 1, СЛ +1</label>}
 <h4>Ингредиенты</h4><ul>{slots.map(p=>{
 const links=p.ids.map(id=><Link key={id} className="text-link" to={'/materials?entry='+encodeURIComponent(id)}>{names.get(id)?.name??'Открыть материал'}</Link>);
 return <li key={p.ids[0]}>{p.label??links[0]} × {p.qty}{lines&&' · есть '+p.held+(p.missing?' · нужно ещё '+p.missing:'')}
 {p.condition&&<p>{p.condition}</p>}{p.label&&<details><summary>Подходящие материалы</summary><div className="action-row">{links}</div></details>}</li>
 })}</ul>
 {fresh&&<details><summary>Свежесть и происхождение</summary><p>Обычный ингредиент годен 24 ч после добычи. Для магических эффектов подходят чудовища, драконы, звери и растения. Другие типы допускает мастер.</p></details>}
 {lines&&fresh&&<label className="checkbox-label"><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)}/>Свежесть и требования к донору проверены</label>}
 {lines&&<label className="checkbox-label"><input type="checkbox" checked={heat} onChange={e=>fire(e.target.checked)}/>Есть источник тепла</label>}
 <Rolls sweet={sweet} names={names} key={JSON.stringify([dc,campaign?.id,prefs.id,prefs.enabled,prefs.known,prefs.held,prefs.level,prefs.pb,prefs.mods,prefs.expert])} d={d} dc={dc}/><MealBenefit minutes={d.hours*60} output={d.output}/>
 {standalone&&isSystemEnabled(campaign,'kibbles')&&<Link className="text-link" to={'/kitchen?kmeal='+d.id}>Открыть в кухне →</Link>}
 <small>Повторный магический эффект от редкой или магической еды — через 24 часа после последнего эффекта.</small></div>;
 if(standalone)return <article className="panel dish-detail"><h1 className="page-title">{d.name}</h1>{body}</article>;
 return <details className="panel dish-detail" open={focus||undefined}>
 <summary>{d.name} · СЛ {dc}{lines&&' · '+status}</summary>{body}</details>;
}
type ListView={short:boolean;toggle:()=>void};
export function KMealList({records,lines,text,focus,all=false,guide=false,list}:{list?:ListView;guide?:boolean;records:PlayerRecord[];lines?:InventoryLine[];text:string;focus?:string;all?:boolean}){
 const names=useMemo(()=>new Map(records.filter(m=>m.source==='kibbles-ru'&&m.section==='materials').map(m=>[m.id,m])),[records]);
 const [more,expand]=useState(false);
 const {prefs}=useTrades();
 const [duration,time]=useState(''),[owned,limit]=useState(false),[safe,verify]=useState(false);
 const [group,filter]=useState('');
 const showFilter=lines&&all;
 const [kind,choose]=useState('');
 const visible=ranked(kMeals.map(d=>({d,...kPlan(d,lines??[])})).filter(({d,matched,missing,slots})=>
 (!showFilter||(!owned||prefs.known.includes('cook'))&&(!duration||d.hours<=+duration))&&
 (!showFilter||((!group||(group==='stock'?missing===0:group==='one'?slots.filter(s=>s.missing).length===1:group==='ready'?missing===0&&safe:missing>0))&&(!kind||d.output===Number(kind))))&&
 (!lines||all||matched)
 ).sort((a,b)=>lines?a.missing-b.missing:0),text,({d})=>[d.name,d.en,[kMealSummary(d),d.effect,...d.parts.flatMap(p=>[p.label,p.condition,...p.ids.flatMap(id=>[names.get(id)?.name,names.get(id)?.aliases])]),...(d.id==='sticks'?['Припасы']:[])].join(' ')]).sort((a,b)=>Number(b.d.id===focus)-Number(a.d.id===focus));
 if(!visible.length&&!showFilter&&!all)return null;
 if(guide&&focus&&visible[0]?.d.id===focus)return <Card d={visible[0].d} focus standalone names={names}/>;
 if(guide)return <section className="k-menu">
 <h2>Кибблз · {visible.length}</h2>
 {!visible.length&&<p>Нет подходящих блюд Кибблза.</p>}
 <div className="dish-grid">{visible.filter(({d})=>d.id!==focus).slice(0,list?.short?6:undefined).map(({d,slots,dc})=><Link key={d.id} to={'/cooking?kmeal='+d.id} state={{fromKitchenList:true}}>
 <strong>{d.name}</strong><span className="meal-summary">{kMealSummary(d)}</span>
 <span>{slots.map(p=>(p.label??names.get(p.ids[0])?.name??'Ингредиент')+' × '+p.qty).join(' · ')}</span>
 <small>СЛ {dc} · {d.hours} ч · {d.price} зм</small></Link>)}</div>{list&&visible.length>6&&<button type="button" className="quiet-button" aria-expanded={!list.short} onClick={list.toggle}>{list.short?'Все блюда Кибблза · '+visible.length:'Свернуть список Кибблза'}</button>}</section>;
 return <section className="stack"><h3>Блюда Кибблза · {visible.length}</h3>
 {showFilter&&<div className="action-row">
 <label className="roll-field">Состав<select value={group} onChange={e=>filter(e.target.value)}><option value="">Все блюда</option><option value="stock">Есть все материалы</option><option value="ready">Можно приготовить сейчас</option><option value="one">Не хватает одного ингредиента</option><option value="missing">Не хватает ингредиентов</option></select></label>
 <label className="roll-field">Вид<select value={kind} onChange={e=>choose(e.target.value)}><option value="">Все виды</option><option value="0">Пиршества</option><option value="5">Перекусы</option><option value="10">Рационы</option></select></label>
 <label className="roll-field">Максимум часов<input min="1" type="number" value={duration} onChange={e=>time(e.target.value)}/></label>
 <label className="checkbox-label"><input type="checkbox" checked={owned} onChange={()=>limit(!owned)}/>По владению повара</label>
 <label className="checkbox-label"><input type="checkbox" checked={safe} onChange={()=>verify(!safe)}/>Есть нагрев, проверены свежесть и доноры для выбранных блюд</label></div>}
 {!visible.length&&<p>Нет подходящих блюд Кибблза.</p>}
 {visible.slice(0,(!lines&&all)||more?undefined:3).map(({d})=><Card key={d.id+JSON.stringify(lines?.map(l=>[l.materialId,l.quantity]))} d={d} focus={focus===d.id} names={names} lines={lines}/>)}
 {(lines||!all)&&visible.length>3&&<button className="text-link" onClick={()=>expand(!more)}>{more?'Свернуть':'Показать остальные блюда Кибблза'}</button>}</section>;
}
export function KKitchen({focus,catalog,query,list,expanded=false}:{list?:ListView;focus?:string;catalog?:PlayerRecord[];query?:string;expanded?:boolean}){
 const [records,load]=useState<PlayerRecord[]>([]),[text,search]=useState('');
 useEffect(()=>{if(catalog)return;let live=true;loadUnifiedCatalog().then(x=>{if(live)load(x.records)}).catch(()=>{if(live)load([])});return()=>{live=false}},[!!catalog]);
 const menu=<KMealList list={list} records={catalog??records} text={query??text} focus={focus} all guide={query!==undefined}/>;
 const rules=
 <details className="meal-rules"><summary>Лагерная еда и особые ингредиенты</summary>
 <p>На пятерых — свежий ингредиент любого типа и одни обычные припасы. Альтернатива — обычные припасы на каждого. Для лагерного действия берите продукты, приобретённые за последнюю неделю, учитывая срок годности. Владение не обязательно. {kMeals[0].effect}</p>
 <p>ПО ¼–4: обычные продукты, 5–8: необычные, 9–12: редкие, 13–16: очень редкие, 16–20: легендарные. Для ПО 16 таблица допускает два прочтения. Категорию выбирает мастер. Консервы годятся для базовой еды, но не дают магического эффекта.</p>
 <p>Полностью экзотическое блюдо готовится час без рецепта. Сложите СЛ добавок и сделайте по проверке на каждую. Эффекты сочетаются. При добавлении к стандартному блюду прибавьте его СЛ.</p></details>;
 if(query!==undefined)return <section className="k-reference">{menu}{rules}</section>;
 return <details className="panel" open={!!focus||expanded}><summary>Кулинария · Кибблз · {kMeals.length} блюд</summary>
 <label className="roll-field">Поиск блюд Кибблза<input type="search" value={text} onChange={e=>search(e.target.value)}/></label>
 {rules}{menu}</details>;
}
