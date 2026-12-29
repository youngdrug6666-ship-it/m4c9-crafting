import {Practice} from './Practice';
import {mealNotes} from '../player/culinaryRecords';
import {HomeProjects} from './HomeProjects';
import {ToolUse} from './ToolUse';
import {toolGuide} from '../player/toolGuide';
import {useLocation} from 'react-router-dom';
import {Character,Knowledge,Progress,SwitchArtisan} from './Artisan';
import {useTrades,readSettings,type Settings} from '../player/artisans';
export {useTrades,readSettings,type Settings};
import {training,artisanTools,backgrounds,backgroundTools,backgroundsFor} from '../player/backgrounds';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {loadUnifiedCatalog,type PlayerRecord} from '../player/catalog';
import {type Tool,type Benefit,tools,trades,purpose,balance,adjust,missing,kibblesCheckTime,recipeTime,recipeTool,starterTool,recipeSpecialties,baseSpecialty,combinedPotionEstimate,hasPotionWork,fitsTool} from '../player/trades';
const keys=Object.keys(tools) as Tool[];

const effects={time:'Время −'+balance.time+'%',cost:'Обычные расходники −'+balance.cost+'%',life:'Срок хранения +'+balance.life+'%',advantage:'Преимущество на проверку маршрута'};
function Estimate({benefits}:{benefits:Benefit[]}){
 const [chosen,select]=useState<Benefit>(benefits[0]);
 const [base,set]=useState(''),[min,floor]=useState('');
 const result=chosen==='advantage'||chosen==='time'&&!min.trim()?undefined:adjust(Number(base),chosen,chosen==='time'?Number(min):0);
 if(chosen==='advantage')return <p>Бросьте 2к20 и возьмите больший. При помехе бросьте один к20.</p>;
 return <div className="trade-estimate">
 {benefits.length>1&&<select aria-label="Одно преимущество" value={chosen} onChange={e=>{select(e.target.value as Benefit);set('');floor('')}}>{benefits.map(b=><option key={b} value={b}>{effects[b]}</option>)}</select>}
 <label>{chosen==='cost'?'Только выделенные обычные расходники, зм':chosen==='life'?'Установленный срок хранения, дней':'Время работы, ч'}<input type="number" step="any" min="0" value={base} onChange={e=>set(e.target.value)}/></label>
 {chosen==='time'&&<label>Минимум по правилам, ч<input type="number" step="any" min="0" placeholder="0, если нет" value={min} onChange={e=>floor(e.target.value)}/></label>}
 {result!==undefined&&<strong>{base} → {result} {chosen==='cost'?'зм':chosen==='life'?'дн.':'ч'}</strong>}
 </div>
}
export function TradePicker({state}:{state:ReturnType<typeof useTrades>}){
 const {prefs,change,warning}=state;
 const [q,search]=useState('');
 const {known,enabled}=prefs;
 const normalize=(text:string)=>text.trim().toLowerCase().replaceAll('ё','е');
 const visible=keys.filter(k=>normalize(tools[k]).includes(normalize(q)));
 return <details className="trade-picker"><summary>Мои владения · {known.length||'не указаны'} {enabled?'· M4C9':''}</summary>
 <p>Владение даёт бонус мастерства к подходящей проверке. Набор, знание рецепта и сырьё нужны отдельно. Компетентность удваивает бонус только при наличии соответствующего умения.</p>
 <input type="search" aria-label="Поиск инструмента" placeholder="Поиск инструмента" value={q} onChange={e=>search(e.target.value)}/>
 <div className="picker-count"><small role="status">Найдено {visible.length} из {keys.length} · выбрано {known.length}</small>
 {q&&<button type="button" className="text-link" onClick={()=>search('')}>Очистить поиск</button>}</div>
 <div className="tool-picker" role="group" aria-label="Владение инструментами">{!visible.length&&<p>Инструмент не найден. Попробуйте часть названия.</p>}{visible.map(k=><label key={k}><input type="checkbox" checked={known.includes(k)} onChange={()=>change({...prefs,known:known.includes(k)?known.filter(t=>t!==k):[...known,k]})}/>{tools[k]}</label>)}</div>
 <button type="button" className="quiet-button" disabled={!known.length} onClick={()=>change({...prefs,known:[]})}>Сбросить владения</button>
 <label><input type="checkbox" checked={enabled} onChange={()=>change({...prefs,enabled:!enabled})}/> Домашние правила M4C9</label>
 {warning&&<small>Выбор действует до закрытия страницы. Хранилище недоступно.</small>}
 {enabled&&<><p>Выберите один бонус на операцию. Обязательные проверки сохраняются. Предпросмотр не меняет запасы.</p>
 {[0,1].map(n=>{const list=trades.filter(t=>missing(t,known).length===n);return list.length?<section key={n}><h3>{n?'Не хватает одного владения':'Доступные специализации'}</h3>
 {list.map(t=><details key={t.name}><summary>{t.name}{n?' · '+missing(t,known)[0]:''}</summary>
 <p>{t.scope} {t.transport&&known.filter(k=>k==='land'||k==='water').map(k=>tools[k]).join(', ')}</p>
 <strong>{t.benefits.map(b=>effects[b]).join(' или ')}</strong>
 {!n&&<Estimate benefits={t.benefits}/>}</details>)}</section>:null})}</>}
 <Link className="text-link" to="/trades">Специализации и полевые проекты</Link>
 </details>
}
function OperationBenefit({label,hours,canDiscount}:{label:string;hours?:ReturnType<typeof recipeTime>;canDiscount:boolean}){
 const [cost,chooseCost]=useState(false);
 const discount=canDiscount&&cost;
 return <div><strong>Домашние правила M4C9 · {label}</strong>
 {canDiscount&&<label className="roll-field">Одно преимущество
 <select value={discount?'cost':'time'} onChange={e=>chooseCost(e.target.value==='cost')}>
 <option value="time">{hours?.checks?'Время по книге':effects.time}</option><option value="cost">{effects.cost}</option></select></label>}
 {discount?<><p>Время по книге. Укажите только известную стоимость обычных расходников, без основы, органов и магических компонентов.</p><Estimate benefits={['cost']}/></>:
 hours?.checks?<p>По книге {hours.original} ч. Минимум без провалов · {hours.checks} × 2 ч = <strong>{hours.total} ч</strong>. Сокращение на {balance.time}% не применяется. Каждая неудачная проверка тоже занимает 2 ч.</p>:
 hours?<p>По книге {hours.original} {hours.unit} → {effects.time} → <strong>{hours.total.toLocaleString('ru-RU')} {hours.unit}</strong>. Проверки и стоимость по книге.</p>:
 <p>Сокращение не рассчитано. Сохраните книжный минимум и все проверки.</p>}
 </div>
}
export function TradeNote({recipe,prefs}:{recipe:PlayerRecord;prefs:Settings}){
 const k=recipeTool(recipe),time=recipeTime(recipe);
 if(!k)return null;
 const matches=recipe.baseFormulas?[]:recipeSpecialties(recipe).filter(t=>!missing(t,prefs.known).length);
 return <div className="trade-note">{tools[k]} · {prefs.known.length?prefs.known.includes(k)?'владение отмечено':'владение не отмечено':'проверьте владение'}
 {prefs.enabled&&starterTool(recipe)===k&&prefs.known.includes(k)&&prefs.starters?.includes(recipe.id)&&<p>Стартовое знание · домашние правила M4C9</p>}
 {prefs.enabled&&matches.length>0&&<OperationBenefit key={recipe.id} hours={time} label={matches.map(t=>t.name).join(' или ')} canDiscount={matches.some(t=>t.benefits.includes('cost'))}/>}</div>
}
export function BaseBenefit({name,checks}:{name:string;checks:number}){
 const {prefs}=useTrades(),t=baseSpecialty(name);
 if(!prefs.enabled||!t||missing(t,prefs.known).length)return null;
 return <div className="trade-note"><OperationBenefit label={t.name} hours={kibblesCheckTime(checks)} canDiscount={t.benefits.includes('cost')}/></div>
}
export function MealBenefit({minutes}:{minutes?:number}){
 const {prefs}=useTrades();
 if(!prefs.enabled)return null;
 const eligible=(name:string)=>trades.some(t=>t.name===name&&!missing(t,prefs.known).length);
 const cook=eligible('Полевой повар'),trophy=eligible('Мастер трофеев'),brewer=eligible('Мастер настоек');
 if(!cook&&!trophy&&!brewer)return null;
 return <div className="trade-note">Домашние правила M4C9. {cook&&<>{minutes?'Полевой повар · обязательные проверки Кибблза и время по таблице сохраняются.':<>Полевой повар · без помощника 60 мин → {adjust(60,'time')} мин. Для помощи в течение полного часа оставьте 60 мин.</>} </>}
 {trophy&&'Мастер трофеев применяется к консервации сырого трофея с известным сроком хранения. '}
 {brewer&&'Мастер настоек применяется к консервации составов, бонус к блюду не даёт. '}
 Порции, срок употребления и эффекты блюда не меняются.</div>;
}
function route(r:PlayerRecord){if(r.kind==='Блюдо'&&r.referenceUrl)return r.referenceUrl;return '/'+r.section+'?entry='+encodeURIComponent(r.id)+(hasPotionWork(r)||r.baseFormulas?.length?'&method=manufacture':'')}
function BackgroundGuide({state,starters}:{state:ReturnType<typeof useTrades>;starters:PlayerRecord[]}){
 const name=state.prefs.background,setName=(background:string)=>state.patch({background});
 const [choice,choose]=useState<Tool>();
 const bg=backgrounds.find(b=>b.name===name);
 const chosen=bg?backgroundTools(bg,choice):[];
 const defaults=bg?training[bg.name]:undefined;
 const skills=defaults?.slice(0,2)??[];
 const addSkills=skills.filter(k=>!state.prefs.skills.includes(k));
 const available=starters.filter(r=>chosen.some(k=>starterTool(r)===k));
 const add=chosen.filter(k=>!state.prefs.known.includes(k));
 return <details className="trade-picker background-guide"><summary>Что даёт предыстория? · Книга игрока 2014</summary>
 <p>Выберите стандартную предысторию для справки. Для изменённой предыстории отметьте владения вручную.</p>
 <label>Предыстория <select value={name} onChange={e=>{setName(e.target.value);choose(undefined)}}>
 <option value="">Выберите предысторию</option><option>Своя предыстория</option>{backgrounds.map(b=><option key={b.name}>{b.name}</option>)}</select></label>
 {name==='Своя предыстория'&&<p>В разделе навыков выберите два. Для владений и языков всего два выбора из примеров предысторий. Языки отмечайте на листе персонажа.</p>}
 {defaults&&<><p>Навыки · {skills.join(' и ')} · <a className="text-link" href={'https://5e14.dnd.su/backgrounds/'+defaults[2]+'/'} target="_blank" rel="noreferrer">Книга игрока 2014</a></p>
 {!!addSkills.length&&<button type="button" className="quiet-button" onClick={()=>state.patch({skills:[...state.prefs.skills,...addSkills]})}>Добавить навыки · {addSkills.length}</button>}<small>При повторном владении выберите другое того же вида вручную.</small></>}
 {bg?.artisan&&<label>Одно ремесло <select value={choice??''} onChange={e=>choose(artisanTools.find(k=>k===e.target.value))}>
 <option value="">Выберите ремесло</option>{artisanTools.map(k=><option key={k} value={k}>{tools[k]}</option>)}</select></label>}
 {bg&&<>{chosen.length>0?<p>Владения · {chosen.map(k=>tools[k]+(k==='music'||k==='game'?' (один вид)':'')).join(' и ')}</p>:
 !bg.artisan&&<p>Эта предыстория не даёт владения инструментами.</p>}
 {(!bg.artisan||choice)&&chosen.length>0&&<>
 {add.length?<button className="quiet-button" onClick={()=>state.change({...state.prefs,known:[...state.prefs.known,...add]})}>Добавить к моим владениям</button>:<p>Владения уже отмечены.</p>}
 <small>При смене предыстории прежние отметки остаются. Убрать их можно в разделе «Мои владения».</small>
 {available.length?<><p>Возможные стартовые знания M4C9 по решению мастера · {available.length}</p>
 {available.map(r=><Link className="ref-link" key={r.id} to={route(r)}>{r.name}</Link>)}
 <p>Чтобы отметить знания, добавьте владения, включите домашние правила в разделе «Мои владения» и откройте «Стартовые знания». Набор и сырьё нужны отдельно.</p></>:<p>Для этих владений в стартовом списке M4C9 пока нет рецептов.</p>}</>}</>}
 {state.warning&&<small>Выбор действует до закрытия страницы. Хранилище недоступно.</small>}
 </details>
}
export default function Trades(){
 const state=useTrades();
 const {pathname}=useLocation();
 const [rows,set]=useState<PlayerRecord[]>([]);
 const [q,filter]=useState('');
 useEffect(()=>{loadUnifiedCatalog().then(c=>set([...c.records.filter(r=>r.section==='recipes'||!!r.baseFormulas?.length),...mealNotes(c.records)]))},[]);
 const starters=rows.filter(r=>!!starterTool(r));
 const eligible=starters.filter(r=>state.prefs.known.includes(starterTool(r)!));
 const selected=(state.prefs.starters??[]).filter(id=>eligible.some(r=>r.id===id));
 const home=pathname==='/profile',library=pathname==='/knowledge',directory=pathname==='/tools';
 return <div className="page stack artisan"><p className="eyebrow gold">Мастера ремёсел · 3.2</p><h1>{home?'Мои владения':library?'Известные рецепты':directory?'Инструменты':'Ремёсла и специализации'}</h1>
 {home&&<><p>Для быстрого старта отметьте владения. Профиль не требует кампании.</p><TradePicker state={state}/><Character/><BackgroundGuide key={state.prefs.id} state={state} starters={starters}/><Progress rows={rows}/></>}
 {library&&<Knowledge rows={rows}/>}
 {!home&&!directory&&!library&&<><p>Откройте «Мои владения» и отметьте инструменты. Вы увидите, какие сочетания уже доступны и чего не хватает для следующего.</p><SwitchArtisan/><TradePicker state={state}/><Practice/><HomeProjects/>
 <details><summary>14 специализаций · домашние правила M4C9</summary>
 <p>Один бонус за работу с разрешения мастера. Нельзя менять магические компоненты, требования к проверкам и минимальное время. При выключенных правилах действуют книжные значения.</p>
 {trades.map(t=><details className="trade-note" key={t.name}><summary>{t.name}</summary><p>{[...t.needs.map(k=>tools[k]),...(t.transport?['Нужный вид транспорта']:[])].join(' + ')}</p>{t.scope} · {t.benefits.map(b=>effects[b]).join(' или ')}<div>{rows.filter(r=>recipeSpecialties(r).includes(t)||(t===trades[1]&&hasPotionWork(r))).map(r=><Link className="ref-link" key={r.id} to={route(r)}>{r.name}{hasPotionWork(r)?' · изготовление основы':''}</Link>)}</div></details>)}</details>
 </>}
 {!directory&&state.prefs.enabled&&<details><summary>Стартовые знания · домашние правила M4C9</summary>
 <p>До {balance.starters} базовых немагических рецептов по решению мастера. Для народного героя и гильдейского ремесленника подтвердите выбранное ремесло. Знание не выдаёт набор и материалы, не отменяет книжные требования.</p>
 <strong>Одобрено {selected.length} из {balance.starters}</strong>
 {eligible.length?eligible.map(r=><div key={r.id} className="starter-row">
 <label><input type="checkbox" checked={selected.includes(r.id)} disabled={selected.length>=balance.starters&&!selected.includes(r.id)} onChange={()=>state.change({...state.prefs,starters:selected.includes(r.id)?selected.filter(id=>id!==r.id):[...selected,r.id]})}/> {r.name} · {tools[starterTool(r)!]}</label>
 <Link className="ref-link" to={route(r)}>Состав и условия</Link></div>):<p>Сначала отметьте владение. Есть варианты для следующих инструментов · {[...new Set(starters.map(r=>tools[starterTool(r)!]))].join(', ')}.</p>}
 <small>Галочка означает, что мастер подтвердил соответствие предыстории и разрешил этот рецепт.</small></details>}
 {directory&&<><SwitchArtisan/>
 <input type="search" aria-label="Поиск по инструментам и предысториям" placeholder="Инструмент или навык" value={q} onChange={e=>filter(e.target.value)}/>
 <div className="tool-directory">{keys.filter(k=>(tools[k]+' '+purpose[k]+' '+backgroundsFor(k)+' '+toolGuide[k].join(' ').replaceAll('_',' ')).toLowerCase().includes(q.toLowerCase())).map(k=>{
 const recipes=rows.filter(r=>fitsTool(r,k));
 const related=trades.filter(t=>t.needs.includes(k)||t.transport&&(k==='land'||k==='water'));
 const background=backgroundsFor(k);
 return <details key={k}><summary>{tools[k]}<small>{purpose[k]}</small></summary>
 <ToolUse k={k} key={state.prefs.id}/>
 {background&&<p>Предыстория · {background}</p>}
 <p>При разделке применяйте только по условию конкретной таблицы. Владение не заменяет требуемый навык.</p>
 {related.length>0&&<p>{related.map(t=>t.name).join(' · ')}</p>}
 {recipes.length>0&&<details><summary>Материалы по рецептам</summary><p>{[...new Set(recipes.flatMap(r=>r.ingredients?.map(i=>i.name)??[]))].join(' · ')||'См. варианты изготовления'}</p></details>}
 {recipes.length>0&&<details><summary>Рецепты по ремеслу · {recipes.length}</summary>{recipes.map(r=><Link className="ref-link" key={r.id} to={route(r)}>{r.name}{hasPotionWork(r)?' · изготовление основы':''}</Link>)}</details>}
 </details>})}</div>
 <small>Книга игрока 2014 · Занатар, глава 2 · <a href="https://www.5e14.dnd.su/articles/inventory/100-tools/">Описание наборов</a> · <a href="https://www.dndbeyond.com/sources/dnd/basic-rules-2014/equipment#Tools">Инструменты</a> · <a href="https://www.dndbeyond.com/sources/dnd/basic-rules-2014/personality-and-background">Предыстории</a>. Для игры и музыки владение относится к конкретному набору или инструменту.</small></>}
 </div>
}

