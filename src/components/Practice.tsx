import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {practice,practiceQuote,recordPractice,type Work} from '../player/practice';
import {useTrades,checkBonus,abilities,type Ability} from '../player/artisans';
import {tools,missing,trades,type Benefit,type Tool} from '../player/trades';
import CheckRoll from './CheckRoll';
const label={time:'Время подготовки −20%',cost:'Обычное сырьё −10%',life:'Срок хранения +50%',advantage:'Преимущество на маршрут'};

export function Practice(){
 const {prefs:p}=useTrades();
 const {selected}=useWorkspace();
 const [chosen,set]=useState(-1);
 const available=trades.map((t,i)=>({t,i})).filter(({t})=>!missing(t,p.known).length);
 if(!p.enabled||!available.length)return null;
 const index=available.find(x=>x.i===chosen)?.i??available[0].i;
 return <section className="panel stack"><h2>Работа по решению мастера</h2>
 <small>Домашние правила M4C9. Для отдельных задач, которые вы ведёте вручную. Не переносите сюда уже учтённую в мастерской операцию.</small>
 <label className="roll-field">Доступная специализация<select value={index} onChange={e=>set(+e.target.value)}>{available.map(({t,i})=><option key={i} value={i}>{t.name}</option>)}</select></label>
 <Task key={JSON.stringify([index,p.id,selected?.id,p.known])} index={index}/></section>
}
function Task({index}:{index:number}){
 const {prefs:p}=useTrades(),{selected,commit,saving,previewOnly}=useWorkspace();
 const [subject,name]=useState(''),[choice,choose]=useState<Benefit>(practice[index].choices[0]);
 const [base,set]=useState(''),[floor,min]=useState(''),[dc,target]=useState(''),[score,roll]=useState('');
 const [skill,assign]=useState<Ability>('Интеллект');
 const [id,fresh]=useState(()=>crypto.randomUUID()),[approved,approve]=useState(false);
 const [transport,requireTool]=useState<Tool|undefined>(p.known.find(k=>k==='land'||k==='water'));
 const row=practice[index],t=trades[index],travel=choice==='advantage';
 const w:Work={trade:index,transport:t.transport?transport:undefined,subject,choice,original:base===''?undefined:+base,floor:floor===''?undefined:+floor,dc:dc===''?undefined:+dc,check:score===''?undefined:+score,approved};
 const bonus=checkBonus(p,skill,undefined,row.tool).bonus;
 let quote,error;
 try{quote=practiceQuote(p,w)}catch(e){error=(e as Error).message}
 const saved=selected?.history.find(x=>x.id===id);
 function reset(){name('');set('');min('');roll('');target('');approve(false);fresh(crypto.randomUUID())}
 if(saved)return <p role="status">{saved.summary} <button type="button" className="quiet-button" onClick={reset}>Новая работа</button></p>
 return <><strong>{row.title}</strong><p>{row.aim}</p>
 <small>{t.needs.map(k=>tools[k]).join(' + ')} · {row.safeguard}</small>
 {t.transport&&<label className="roll-field">Транспорт<select value={transport} onChange={e=>requireTool(e.target.value as Tool)}>{p.known.filter(k=>k==='land'||k==='water').map(k=><option value={k} key={k}>{tools[k]}</option>)}</select></label>}
 <div className="action-row">{row.choices.map(b=><button type="button" className="book-switch" aria-pressed={choice===b} key={b} onClick={()=>{choose(b);approve(false);set('');min('')}}>{label[b]}</button>)}</div>
 {!travel&&<div className="stat-grid"><label className="roll-field">{choice==='time'?'Время работы, ч':choice==='cost'?'Обычные расходники, зм':'Исходный срок, дней'}<input type="number" step="any" min="0" value={base} onChange={e=>{set(e.target.value);approve(false)}}/></label>
 {choice==='time'&&<label className="roll-field">Минимум по правилам, ч<input type="number" step="any" min="0" placeholder="0, если нет" value={floor} onChange={e=>{min(e.target.value);approve(false)}}/></label>}</div>}
 <details open={travel||undefined}><summary>Проверка по решению мастера</summary>
 <p>Мастер выбирает характеристику и СЛ. При провале особой выгоды нет. Все обязательные проверки по книге сохраняются.</p>
 <div className="stat-grid"><label className="roll-field">Характеристика<select value={skill} onChange={e=>{assign(e.target.value as Ability);roll('');approve(false)}}>{abilities.map(a=><option key={a}>{a}</option>)}</select></label>
 <label className="roll-field">СЛ мастера<input type="number" value={dc} onChange={e=>{target(e.target.value);approve(false)}}/></label><label className="roll-field">Итог с бонусом<input type="number" value={score} onChange={e=>{roll(e.target.value);approve(false)}}/></label></div>
 <small>{tools[row.tool]} · {bonus===undefined?'к20 + модификатор + мастерство при владении':'к20 '+(bonus>=0?'+':'')+bonus}{!p.held.includes(row.tool)&&' · наличие инструмента не отмечено, бонус владения не подставлен'}</small>
 <CheckRoll ability={skill} tool={row.tool} skill={tools[row.tool]} defaultAdvantage={travel} dc={w.dc} onRoll={v=>{roll(v);approve(false)}}/></details>
 {quote?<strong className={quote.outcome==='провал'?'reference-hold':'success-text'}>{quote.outcome==='провал'?'Без бонуса':quote.summary} · {quote.outcome}</strong>:<small>{error}</small>}
 {selected&&!previewOnly?<details><summary>Отметить в истории · {selected.name}</summary>
 <label className="roll-field">Изделие, партия или маршрут<input maxLength={100} value={subject} onChange={e=>{name(e.target.value);approve(false)}}/></label>
 <label><input type="checkbox" checked={approved} onChange={()=>approve(!approved)}/>Мастер подтвердил применимость, обязательные проверки, инструменты и один бонус. Сырьё и предметы учтены вручную.</label>
 <button type="button" className="action-button" disabled={!quote||!approved||!subject.trim()||saving} onClick={()=>void commit(s=>recordPractice(s,selected.id,id,p,w,new Date().toISOString()))}>Записать без изменения запасов</button></details>:<small>Для записи в историю выберите <Link className="text-link" to="/campaigns">кампанию</Link>.</small>}</>
}
