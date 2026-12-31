import {InlinePractice,Practice} from './Practice';
import {ranked} from '../encyclopedia/search';
import {approval,packedLife,requestDiscount} from '../player/perks';
import {mealNotes} from '../player/culinaryRecords';
import {HomeProjects} from './HomeProjects';
import {ToolUse} from './ToolUse';
import {toolGuide} from '../player/toolGuide';
import {useLocation,useNavigate} from 'react-router-dom';
import {Character,Knowledge,Progress,SwitchArtisan,recipeKey} from './Artisan';
import {useTrades,readSettings,type Settings} from '../player/artisans';
export {useTrades,readSettings,type Settings};
import {training,artisanTools,backgrounds,backgroundTools,backgroundsFor} from '../player/backgrounds';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {loadUnifiedCatalogForView as loadUnifiedCatalog,type PlayerRecord} from '../player/referenceCatalog';
import {type Tool,type Benefit,tools,englishTools,trades,purpose,balance,adjust,benefitSummary,missing,kibblesCheckTime,recipeTime,recipeTool,starterTool,recipeSpecialties,baseSpecialty,combinedPotionEstimate,hasPotionWork,fitsTool} from '../player/trades';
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
 {result!==undefined&&<strong>{benefitSummary(Number(base),result,chosen==='cost'?'зм':chosen==='life'?'дн.':'ч')}</strong>}
 </div>
}
export function TradePicker({state,compact=false}:{state:ReturnType<typeof useTrades>;compact?:boolean}){
 const {prefs,change,warning}=state;
 const [q,search]=useState('');
 const {known,enabled}=prefs;
 const visible=ranked(keys,q,k=>[tools[k],englishTools[k]]);
 return <details className="trade-picker"><summary>Мои владения · {known.length||'не указаны'} {enabled?'· M4C9':''}</summary>
 <small>Владение даёт бонус мастерства. Наличие набора, знание рецепта и сырьё отмечайте отдельно.</small>
 <input type="search" aria-label="Поиск инструмента" placeholder="Поиск инструмента" value={q} onChange={e=>search(e.target.value)}/>
 <div className="picker-count"><small role="status">Найдено {visible.length} из {keys.length} · выбрано {known.length}</small>
 {q&&<button type="button" className="text-link" onClick={()=>search('')}>Очистить поиск</button>}</div>
 <div className="tool-picker" role="group" aria-label="Владение инструментами">{!visible.length&&<p>Инструмент не найден. Попробуйте часть названия.</p>}{visible.map(k=><label key={k}><input type="checkbox" checked={known.includes(k)} onChange={()=>change({...prefs,known:known.includes(k)?known.filter(t=>t!==k):[...known,k]})}/>{tools[k]}</label>)}</div>
 <button type="button" className="quiet-button" disabled={!known.length} onClick={()=>change({...prefs,known:[]})}>Сбросить владения</button>
 <label><input type="checkbox" checked={enabled} onChange={()=>change({...prefs,enabled:!enabled})}/> Домашние правила M4C9</label>
 {warning&&<small>Выбор действует до закрытия страницы. Хранилище недоступно.</small>}
 {enabled&&!compact&&<><p>Выберите один бонус на операцию. Обязательные проверки сохраняются. Предпросмотр не меняет запасы.</p>
 {[0,1].map(n=>{const list=trades.filter(t=>missing(t,known).length===n);return list.length?<section key={n}><h3>{n?'Не хватает одного владения':'Доступные специализации'}</h3>
 {list.map(t=><details key={t.name}><summary>{t.name}{n?' · '+missing(t,known)[0]:''}</summary>
 <p>{t.scope} {t.transport&&known.filter(k=>k==='land'||k==='water').map(k=>tools[k]).join(', ')}</p>
 <strong>{t.benefits.map(b=>effects[b]).join(' или ')}</strong>
 {!n&&<><Link className="text-link" to={'/trades?trade='+trades.indexOf(t)}>Применить специализацию →</Link><Estimate key={prefs.id} benefits={t.benefits}/></>}</details>)}</section>:null})}</>}
 {!compact&&<Link className="text-link" to="/trades">Специализации и полевые проекты</Link>}
 </details>
}
function OperationBenefit({label,hours,indices}:{label:string;hours?:ReturnType<typeof recipeTime>;indices:number[]}){
 return <>
 {hours?.checks&&<small>Минимум по книге · {hours.checks} × 2 ч = {hours.total} ч. Каждая неудачная проверка тоже занимает 2 ч. Этот срок не сокращается.</small>}
 <InlinePractice indices={indices} label={label} mandatoryHours={hours?.total}/>
 </>
}
export function TradeNote({recipe,prefs}:{recipe:PlayerRecord;prefs:Settings}){
 const k=recipeTool(recipe),time=recipeTime(recipe);
 if(!k)return null;
 const matches=recipe.baseFormulas?[]:recipeSpecialties(recipe).filter(t=>!missing(t,prefs.known).length);
 return <div className="trade-note">{tools[k]} · {prefs.known.length?prefs.known.includes(k)?'владение отмечено':'владение не отмечено':'проверьте владение'}
 {prefs.enabled&&starterTool(recipe)===k&&prefs.known.includes(k)&&prefs.starters?.includes(recipe.id)&&<p>Стартовое знание · домашние правила M4C9</p>}
 {prefs.enabled&&matches.length>0&&<OperationBenefit key={recipe.id} hours={time} label={recipe.name} indices={matches.map(t=>trades.indexOf(t))}/>} </div>
}
export function BaseBenefit({name,checks}:{name:string;checks:number}){
 const {prefs}=useTrades(),t=baseSpecialty(name);
 if(!prefs.enabled||!t||missing(t,prefs.known).length)return null;
 return <div className="trade-note"><OperationBenefit label={name} hours={kibblesCheckTime(checks)} indices={[trades.indexOf(t)]}/></div>
}
export function MealBenefit({minutes,output}:{minutes?:number;output?:number}){
 const {prefs}=useTrades();
 if(!prefs.enabled||missing(trades[9],prefs.known).length)return null;
 if(!minutes||!output||![5,10].includes(output))return <small>Полевой повар · M4C9. Для этого блюда сохраняются книжное время, проверки и срок употребления.</small>;
 if(!prefs.held.includes('cook'))return <Link className="text-link" to="/profile">Для консервации отметьте инструменты повара при себе</Link>;
 return <div className="trade-note">Полевой повар · хранение {packedLife(output,approval(prefs))}. Откройте «Проверки и приготовление», выберите правило проверки и подтвердите консервацию при списании. Эффекты блюда сохраняются.</div>
}
function route(r:PlayerRecord){if(r.kind==='Блюдо'&&r.referenceUrl)return r.referenceUrl;return '/'+r.section+'?entry='+encodeURIComponent(r.id)+(hasPotionWork(r)||r.baseFormulas?.length?'&method=manufacture':'')}
function BackgroundGuide({state,starters}:{state:ReturnType<typeof useTrades>;starters:PlayerRecord[]}){
 const name=state.prefs.background,choice=state.prefs.backgroundTool;
 const choose=(backgroundTool?:Tool)=>state.patch({backgroundTool});
 const bg=backgrounds.find(b=>b.name===name);
 const chosen=bg?backgroundTools(bg,choice):[];
 const defaults=bg?training[bg.name]:undefined;
 const skills=defaults?.slice(0,2)??[];
 const addSkills=skills.filter(k=>!state.prefs.skills.includes(k));
 const available=starters.filter(r=>chosen.some(k=>starterTool(r)===k));
 const add=chosen.filter(k=>!state.prefs.known.includes(k));
 return <details className="trade-picker background-guide"><summary>Что даёт предыстория? · Книга игрока 2014</summary>
 <p>Выберите стандартную предысторию для справки. Для изменённой предыстории отметьте владения вручную.</p>
 <label>Предыстория <select value={name} onChange={e=>state.patch({background:e.target.value,backgroundTool:undefined})}>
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
 const {pathname,search}=useLocation();
 const tradeParam=new URLSearchParams(search).get('trade');
 const requested=tradeParam&&/^\d+$/.test(tradeParam)?Number(tradeParam):-1;
 const [rows,set]=useState<PlayerRecord[]>([]);
 const [q,filter]=useState('');
 useEffect(()=>{loadUnifiedCatalog().then(c=>set([...c.records.filter(r=>r.section==='recipes'||!!r.baseFormulas?.length),...mealNotes(c.records)]))},[]);
 const starters=rows.filter(r=>!!starterTool(r));
 const eligible=starters.filter(r=>state.prefs.known.includes(starterTool(r)!));
 const selected=(state.prefs.starters??[]).filter(id=>eligible.some(r=>r.id===id));
 const home=pathname==='/profile',library=pathname==='/knowledge',directory=pathname==='/tools';
 return <div className="page stack artisan"><p className="eyebrow gold">Мастера ремёсел · 3.2.2</p><h1>{home?'Мои владения':library?'Известные рецепты':directory?'Инструменты':'Ремёсла и специализации'}</h1>
 {home&&<><small>Для быстрого старта достаточно отметить владения. Кампания не нужна.</small>
 <Character><TradePicker state={state} compact/><Progress key={state.prefs.id} rows={rows}/></Character>
 <BackgroundGuide key={state.prefs.id} state={state} starters={starters}/></>}
 {library&&<Knowledge rows={rows}/>}
 {!home&&!directory&&!library&&<><p>Откройте «Мои владения» и отметьте инструменты. Вы увидите, какие сочетания уже доступны и чего не хватает для следующего.</p><SwitchArtisan/><TradePicker state={state}/>
 {state.prefs.enabled&&trades[requested]&&!missing(trades[requested],state.prefs.known).length&&
 <SpecialtyLinks key={requested} index={requested} rows={rows}/>}
 <HomeProjects key={'project:'+state.prefs.id+':'+requested} initial={requested}/>
 <Practice key={'task:'+state.prefs.id+':'+requested} initial={requested}/>
 <details><summary>14 специализаций · домашние правила M4C9</summary>
 <p>Один бонус за работу с разрешения мастера. Нельзя менять магические компоненты, требования к проверкам и минимальное время. При выключенных правилах действуют книжные значения.</p>
 {trades.map((t,i)=><details className="trade-note" key={t.name}><summary>{t.name}</summary><p>{[...t.needs.map(k=>tools[k]),...(t.transport?['Нужный вид транспорта']:[])].join(' + ')}</p>{t.scope} · {t.benefits.map(b=>effects[b]).join(' или ')}
 <SpecialtyLinks index={i} rows={rows}/></details>)}</details>
 </>}
 {!directory&&state.prefs.enabled&&<details><summary>Стартовые знания · домашние правила M4C9</summary>
 <p>До {balance.starters} базовых немагических рецептов по решению мастера. Для народного героя и гильдейского ремесленника подтвердите выбранное ремесло. Знание не выдаёт набор и материалы, не отменяет книжные требования.</p>
 <strong>Одобрено {selected.length} из {balance.starters}</strong>
 {eligible.length?eligible.map(r=><div key={r.id} className="starter-row">
 <label><input type="checkbox" checked={selected.includes(r.id)} disabled={selected.length>=balance.starters&&!selected.includes(r.id)} onChange={()=>{
  const recipes={...state.prefs.recipes};
  if(!selected.includes(r.id)&&!['Известен','Базовые знания'].includes(recipes[recipeKey(r)]))delete recipes[recipeKey(r)];
  state.patch({recipes,starters:selected.includes(r.id)?selected.filter(id=>id!==r.id):[...selected,r.id]})
 }}/> {r.name} · {tools[starterTool(r)!]}</label>
 <Link className="ref-link" to={route(r)}>Состав и условия</Link></div>):<p>Сначала отметьте владение. Есть варианты для следующих инструментов · {[...new Set(starters.map(r=>tools[starterTool(r)!]))].join(', ')}.</p>}
 <small>Галочка означает, что мастер подтвердил соответствие предыстории и разрешил этот рецепт.</small></details>}
 {directory&&<><SwitchArtisan/>
 <input type="search" aria-label="Поиск по инструментам и предысториям" placeholder="Инструмент или навык" value={q} onChange={e=>filter(e.target.value)}/>
 <div className="tool-directory">{ranked(keys,q,k=>[tools[k],englishTools[k],[purpose[k],backgroundsFor(k),toolGuide[k].join(' ').replaceAll('_',' '),...trades.filter(t=>t.needs.includes(k)).map(t=>t.name)].join(' ')]).map(k=>{
 const recipes=rows.filter(r=>fitsTool(r,k));
 const related=trades.filter(t=>t.needs.includes(k)||t.transport&&(k==='land'||k==='water'));
 const background=backgroundsFor(k);
 return <details key={k}><summary>{tools[k]}<small>{purpose[k]}</small></summary>
 <ToolUse k={k} key={state.prefs.id+':'+state.prefs.enabled}/>
 {background&&<p>Предыстория · {background}</p>}
 <p>При разделке применяйте только по условию конкретной таблицы. Владение не заменяет требуемый навык.</p>
 {related.length>0&&<p>{related.map(t=>t.name).join(' · ')}</p>}
 {recipes.length>0&&<details><summary>Материалы по рецептам</summary><p>{[...new Set(recipes.flatMap(r=>r.ingredients?.map(i=>i.name)??[]))].join(' · ')||'См. варианты изготовления'}</p></details>}
 {recipes.length>0&&<details><summary>Рецепты по ремеслу · {recipes.length}</summary><TradeLinks records={recipes}/></details>}
 </details>})}</div>
 <small>Книга игрока 2014 · Занатар, глава 2 · <a href="https://www.5e14.dnd.su/articles/inventory/100-tools/">Описание наборов</a> · <a href="https://www.dndbeyond.com/sources/dnd/basic-rules-2014/equipment#Tools">Инструменты</a> · <a href="https://www.dndbeyond.com/sources/dnd/basic-rules-2014/personality-and-background">Предыстории</a>. Для игры и музыки владение относится к конкретному набору или инструменту.</small></>}
 </div>
}

