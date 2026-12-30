import {checkMode} from '../player/artisans';
import {useState} from 'react';
import {abilities,checkBonus,chance,rollD20,useTrades,type Ability} from '../player/artisans';
import {cookRest,toolGuide} from '../player/toolGuide';
import {tools,type Tool,missing,trades} from '../player/trades';
import {Link} from 'react-router-dom';

export function RestMeal(){
 const [spent,set]=useState([0]),[food,confirm]=useState(false);
 const {prefs}=useTrades();
 const total=cookRest(spent)
 return <section className="check-card"><strong>Короткий отдых · Занатар</strong>
 <p>Повар и до пяти спутников получают по 1 дополнительному хиту за каждую потраченную Кость Хитов. Общие хиты не могут превысить личный максимум.</p>
 <label className="checkbox-label"><input type="checkbox" checked={food} onChange={()=>confirm(!food)}/>Есть еда, утварь и повар с владением</label>
 <div className="stat-grid">{spent.map((n,i)=><label key={i} className="roll-field">{i?'Спутник '+i:'Повар'} · костей
 <select value={n} onChange={e=>set(spent.map((a,j)=>j===i?+e.target.value:a))}>{Array.from({length:21},(_,v)=><option key={v} value={v}>{v}{food?' → +'+v+' хитов':''}</option>)}</select></label>)}</div>
 <div className="action-row">{spent.length<6&&<button type="button" className="quiet-button" onClick={()=>set([...spent,0])}>+ Спутник</button>}
 {spent.length>1&&<button type="button" className="quiet-button" onClick={()=>set(spent.slice(0,-1))}>Убрать последнего</button>}
 {food&&<strong className="success-text">Группа · +{total} хитов</strong>}</div>
 <small>{prefs.known.includes('cook')?'Владение отмечено.':'Поваром может быть другой участник.'} Бонус не заменяет броски Костей Хитов.</small></section>
}
const alchemy=[['Кислота',25],['Алхимический огонь',50],['Противоядие',50],['Масло',0.1],['Духи',5],['Мыло',0.02]] as const;
const field:Partial<Record<Tool,string>>={smith:'Часов ремонта',tinker:'Часов ремонта',mason:'Урон оружием',glass:'Урон в слабую точку',carpenter:'Исходная СЛ вскрытия',shoe:'Итог создания тайника',thief:'Итог создания ловушки',forgery:'Итог подделки',land:'Бонус мастерства',water:'Бонус мастерства',alchemist:'Сырьё в наличии, зм'};
function Practical({k}:{k:Tool}){
 const [value,set]=useState(''),[long,switchRest]=useState(false),[choice,select]=useState(0),[days,roll]=useState(0)
 const n=Number(value),cost=alchemy[choice][1]/2;
 if(k==='cook')return <RestMeal/>;
 if(['wood','brewer','weaver'].includes(k))return <label className="roll-field">На отдыхе<select value={+long} onChange={e=>switchRest(!!+e.target.value)}><option value="0">Короткий отдых</option><option value="1">Долгий отдых</option></select>
 <strong>{k==='wood'?(long?'20 стрел':'5 стрел'):k==='brewer'?(long?'6 галлонов воды':'1 галлон воды'):long?'Сшить одежду':'Починить вещь'}</strong></label>
 if(!field[k])return null
 return <div className="check-card">
 {k==='alchemist'&&<><label className="roll-field">Одна порция<select value={choice} onChange={e=>select(+e.target.value)}>{alchemy.map(([name],i)=><option key={i} value={i}>{name}</option>)}</select></label><p>Половина цены · {cost} зм. На 50 зм сырья приходится 1 фунт веса.</p></>}
 <label className="roll-field">{field[k]}<input type="number" step={k==='alchemist'?0.01:1} value={value} onChange={e=>set(e.target.value)}/></label>
 {value!==''&&Number.isFinite(n)&&<strong>{k==='alchemist'?n<cost?'Нужно ещё '+(cost-n).toFixed(2)+' зм':'Остаток после работы · '+(n-cost).toFixed(2)+' зм':
 !Number.isInteger(n)||n<0?'Укажите целое неотрицательное число':k==='smith'||k==='tinker'?'Ремонт до '+n*10+' хитов, в пределах повреждений':k==='glass'||k==='mason'?'Итоговый урон · '+n*2:k==='land'||k==='water'?'КД и спасброски транспорта +'+n:k==='carpenter'?'После укрепления СЛ '+(n+5):'СЛ обнаружения '+n+(k==='thief'?' · вариант урона '+Math.floor(n/2):'')}</strong>}
 {k==='carpenter'&&<button type="button" className="quiet-button" onClick={()=>roll(1+Math.floor(Math.random()*3))}>Срок укрытия · 1к3 {days||''}</button>}</div>
}
export function ToolUse({k}:{k:Tool}){
 const [gp,lb,parts,links,special,examples]=toolGuide[k]
 const {prefs:p,patch}=useTrades()
 const [ability,assign]=useState<Ability>('Интеллект'),[skill,pick]=useState(''),[approved,allow]=useState(false),[dc,edit]=useState(''),[manual,override]=useState(''),[last,tell]=useState('')
 const [route,setRoute]=useState(false),[hindrance,impede]=useState(false);
 const resetApproval=()=>{setRoute(false);allow(false)};
 const navigator=k==='navigator'&&p.enabled&&!missing(trades[13],p.known).length&&p.held.includes('map')&&p.held.includes('navigator');
 const check=checkBonus(p,ability,skill,k),mode=checkMode(navigator&&route||check.dual&&p.xge&&approved,hindrance),bonus=manual!==''?Number(manual):check.bonus
 const valid=dc!==''&&Number.isInteger(+dc)&&bonus!==undefined&&Number.isInteger(bonus)
 const stamp=[dc,skill,ability,bonus,mode,p.id].join('/'), [key,record]=last.split('|')
 return <div className="tool-use">
 <p>{parts}{gp!==null&&<> · <b>{gp} зм · {lb} фнт</b></>}</p>
 <strong>Занатар · {special}</strong>
 <Practical k={k}/>
 <p>Примеры задач. Выберите СЛ или введите свою. Характеристику и применимость навыка определяет мастер.</p>
 <div className="quick-links">{examples.split('|').map(s=>{const target=s.match(/ (\d+)$/)?.[1];return target?<button type="button" className="quiet-button" key={s} onClick={()=>{edit(target);resetApproval()}}>{s.replace(/ (\d+)$/,' · СЛ $1')}</button>:<span key={s}>{s}</span>})}</div>
 <div className="stat-grid"><label className="roll-field">Характеристика<select value={ability} onChange={e=>{assign(e.target.value as Ability);resetApproval()}}>{abilities.map(a=><option key={a}>{a}</option>)}</select></label>
 <label className="roll-field">Связанный навык<select value={skill} onChange={e=>{pick(e.target.value);resetApproval()}}><option value="">Только набор</option>{links.split(' ').map(s=>s.replaceAll('_',' ')).filter(Boolean).map(s=><option key={s}>{s}</option>)}</select></label>
 <label className="roll-field">СЛ<input type="number" value={dc} onChange={e=>{edit(e.target.value);resetApproval()}}/></label>
 <label className="roll-field">Весь бонус<input type="number" value={manual} placeholder={String(check.bonus??'Ввести вручную')} onChange={e=>override(e.target.value)}/></label></div>
 <small>{tools[k]} · {p.known.includes(k)?'владею':'владение не отмечено'} · {p.held.includes(k)?'при себе':'наличие не отмечено'}. <Link className="text-link" to="/profile">Мои владения</Link></small>
 <p>1к20 + модификатор ({ability}) + мастерство за применимое владение один раз, удвоенное при компетентности. При успехе задача выполнена. Цена неудачи зависит от ситуации.</p>
 <label className="checkbox-label"><input type="checkbox" checked={p.xge} onChange={()=>{patch({xge:!p.xge});allow(false)}}/>Включить сочетания навыков и инструментов Занатара</label>
 {p.xge&&(check.dual?<label className="checkbox-label"><input type="checkbox" checked={approved} onChange={()=>{allow(!approved);setRoute(false)}}/>Мастер разрешил преимущество по Занатару</label>:<small>Нужны оба владения и набор. Вместо преимущества мастер может дать дополнительную пользу.</small>)}
 {p.xge&&check.dual&&<small>Вместо преимущества мастер может дать дополнительную информацию или иную пользу при успехе.</small>}
 {navigator&&<div className="trade-note"><strong>Ваш персонаж может применить специализацию</strong>
 <p>Картограф-навигатор · M4C9. Только для маршрута по карте с навигационными инструментами. {hindrance?'Помеха → один к20.':'Один к20 → лучший из двух.'} Преимущество не складывается.</p>
 <button type="button" className="quiet-button" aria-pressed={route} onClick={()=>{setRoute(!route);allow(false)}}>{route?'Отменить преимущество':'Применить с разрешения мастера'}</button>
 <Link className="ref-link" to="/trades?trade=13">Проверить маршрут с записью в историю</Link></div>}
 <label className="checkbox-label"><input type="checkbox" checked={hindrance} onChange={()=>impede(!hindrance)}/>Есть помеха</label>
 {valid&&<small>{mode==='normal'?hindrance?'Преимущество и помеха отменяют друг друга · 1к20':'Обычная проверка · 1к20':mode==='advantage'?'Преимущество · лучший из двух к20':'Помеха · худший из двух к20'}</small>}
 {valid&&<div className="action-row"><button type="button" className="action-button" onClick={()=>{const r=rollD20(bonus,mode);tell(stamp+'|'+r.dice.join(' и ')+' → '+r.total+' · '+(r.total>=+dc?'Успех':'Неудача'))}}>Бросить · {chance(+dc,bonus,mode)}%</button>{key===stamp&&<strong>{record}</strong>}</div>}
 </div>
}
