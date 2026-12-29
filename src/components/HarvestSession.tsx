import CopyLoot from './CopyLoot';
import {lootRow} from '../player/lootText';
import type {PlayerRecord} from '../player/catalog';
import {playerSourceName} from '../player/catalog';
import {findMaterialProperties} from '../encyclopedia/materials';
import SendLoot from './SendLoot';
import {createContext,useContext,useRef,useState,Fragment,type ReactNode} from 'react';
import {WorkspaceContext,useWorkspace} from '../storage/WorkspaceProvider';
import {recordBody} from '../features/harvestBody';
import {createCampaign,emptyWorkspace} from '../features/engine';
import {isSystemEnabled,type GameSystem} from '../features/gameSystems';

const Session=createContext<{body:string;donor:string;override?:true}|null>(null);
export function HarvestChannel({system,children}:{system:GameSystem;children:ReactNode}){
 const outer=useWorkspace(), stamp=useContext(Session);
 if(!stamp||!outer.selected)return null;
 if(!isSystemEnabled(outer.selected,system))return <p>Система отключена в кампании.</p>;
 const other=outer.selected.history.find(h=>h.harvestBody?.body===stamp.body&&h.harvestBody.system!==system)?.harvestBody;
 if(other)return <p role="status">Это тело уже обработано по правилам {other.system==='hamund'?'Хамунда':other.system==='heliana'?'Хелианы':'Кибблза'}. Для другой туши выберите новое тело ниже.</p>;
 const id=outer.selected.id;
 return <WorkspaceContext.Provider value={{...outer,commit:update=>outer.commit(current=>{
  if(current.selectedCampaignId!==id)throw Error('Кампания изменилась');
  return recordBody(current,update(current),id,{...stamp,system});
 })}}>{children}</WorkspaceContext.Provider>;
}

export function HarvestSession({entry,records,children}:{entry:PlayerRecord;records:PlayerRecord[];children:ReactNode}){
 const donor=entry.id;
 const outer=useWorkspace();
 const [guest,setGuest]=useState(()=>createCampaign(emptyWorkspace(),'preview','Временный расчёт'));
 const current=useRef(guest);
 const [error,setError]=useState('');
 const selected=outer.selected??guest.campaigns[0];
 const [bodies,setBodies]=useState(()=>[selected.history.find(h=>h.harvestBody?.donor===donor)?.harvestBody?.body??crypto.randomUUID()]);
 const [active,select]=useState(0),[amount,setAmount]=useState('1');
 const body=bodies[active];
 const choose=(n:number)=>{select(n);setError('');outer.dismissError()};

 const used=new Set(selected.history.map(h=>h.harvestBody?.body));
 const next=bodies.findIndex((id,i)=>i!==active&&!used.has(id));
 const results=selected.history.filter(h=>h.harvestBody?.body===body);
 if(outer.loading)return <p>Загрузка запасов…</p>;
 const context:typeof outer=outer.selected?outer:{...outer,previewOnly:true,state:guest,selected,error,replace:async()=>false,
  commit:async update=>{
   try{current.current=update(current.current);setGuest(current.current);setError('');return true}
   catch(e){setError(e instanceof Error?e.message:'Ошибка расчёта');return false}
  }};
 return <WorkspaceContext.Provider value={context}>
 <Session.Provider value={{donor,body}}><Fragment key={body}>{children}</Fragment></Session.Provider>
 <section className="harvest-controls">
 <details><summary>{outer.selected?selected.name:'Без кампании'} · правила учёта</summary>
 {!outer.selected&&<p>Без кампании добыча останется только до закрытия карточки.</p>}
 <small>Домашнее правило · одно тело — одна система. По Кибблзу можно сочетать обычную и экзотическую разделку с помехой на вторую проверку.</small></details>
 <details><summary>Несколько тел{bodies.length>1?' · обработано '+bodies.filter(id=>used.has(id)).length+' из '+bodies.length:''}</summary>
 <p>Каждое тело получает отдельные проверки. Для общей проверки Хамунда используйте групповую разделку.</p>
 <div className="action-row">
 <label className="roll-field">Количество тел<input type="number" min={bodies.length} max={500} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
 <button type="button" className="quiet-button" disabled={outer.saving||!Number.isInteger(+amount)||+amount<=bodies.length||+amount>500} onClick={()=>setBodies([...bodies,...Array.from({length:+amount-bodies.length},()=>crypto.randomUUID())])}>Добавить до указанного числа</button>
 </div></details>
 {bodies.length>1&&<label className="roll-field">Тело<select value={active} disabled={outer.saving} onChange={e=>choose(+e.target.value)}>
 {bodies.map((id,i)=><option key={id} value={i}>{i+1}{used.has(id)?' · обработано':''}</option>)}
 </select></label>}
 {results.map(h=>{
  const source=h.harvestBody?.system==='kibbles'?'kibbles-ru':h.harvestBody?.system==='heliana'?'heliana-en-v2':entry.source;
  const origin=playerSourceName(source)+' · '+entry.name;
  const rows=h.changes.map(c=>{
   const m=records.find(r=>r.section==='materials'&&r.source===source&&r.id===c.materialId);
   return {...lootRow(m,c,origin),summary:findMaterialProperties(c.materialId)?.summary};
  });
  const copied=rows.filter(c=>c.quantity>0).map(c=>c.copied).join('\n');
  return <div key={h.id} className="stack">
   <strong>{origin}{h.summary===entry.name?'':' · '+(h.summary.startsWith(entry.name+' · ')?h.summary.slice(entry.name.length+3):h.summary)}</strong>
   {rows.map((c,i)=><div key={i}>{c.text}{c.info&&<small> · {c.info}</small>}{c.summary&&<details><summary>Свойства</summary>{c.summary}</details>}</div>)}
   {copied&&<div className="action-row"><CopyLoot text={copied} label="Скопировать игроку"/><SendLoot operation={h} source={source}/></div>}
  </div>;
 })}
 {(bodies.length>1||results.length>0)&&<button type="button" className="quiet-button" disabled={outer.saving} onClick={()=>{if(next!==-1){choose(next);return}setBodies([...bodies,crypto.randomUUID()]);setAmount(String(bodies.length+1));choose(bodies.length)}}>{next===-1?'Разделать ещё одно такое существо':'Начать разделку нового тела'}</button>}
 {context.error&&<p role="alert">{context.error}</p>}
 </section>
 </WorkspaceContext.Provider>;
}