export function PotionWorkNote({recipe,variant,prefs}:{recipe:PlayerRecord;variant:NonNullable<PlayerRecord['referenceVariants']>[number];prefs:Settings}){
 const [benefit,select]=useState('book');
 const estimate=combinedPotionEstimate(recipe,variant,prefs.known,prefs.enabled);
 if(!estimate)return null;
 const {materialsGp,ordinaryCost,hours,manufactureHours,enchantHours}=estimate;
 return <div className="trade-note">
 <strong>M4C9 · Мастер зельеварения</strong>
 <label className="roll-field">При изготовлении основы
  <select value={benefit} onChange={e=>select(e.target.value)}>
   <option value="book">По книге</option>
   <option value="cost">{effects.cost}</option>
  </select>
 </label>
 <p>Обычное сырьё · {materialsGp} зм{benefit==='cost'&&<> → <strong>{ordinaryCost.toLocaleString('ru-RU')} зм</strong></>}. Вся работа · {hours.toLocaleString('ru-RU')} ч.</p>
 <small>Основа и зачарование идут параллельно ({manufactureHours.toLocaleString('ru-RU')} и {enchantHours.toLocaleString('ru-RU')} ч). Минимум не сокращается. Скидка касается только обычного сырья с согласия мастера. В мастерской подтвердите применение скидки отдельно.</small>
 </div>;
}
