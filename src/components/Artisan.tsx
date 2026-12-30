import {useState,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {abilities,skills,proficiency,useTrades,levels,parseDirectory,type Artisan,type Ability} from '../player/artisans';
import {tools,englishTools,trades,missing,starterTool,fitsTool,type Tool} from '../player/trades';
import {ranked} from '../encyclopedia/search';
import {inExample} from '../player/exampleMode';
import type {PlayerRecord} from '../player/catalog';
export const recipeKey=(r:PlayerRecord)=>[r.source,r.section,r.id].join('/');
export const recipePath=(r:PlayerRecord)=>r.kind==='Блюдо'&&r.referenceUrl?r.referenceUrl:'/'+r.section+'?entry='+encodeURIComponent(r.id);
export const toggle=<T,>(set:T[],value:T)=>set.includes(value)?set.filter(t=>t!==value):[...set,value];
export const toolKeys=Object.keys(tools) as Tool[];
export function SwitchArtisan(){
 const {book,prefs:p,select,warning}=useTrades();
 return <><label className="roll-field artisan-select">Ремесленник<select value={p.id} onChange={e=>select(e.target.value)}>{book.profiles.map((v,i)=><option value={v.id} key={v.id}>{v.name||'Без имени'} · №{i+1}</option>)}</select></label>
 {inExample&&<small>Пробный профиль. Изменения действуют только в этом примере.</small>}
 {warning&&<small role="alert">Изменения профиля только в памяти. Сохраните экспорт перед закрытием.</small>}</>
}
function Numeric({value,name,min,max,onChange}:{value?:number;name:string;min:number;max:number;onChange:(n?:number)=>void}){
 return <label className="roll-field">{name}<input type="number" min={min} max={max} defaultValue={value} placeholder="—" onChange={e=>{const el=e.currentTarget;if(el.validity.valid)onChange(el.value===''?undefined:el.valueAsNumber)}} onBlur={e=>{if(!e.target.validity.valid)e.target.value=String(value??'')}}/></label>
}
export function Character({children}:{children?:ReactNode}){
 const {prefs:p,patch,add,book}=useTrades();
 const [message,tell]=useState(''),[query,filter]=useState('');
 const expert=(k:string)=><label><input type="checkbox" checked={p.expert.includes(k)} onChange={()=>patch({expert:toggle(p.expert,k)})}/>Компетентность</label>
 function download(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='M4C9-artisans.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 return <section className="artisan stack">
 <div className="action-row"><SwitchArtisan/><button className="quiet-button" onClick={()=>add()}>+ Новый профиль</button></div>
 {children}
 <details><summary>Имя, уровень и навыки · {p.skills.length}</summary>
 <label className="roll-field">Имя<input value={p.name} maxLength={100} onChange={e=>patch({name:e.target.value})}/></label>
 <details key={'stats'+p.id}><summary>Уровень и характеристики · мастерство {proficiency(p)?'+'+proficiency(p):'не указано'}</summary>
 <p>Укажите модификаторы, а не значения характеристик. Уровень задаёт бонус мастерства, пока вы не ввели его вручную.</p>
 <div className="stat-grid"><Numeric name="Уровень" value={p.level} min={1} max={20} onChange={level=>patch({level})}/><Numeric name="Бонус вручную" value={p.pb} min={1} max={12} onChange={pb=>patch({pb})}/>
 {abilities.map(k=><Numeric key={k} name={k} value={p.mods[k]} min={-5} max={10} onChange={n=>patch({mods:{...p.mods,[k]:n}})}/>)}</div>
 <label><input type="checkbox" checked={p.magic} onChange={()=>patch({magic:!p.magic})}/>Есть доступ к магии</label></details>
 <details><summary>Навыки · {p.skills.length}</summary><div className="artisan-list tool-picker">{skills.map(k=><div key={k}><label><input type="checkbox" checked={p.skills.includes(k)} onChange={()=>patch({skills:toggle(p.skills,k)})}/>{k}</label>{p.skills.includes(k)&&expert(k)}</div>)}</div></details>
 <label><input type="checkbox" checked={p.xge} onChange={()=>patch({xge:!p.xge})}/>Предлагать взаимодействие навыков и инструментов по Занатару</label>
 </details>
 <details><summary>Инструменты при себе · {p.held.length} · компетентность</summary>
 <p>Наличие набора не даёт владение. Удвоение бонуса отмечайте только при наличии соответствующего умения.</p>
 <input type="search" aria-label="Найти снаряжение" placeholder="Найти набор" value={query} onChange={e=>filter(e.target.value)}/>
 <div className="artisan-list tool-picker">{ranked([...p.known,...toolKeys.filter(k=>!p.known.includes(k))],query,k=>[tools[k],englishTools[k]]).map(k=><div key={k}><label><input type="checkbox" checked={p.held.includes(k)} onChange={()=>patch({held:toggle(p.held,k)})}/>{tools[k]}</label>{p.known.includes(k)&&expert(k)}</div>)}</div>
 <label className="roll-field">Основание компетентности, вид игры или музыкального инструмента<input value={p.notes} onChange={e=>patch({notes:e.target.value})}/></label></details>
 {!inExample&&<details><summary>Перенос профилей</summary><p>Хранятся отдельно от кампаний. При импорте будут добавлены копии.</p>
 <button className="quiet-button" onClick={download}>Скачать профили</button>
 <label className="roll-field">Загрузить JSON<input type="file" accept=".json" onChange={async e=>{
 const input=e.target,file=input.files?.[0];if(!file)return;try{if(file.size>5000000)throw Error('Файл больше 5 МБ');const d=parseDirectory(await file.text());add([d.profiles.find(r=>r.id===d.active)!,...d.profiles.filter(r=>r.id!==d.active)]);tell('Добавлено профилей: '+d.profiles.length)}catch{tell('Не удалось прочитать профили. Проверьте файл экспорта ремесленников.')}finally{input.value=''}
 }}/></label><p role="status">{message}</p></details>}
 </section>
}
export function Progress({rows}:{rows:PlayerRecord[]}){
 const {prefs:p}=useTrades();
 const near=trades.map(t=>({t,left:missing(t,p.known)})).sort((a,b)=>a.left.length-b.left.length)
 const [all,showAll]=useState(false);
 const candidates=near.filter(({left})=>left.length<=1);
 const count=candidates.filter(({left})=>!left.length).length;
 const examples=rows.filter(r=>p.known.some(k=>fitsTool(r,k))).slice(0,5)
 return <section className="artisan stack"><strong>Возможности ремесленника · {count} из {trades.length}</strong>
 {!p.enabled&&<small>Сочетания M4C9 показаны для справки. Домашние бонусы выключены.</small>}
 {candidates.slice(0,all?undefined:3).map(({t,left})=><details key={t.name}><summary>{!left.length?'✓ ':''}{t.name}{left.length?' · осталось: '+left[0]:''}</summary>
 <p>{t.scope}</p>{t.needs.map(k=><div key={k}>{p.known.includes(k)?'✓':'○'} {tools[k]} {p.held.includes(k)?'· при себе':''}</div>)}
 {t.transport&&<p>{p.known.filter(k=>k==='land'||k==='water').map(k=>tools[k]).join(', ')||'Нужен наземный или водный транспорт'}</p>}
 {!left.length&&p.enabled&&<Link className="text-link" to={'/trades?trade='+trades.indexOf(t)}>Применить специализацию →</Link>}</details>)}
 {candidates.length>3&&<button type="button" className="quiet-button" onClick={()=>showAll(!all)}>{all?'Свернуть':'Ещё специализации · '+(candidates.length-3)}</button>}
 <Link className="text-link" to="/trades">Специализации и полевые проекты</Link>
 <details><summary>Знания, инструменты и примеры</summary>
 <div className="quick-links">{p.known.includes('cook')&&<Link to="/cooking">Блюда и отдых</Link>}{(p.known.includes('herbalist')||p.skills.includes('Выживание'))&&<Link to="/foraging">Поиск ресурсов</Link>}<Link to="/tools">Проверки инструментов</Link><Link to="/knowledge">Знания</Link></div>
 {examples.map(r=><Link className="ref-link" key={recipeKey(r)} to={recipePath(r)}>{r.name}</Link>)}</details>
 </section>
}
export function knownLevel(p:Artisan,r:PlayerRecord){
 const k=starterTool(r);
 return p.recipes[recipeKey(r)]??(p.enabled&&k&&p.known.includes(k)&&p.starters?.includes(r.id)?'Базовые знания':'Не изучен');
}
export function RecipeMark({r,variant}:{r:PlayerRecord;variant?:string}){
 const {prefs:p,patch}=useTrades();const id=recipeKey(r);
 const saved=p.wishes.includes(id),different=saved&&variant&&variant!==p.planned?.[id];
 function update(){
  const planned={...p.planned};
  if(variant&&(!saved||different))planned[id]=variant;
  else delete planned[id];
  patch({planned,wishes:different?p.wishes:toggle(p.wishes,id)})
 }
 return <div className="action-row"><button type="button" className="quiet-button" aria-pressed={saved&&!different} onClick={update}>{different?'Запланировать этот вариант':saved?'✓ В планах':'Добавить в планы'}</button>
 {p.knowledge&&<label className="roll-field">Знание рецепта<select value={knownLevel(p,r)} onChange={e=>patch({recipes:{...p.recipes,[id]:e.target.value}})}>{levels.map(l=><option key={l}>{l}</option>)}</select></label>}</div>
}
export function Knowledge({rows}:{rows:PlayerRecord[]}){
 const {prefs:p,patch}=useTrades()
 const [query,filter]=useState(''),[mode,set]=useState('Планы'),[limit,more]=useState(25)
 const visible=mode==='Все'||mode==='Планы'||p.knowledge?mode:'Планы';
 const candidates=visible==='Все'?rows:rows.filter(r=>visible==='Планы'?p.wishes.includes(recipeKey(r)):visible===knownLevel(p,r));
 const shown=ranked(candidates,query,r=>[r.name,r.aliases,[r.searchAliases,r.kind,r.note].filter(Boolean).join(' ')]);
 return <section className="artisan stack"><SwitchArtisan/><label><input type="checkbox" checked={p.knowledge} onChange={()=>{set('Планы');patch({knowledge:!p.knowledge})}}/>Учитывать знания ремесленника</label>
 <p>Знания отмечает игрок с мастером. Просматривать можно любой рецепт.</p>
 <div className="action-row"><label className="roll-field">Поиск<input type="search" value={query} onChange={e=>{filter(e.target.value);more(25)}}/></label><label className="roll-field">Показать<select value={visible} onChange={e=>{set(e.target.value);more(25)}}>{['Планы','Все',...(p.knowledge?levels:[])].map(m=><option key={m}>{m}</option>)}</select></label></div>
 <small>Найдено {shown.length}. {shown.length>limit?'Показано '+limit:''}</small>
 {shown.slice(0,limit).map(r=>{
  const id=recipeKey(r),choice=r.referenceVariants?.find(v=>v.id===p.planned?.[id]);
  const parts=choice?.ingredients??r.ingredients;
  return <section key={id} className="panel"><Link className="text-link" to={recipePath(r)+(choice?'&variant='+encodeURIComponent(choice.id):'')}>{r.displayName??r.name}{choice?' · '+choice.label:''}</Link><RecipeMark r={r}/>
  {p.wishes.includes(id)&&(parts?.length?<ul>{parts.map((part,i)=><li key={i}>{part.id?<Link className="text-link" to={'/materials?entry='+encodeURIComponent(part.id)}>{part.name}</Link>:part.name} × {part.quantity??'уточнить'}</li>)}</ul>:<p>{r.kind==='Блюдо'?r.note:'Посмотрите варианты в рецепте'}</p>)}
  </section>
 })}
 {shown.length>limit&&<button type="button" className="quiet-button" onClick={()=>more(limit+25)}>Ещё 25</button>}
 </section>
}
