import KitchenCommit from './KitchenCommit';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {grades,kMeals,kOutcome,kPlan,kUses,type KMeal} from '../player/kibblesMeals';
import {loadUnifiedCatalog,type PlayerRecord} from '../player/catalog';
import type {InventoryLine} from '../types/catalog';
import {searchTextMatches} from '../encyclopedia/search';
import {MealBenefit} from './Trades';

export function KMealLinks({entry}:{entry:PlayerRecord}){
 const dishes=kUses(entry);
 return dishes.length?<details className="panel"><summary>Кулинария · Кибблз · {dishes.length}</summary>
 <ul>{dishes.map(d=><li key={d.id}><Link className="text-link" to={'/cooking?kmeal='+d.id}>{d.name}</Link>{d.parts.find(p=>p.ids.includes(entry.id))?.condition&&' · проверить донора'}</li>)}</ul></details>:null;
}
function Rolls({d,dc,names,sweet}:{d:KMeal;dc:number;names:Names;sweet:boolean}){
 const {selected}=useWorkspace();
 const [mode,set]=useState(''),[input,write]=useState('');
 const vals=input.trim()?input.trim().split(/[,;\s]+/).map(x=>/^-?\d+$/.test(x)?Number(x):NaN):[];
 return <details><summary>Проверки и приготовление</summary>
 <p>Два описания исхода различаются. Мастер выбирает правило до бросков. Пробный расчёт не меняет запасы. Списание только после подтверждения.</p>
 <label className="roll-field">Правило<select value={mode} onChange={e=>{set(e.target.value);write('')}}>
 <option value="">Выберите правило</option><option value="majority">Кулинария · большинство успехов</option><option disabled={d.hours!==d.checks*2} value="progress">Краткое руководство · накопление успехов</option></select></label>
 {d.hours!==d.checks*2&&<small>Для этого блюда время в таблице не совпадает с двухчасовыми проверками. Накопление прогресса требует решения мастера.</small>}
 {mode&&<><p>{mode==='majority'?'Все проверки подряд. Успехов должно быть больше, чем провалов. При равенстве блюдо несъедобно, ингредиенты теряются.':'Успех даёт 2 часа прогресса. Провал не даёт прогресса. Три провала подряд или прерывание после неудачи — потеря ингредиентов.'}</p>
 <label className="roll-field">Итоги с модификаторами через пробел<input value={input} onChange={e=>write(e.target.value)} placeholder="14 18 12"/></label>
 <p aria-live="polite">{mode==='majority'&&vals.length>d.checks?'Лишние результаты':kOutcome(vals,dc,d.checks,mode==='majority'?'majority':'progress')}</p><KitchenCommit reset={()=>write('')} key={selected?.id} dish={d} sweet={sweet} mode={mode} values={vals} names={names}/></>}
 </details>;
}
type Names=Map<string,PlayerRecord>;
function Card({d,lines,names,focus}:{d:KMeal;lines?:InventoryLine[];names:Names;focus:boolean}){
 const {selected:campaign}=useWorkspace();
 const [sweet,toggle]=useState(false),[confirmed,confirm]=useState(false),[heat,fire]=useState(false);
 const {slots,dc,missing}=kPlan(d,lines??[],sweet);

 const fresh=d.parts.some(p=>p.ids.some(id=>/meat|fresh-ingredients/.test(id)));
 const status=missing?'Не хватает: '+missing:(fresh&&!confirmed)?'Проверить сырьё':!heat?'Нужен источник тепла':'Можно приготовить';
 return <details className="panel" open={focus||undefined}>
 <summary>{d.name} · СЛ {dc}{lines&&' · '+status}</summary>
 <p>{grades[d.grade]} · {d.output===5?'перекус × 5 · хранение 1 день':d.output===10?'рацион × 10 · хранение 1 месяц':'пиршество · съесть в течение часа'} · цена партии {d.price} зм</p>
 {d.id==='sticks'&&<label className="checkbox-label"><input type="checkbox" checked={sweet} onChange={e=>toggle(e.target.checked)}/>Подсластить · припасы × 1, СЛ +1</label>}
 <ul>{slots.map(p=>{
 const links=p.ids.map(id=><Link key={id} className="text-link" to={'/materials?entry='+encodeURIComponent(id)}>{names.get(id)?.name??'Открыть материал'}</Link>);
 return <li key={p.ids[0]}>{p.label??links[0]} × {p.qty}{lines&&' · есть '+p.held+(p.missing?' · нужно ещё '+p.missing:'')}
 {p.condition&&<p>{p.condition}</p>}{p.label&&<details><summary>Подходящие материалы</summary><div className="action-row">{links}</div></details>}</li>
 })}</ul>
 {fresh&&<p>Проверьте свежесть и происхождение. Обычный ингредиент годен 24 ч после добычи. Для магических эффектов подходят чудовища, драконы, звери и растения. Другие типы допускает мастер.</p>}
 {lines&&fresh&&<label className="checkbox-label"><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)}/>Свежесть и требования к донору проверены</label>}
 {lines&&<label className="checkbox-label"><input type="checkbox" checked={heat} onChange={e=>fire(e.target.checked)}/>Есть источник тепла</label>}
 <p><strong>{d.hours} ч · {d.checks} × СЛ {dc}</strong> · за один подход с нагревом. {d.hours<=2&&'Можно приготовить лагерным действием во время продолжительного отдыха.'}</p>
 <p>к20 + модификатор Мудрости. При владении инструментами повара добавьте бонус мастерства. Без инструментов почти всегда помеха. Итог не ниже СЛ — успех.</p>
 <Rolls sweet={sweet} names={names} key={dc+':'+campaign?.id} d={d} dc={dc}/><MealBenefit minutes={d.hours*60}/>
 <p><strong>Эффект.</strong> {d.effect}</p>
 <small>Кибблз · Кулинария. Повторный магический эффект от редкой или магической еды — через 24 часа после последнего эффекта.</small>
 </details>;
}
export function KMealList({records,lines,text,focus,all=false}:{records:PlayerRecord[];lines?:InventoryLine[];text:string;focus?:string;all?:boolean}){
 const names=useMemo(()=>new Map(records.filter(m=>m.source==='kibbles-ru'&&m.section==='materials').map(m=>[m.id,m])),[records]);
 const [more,expand]=useState(false);
 const [group,filter]=useState('');
 const showFilter=lines&&all;
 const [kind,choose]=useState('');
 const visible=kMeals.map(d=>({d,...kPlan(d,lines??[])})).filter(({d,matched,missing})=>
 (!showFilter||((!group||(group==='stock'?missing===0:missing>0))&&(!kind||d.output===Number(kind))))&&
 (!lines||all||matched)&&searchTextMatches([d.name,d.en,d.effect,...d.parts.flatMap(p=>[p.label,p.condition,...p.ids.flatMap(id=>[names.get(id)?.name,names.get(id)?.aliases])]),...(d.id==='sticks'?['Припасы']:[])].join(' '),text)
 ).sort((a,b)=>Number(b.d.id===focus)-Number(a.d.id===focus)||(lines?a.missing-b.missing:0));
 if(!visible.length&&!showFilter&&!all)return null;
 return <section className="stack"><h3>Блюда Кибблза · {visible.length}</h3>
 {showFilter&&<div className="action-row">
 <label className="roll-field">Состав<select value={group} onChange={e=>filter(e.target.value)}><option value="">Все блюда</option><option value="stock">Есть все материалы</option><option value="missing">Не хватает ингредиентов</option></select></label>
 <label className="roll-field">Вид<select value={kind} onChange={e=>choose(e.target.value)}><option value="">Все виды</option><option value="0">Пиршества</option><option value="5">Перекусы</option><option value="10">Рационы</option></select></label></div>}
 {!visible.length&&<p>Нет подходящих блюд Кибблза.</p>}
 {visible.slice(0,(!lines&&all)||more?undefined:3).map(({d})=><Card key={d.id+JSON.stringify(lines?.map(l=>[l.materialId,l.quantity]))} d={d} focus={focus===d.id} names={names} lines={lines}/>)}
 {(lines||!all)&&visible.length>3&&<button className="text-link" onClick={()=>expand(!more)}>{more?'Свернуть':'Показать остальные блюда Кибблза'}</button>}</section>;
}
export function KKitchen({focus,catalog,query}:{focus?:string;catalog?:PlayerRecord[];query?:string}){
 const [records,load]=useState<PlayerRecord[]>([]),[text,search]=useState('');
 useEffect(()=>{if(catalog)return;let live=true;loadUnifiedCatalog().then(x=>{if(live)load(x.records)}).catch(()=>{if(live)load([])});return()=>{live=false}},[!!catalog]);
 return <details className="panel" open={!!focus||!!query}><summary>Кулинария · Кибблз · {kMeals.length} блюд</summary>
 <details><summary>Лагерная еда, добыча и экзотические добавки</summary>
 <p>На пятерых — свежий ингредиент любого типа и одни обычные припасы. Альтернатива — обычные припасы на каждого. Для лагерного действия берите продукты, приобретённые за последнюю неделю, учитывая срок годности. Владение не обязательно. {kMeals[0].effect}</p>
 <p>ПО ¼–4: обычные продукты, 5–8: необычные, 9–12: редкие, 13–16: очень редкие, 16–20: легендарные. Для ПО 16 таблица допускает два прочтения. Категорию выбирает мастер. Консервы годятся для базовой еды, но не дают магического эффекта.</p>
 <p>Полностью экзотическое блюдо готовится час без рецепта. Сложите СЛ добавок и сделайте по проверке на каждую. Эффекты сочетаются. При добавлении к стандартному блюду прибавьте его СЛ.</p></details>
 {query===undefined&&<label className="roll-field">Поиск блюд Кибблза<input type="search" value={text} onChange={e=>search(e.target.value)}/></label>}
 <KMealList records={catalog??records} text={query??text} focus={focus} all/></details>;
}