function SpecialtyLinks({index,rows}:{index:number;rows:PlayerRecord[]}){
 if(index===4)return <Link className="ref-link" to="/materials?entry=kibbles-common-meat">Сохранить обычное мясо</Link>;
 if(index===13)return <Link className="ref-link" to="/tools">Проверить маршрут · инструменты навигатора</Link>;
 const direct=rows.filter(r=>index===1?hasPotionWork(r):index===9&&recipeSpecialties(r).includes(trades[index]));
 const manual=index===9?[]:rows.filter(r=>recipeSpecialties(r).includes(trades[index]));
 return <>
 {!!direct.length&&<details><summary>Применить при изготовлении · {direct.length}</summary><TradeLinks records={direct}/></details>}
 {!!manual.length&&<details><summary>Отдельная подготовка с мастером · {manual.length}</summary>
 <small>Время и расход по книге остаются прежними.</small><TradeLinks records={manual}/></details>}
 </>;
}
function TradeLinks({records}:{records:PlayerRecord[]}){
 const [query,filter]=useState(''),[limit,more]=useState(12);
 if(!records.length)return null;
 const matches=ranked(records,query,r=>[r.name,r.aliases,r.kind]);
 return <>
 {records.length>12&&<label className="roll-field">Поиск среди {records.length} рецептов<input type="search" value={query} onChange={e=>{filter(e.target.value);more(12)}}/></label>}
 {matches.slice(0,limit).map(r=><Link className="ref-link" key={recipeKey(r)} to={route(r)}>{r.displayName??r.name}{hasPotionWork(r)?' · изготовление основы':''}</Link>)}
 {matches.length>limit&&<button type="button" className="quiet-button" onClick={()=>more(limit+12)}>Показать ещё · осталось {matches.length-limit}</button>}
 {!matches.length&&<p>Совпадений нет.</p>}
 </>
}

