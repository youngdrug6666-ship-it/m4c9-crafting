import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {adjust,benefitSummary,tools,trades} from '../player/trades';
import {chance,checkBonus,rollD20,useTrades} from '../player/artisans';
import {buildJob,jobAvailable,jobParts,jobs,requiredTools} from '../player/homeJobs';
import {isSystemEnabled} from '../features/gameSystems';

export function HomeProjects({initial=-1}:{initial?:number}){
 const {prefs:p,revision}=useTrades();
 const {selected:c}=useWorkspace();
 const [value,set]=useState(()=>jobs.find(j=>j.trade===initial&&jobAvailable(p,j))?.key??'');
 if(!p.enabled)return null;
 const choices=jobs.filter(j=>jobAvailable(p,j));
 const job=jobs.find(j=>j.key===value)??choices[0]??jobs[0]
 return <details className="panel stack" open={choices.some(j=>j.trade===initial)||undefined}><summary>Полевые проекты · доступно {choices.length} из {jobs.length}</summary>
 <p>Домашние рецепты M4C9 по идее Романа. Только с согласия мастера, на обычном сырье Кибблза. Сначала показаны доступные по владениям.</p>
 <label className="roll-field">Изделие<select value={job.key} onChange={e=>set(e.target.value)}>{[...choices,...jobs.filter(j=>!choices.includes(j))].map(j=><option key={j.key} value={j.key}>{choices.includes(j)?'✓ ':''}{j.name}</option>)}</select></label>
 <Project key={JSON.stringify([revision,c?.id,job.key])} job={job}/></details>
}
function Project({job}:{job:typeof jobs[number]}){
 const {prefs:p,current}=useTrades()
 const {selected:c,commit,saving,previewOnly}=useWorkspace();
 const [fast,speed]=useState(false),[approved,approve]=useState(false),[value,set]=useState(''),[id,fresh]=useState(()=>crypto.randomUUID())
 const cost=jobParts(c,job),needed=requiredTools(job),open=jobAvailable(p,job)
 const present=needed.every(k=>k==='land'||k==='water'||p.held.includes(k))
 const option=needed.filter(k=>k!=='land'&&k!=='water').sort((a,b)=>+p.expert.includes(b)-+p.expert.includes(a))[0]
 const {bonus}=checkBonus(p,job.ability,undefined,option);
 const saved=c?.history.find(o=>o.id===id);
 const valid=value!==''&&Number.isSafeInteger(+value)
 const stock=cost.every(v=>v.held>=v.n);
 const available=c&&!previewOnly&&isSystemEnabled(c,'kibbles')&&stock&&open&&present&&approved&&valid&&!saving
 function reset(){fresh(crypto.randomUUID());set('');approve(false);speed(false)}
 if(saved)return <div role="status">{saved.summary} · {saved.duration} <button type="button" className="quiet-button" onClick={reset}>Новая работа</button></div>
 return <><strong>{trades[job.trade].name} · {job.hours} ч {fast&&open?'→ '+adjust(job.hours,'time')+' ч':''} · СЛ {job.dc}</strong>
 <p>{job.limit}</p>
 <div>{needed.map(k=><div key={k}>{p.known.includes(k)?'✓':'○'} {tools[k]} {k!=='land'&&k!=='water'&&!p.held.includes(k)?' · нет при себе':''}</div>)}
 {(!open||!present)&&<Link className="text-link" to="/profile">Проверить владения и снаряжение</Link>}</div>
 <div>{cost.map(r=><div key={r.name}><Link className="text-link" to={'/materials?entry='+r.id}>{r.name}</Link> × {r.n}{c?' · есть '+r.held:''}</div>)}</div>
 <p>Одна проверка · к20 + {job.ability} + мастерство за применимый инструмент один раз. Успех даёт одно изделие, при провале сырьё тоже расходуется.</p>
 {open&&<>{present&&<div className="trade-note"><strong>Ваш персонаж может применить специализацию</strong>
 <p>{trades[job.trade].name} · {benefitSummary(job.hours,adjust(job.hours,'time')!,'ч')}. Состав и СЛ без изменений.</p>
 <button type="button" className="quiet-button" aria-pressed={fast} onClick={()=>{speed(!fast);approve(false)}}>{fast?'Отменить ускорение':'Ускорить на 20%'}</button></div>}
 <div className="action-row"><label className="roll-field">Итог с бонусами<input type="number" value={value} onChange={e=>{set(e.target.value);approve(false)}}/></label>
 {present&&bonus!==undefined&&<button type="button" className="quiet-button" onClick={()=>{set(String(rollD20(bonus).total));approve(false)}}>Бросить к20 {bonus>=0?'+':''}{bonus} · {chance(job.dc,bonus)}%</button>}
 {valid&&<strong>{+value>=job.dc?'Успех':'Провал'}</strong>}</div>
 <label><input type="checkbox" checked={approved} onChange={()=>approve(!approved)}/>Мастер одобрил проект и подтвердил условия</label>
 <div className="action-row"><button type="button" className="quiet-button" onClick={reset}>Сбросить</button>
 <button type="button" className="action-button" disabled={!available} onClick={()=>{if(available&&c)void commit(state=>buildJob(state,c.id,id,current(),{key:job.key,approved,fast,total:+value},new Date().toISOString()))}}>Подтвердить и списать</button></div>
 <small>{!c||previewOnly?'Без кампании доступен расчёт.':!isSystemEnabled(c,'kibbles')?'В кампании выключен Кибблз.':!stock?'Нужно пополнить запасы.':!present?'Отметьте фактическое наличие инструментов.':'Кампания · '+c.name}</small></>}</>
}
