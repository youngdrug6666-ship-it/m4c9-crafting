import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {practice,practiceQuote,practiceTools,recordPractice,type Work} from '../player/practice';
import {useTrades,checkBonus,abilities,type Ability} from '../player/artisans';
import {tools,missing,trades,type Benefit,type Tool} from '../player/trades';
import CheckRoll from './CheckRoll';
const label={time:'Время подготовки −20%',cost:'Обычное сырьё −10%',life:'Срок хранения +50%',advantage:'Преимущество на маршрут'};

export function Practice({initial=-1}:{initial?:number}){
 const {prefs:p,revision}=useTrades();
 const {selected}=useWorkspace();
 const [chosen,set]=useState(initial);
 const available=trades.map((t,i)=>({t,i})).filter(({t})=>!missing(t,p.known).length);
 if(!p.enabled||!available.length)return null;
 const index=available.find(x=>x.i===chosen)?.i??available[0].i;
 return <section className="panel stack"><h2>Работа по решению мастера</h2>
 <small>Домашние правила M4C9. Для отдельных задач, которые вы ведёте вручную. Не переносите сюда уже учтённую в мастерской операцию.</small>
 <strong>Ваш персонаж может применить специализацию</strong>
 <label className="roll-field">Доступная специализация<select value={index} onChange={e=>set(+e.target.value)}>{available.map(({t,i})=><option key={i} value={i}>{t.name}</option>)}</select></label>
 <Task key={JSON.stringify([index,revision,selected?.id])} index={index}/></section>
}
export function InlinePractice({indices,label,mandatoryHours}:{indices:number[];label:string;mandatoryHours?:number}){
 const {prefs:p,revision}=useTrades();
 const {selected}=useWorkspace();
 const [chosen,set]=useState<number>();
 const available=indices.filter(i=>p.enabled&&!missing(trades[i],p.known).length);
 if(!available.length)return null;
 return <div className="trade-note stack">
 <strong>Ваш персонаж может применить специализацию</strong>
 <small>Отдельная работа M4C9 по решению мастера. Не меняет книжные проверки и списание.</small>
 {available.map(i=><button type="button" className="quiet-button" aria-expanded={chosen===i} key={i} onClick={()=>set(chosen===i?undefined:i)}>{trades[i].name} · {chosen===i?'свернуть':'рассчитать'}</button>)}
 {chosen!==undefined&&available.includes(chosen)&&<Task key={JSON.stringify([chosen,revision,selected?.id,label,mandatoryHours])} index={chosen} label={label} mandatoryHours={mandatoryHours}/>}
 </div>
}
function Task({index,label:context,mandatoryHours}:{index:number;label?:string;mandatoryHours?:number}){
 const {prefs:p,current}=useTrades(),{selected,commit,saving,previewOnly}=useWorkspace();
 const [subject,name]=useState(''),[choice,choose]=useState<Benefit>(practice[index].choices[0]);
 const [base,set]=useState(''),[floor,min]=useState(''),[dc,target]=useState(''),[score,roll]=useState('');
 const [skill,assign]=useState<Ability>('Интеллект');
 const [id,fresh]=useState(()=>crypto.randomUUID()),[approved,approve]=useState(false);
 const [transport,requireTool]=useState<Tool|undefined>(p.known.find(k=>k==='land'||k==='water'));
 const row=practice[index],t=trades[index],travel=choice==='advantage';
 const w:Work={trade:index,transport:t.transport?transport:undefined,subject,choice,context,mandatoryHours,original:base===''?undefined:+base,floor:context?0:floor===''?undefined:+floor,dc:dc===''?undefined:+dc,check:score===''?undefined:+score,approved};
 const required=practiceTools(index),present=required.every(k=>p.held.includes(k));
 const bonus=checkBonus(p,skill,undefined,row.tool).bonus;
 let quote,error;
 try{quote=practiceQuote(p,w)}catch(e){error=(e as Error).message}
 const saved=selected?.history.find(x=>x.id===id);
 const applicable=quote&&(quote.value===undefined||quote.value!==w.original)&&present;
 function reset(){name('');set('');min('');roll('');target('');approve(false);fresh(crypto.randomUUID())}
 if(saved)return <p role="status">{saved.summary} <button type="button" className="quiet-button" onClick={reset}>Новая работа</button></p>
 return <><strong>{row.title}</strong><p>{row.aim}</p>
 <small>Владения · {t.needs.map(k=>tools[k]).join(' + ')}. {row.safeguard}</small>
 <small>При себе · {required.map(k=>tools[k]).join(' + ')}. {!present&&<Link className="text-link" to="/profile">Отметьте наличие перед применением</Link>}</small>
 {context&&<small>Текущая карточка · {context}</small>}
 {t.transport&&<label className="roll-field">Транспорт<select value={transport} onChange={e=>{requireTool(e.target.value as Tool);approve(false);roll('')}}>{p.known.filter(k=>k==='land'||k==='water').map(k=><option value={k} key={k}>{tools[k]}</option>)}</select></label>}
 <div className="action-row">{row.choices.map(b=><button type="button" className="book-switch" aria-pressed={choice===b} key={b} onClick={()=>{choose(b);approve(false);set('');min('');roll('')}}>{label[b]}</button>)}</div>
 {!travel&&<div className="stat-grid"><label className="roll-field">{choice==='time'?context?'Дополнительная подготовка сверх книжного времени, ч':'Время работы, ч':choice==='cost'?'Отдельно оценённое обычное сырьё, зм':'Исходный срок, дней'}<input type="number" step="any" min="0" value={base} onChange={e=>{set(e.target.value);approve(false)}}/></label>
 {choice==='time'&&!context&&<label className="roll-field">Минимум по правилам, ч<input type="number" step="any" min="0" placeholder="0, если нет" value={floor} onChange={e=>{min(e.target.value);approve(false)}}/></label>}</div>}
 <details open={travel||undefined}><summary>Проверка по решению мастера</summary>
 <p>Мастер выбирает характеристику и СЛ. При провале особой выгоды нет. Все обязательные проверки по книге сохраняются.</p>
 <div className="stat-grid"><label className="roll-field">Характеристика<select value={skill} onChange={e=>{assign(e.target.value as Ability);roll('');approve(false)}}>{abilities.map(a=><option key={a}>{a}</option>)}</select></label>
 <label className="roll-field">СЛ мастера<input type="number" value={dc} onChange={e=>{target(e.target.value);approve(false)}}/></label><label className="roll-field">Итог с бонусом<input type="number" value={score} onChange={e=>{roll(e.target.value);approve(false)}}/></label></div>
 <small>{tools[row.tool]} · {bonus===undefined?'к20 + модификатор + мастерство при владении':'к20 '+(bonus>=0?'+':'')+bonus}{!p.held.includes(row.tool)&&' · наличие инструмента не отмечено, бонус владения не подставлен'}</small>
 {(!travel||present)&&<CheckRoll key={skill} ability={skill} tool={row.tool} skill={tools[row.tool]} defaultAdvantage={travel} dc={w.dc} onRoll={v=>{roll(v);approve(false)}}/>}</details>
 {quote?<strong className={quote.outcome==='провал'?'reference-hold':'success-text'}>{quote.outcome==='провал'?'Без бонуса':quote.summary} · {quote.outcome}</strong>:<small>{error}</small>}
 {selected&&!previewOnly?<div className="stack">
 <small>Кампания · {selected.name}. Одна запись на метку работы. Повторно продлевать срок и совмещать скидки нельзя.</small>
 <label className="roll-field">Уникальная метка работы или партии<input placeholder={context?context+' №1':'Например, партия №1'} maxLength={100} value={subject} onChange={e=>{name(e.target.value);approve(false)}}/></label>
 <label><input type="checkbox" checked={approved} onChange={()=>approve(!approved)}/>Мастер подтвердил применимость, обязательные проверки, инструменты и один бонус. Сырьё и предметы учтены вручную.</label>
 <button type="button" className="action-button" disabled={!applicable||!approved||!subject.trim()||saving} onClick={()=>void commit(s=>recordPractice(s,selected.id,id,current(),w,new Date().toISOString()))}>{quote?.outcome==='провал'?'Записать провал':choice==='life'?'Законсервировать и записать':'Применить и записать'}</button>
 <button type="button" className="quiet-button" disabled={saving} onClick={reset}>Отмена</button></div>:<small>Для записи в историю выберите <Link className="text-link" to="/campaigns">кампанию</Link>.</small>}</>
}