export function PotionWorkNote({recipe,variant,prefs}:{recipe:PlayerRecord;variant:NonNullable<PlayerRecord['referenceVariants']>[number];prefs:Settings}){
 const {prefs:p,revision}=useTrades(),navigate=useNavigate();
 const estimate=combinedPotionEstimate(recipe,variant,prefs.known,prefs.enabled);
 if(!estimate)return null;
 const {materialsGp,ordinaryCost,hours,manufactureHours,enchantHours}=estimate;
 const held=p.held.some(k=>k==='alchemist'||k==='herbalist'||k==='brewer');
 const action=recipe.action,plan=variant.catalogChoice;
 return <div className="trade-note stack">
 <strong>Ваш персонаж может применить специализацию</strong>
 <b>Мастер зельеварения · M4C9</b>
 <span>Обычное сырьё основы · {benefitSummary(materialsGp,ordinaryCost,'зм')}</span>
 <small>Основа и зачарование идут параллельно ({manufactureHours.toLocaleString('ru-RU')} и {enchantHours.toLocaleString('ru-RU')} ч). Всего {hours.toLocaleString('ru-RU')} ч. Проверки, особые компоненты и эссенция без изменений.</small>
 {!held?<Link className="text-link" to="/profile">Отметьте при себе набор алхимика, травника или пивовара</Link>:action&&plan&&<>
 <button type="button" className="quiet-button" onClick={()=>navigate(action+'&plan='+encodeURIComponent(plan),{state:{potionDiscount:requestDiscount(p,recipe.id,plan,revision)}})}>Применить скидку в мастерской</button>
 <small>Перед списанием подтвердите сырьё и скидку у мастера.</small></>}
 </div>
}
