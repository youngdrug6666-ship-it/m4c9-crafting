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
 const [active,select]=useState(0),[amount,setAmount]=useState('1'),[message,notify]=useState('');
 const body=bodies[active];
 const choose=(n:number)=>{select(n);allow(false);notify('');setError('');outer.dismissError()};
 const [override,allow]=useState(false);
 const results=selected.history.filter(h=>h.harvestBody?.body===body);
 if(outer.loading)return <p>Загрузка запасов…</p>;
 const context:typeof outer=outer.selected?outer:{...outer,previewOnly:true,state:guest,selected,error,replace:async()=>false,
  commit:async update=>{
   try{current.current=update(current.current);setGuest(current.current);setError('');return true}
   catch(e){setError(e instanceof Error?e.message:'Ошибка расчёта');return false}
  }};
 return <WorkspaceContext.Provider value={context}>
 <Session.Provider value={{donor,body,...(override?{override:true}:{})}}><Fragment key={body}>{children}</Fragment></Session.Provider>
 <section className="harvest-controls">
 <details><summary>{outer.selected?selected.name:'Без кампании'} · правила учёта</summary>
 {!outer.selected&&<p>Без кампании добыча останется только до закрытия карточки.</p>}
 <small>Домашнее правило · одно тело — одна система. По Кибблзу можно сочетать обычную и экзотическую разделку с помехой на вторую проверку.</small></details>
 <details><summary>Несколько тел{bodies.length>1?' · '+(active+1)+' из '+bodies.length:''}</summary>
 <p>Каждое тело получает отдельные проверки. Для общей проверки Хамунда используйте групповую разделку.</p>
 <div className="action-row">
 <label className="roll-field">Количество тел<input type="number" min={bodies.length} max={500} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
 <button type="button" className="quiet-button" disabled={outer.saving||!Number.isInteger(+amount)||+amount<=bodies.length||+amount>500} onClick={()=>setBodies([...bodies,...Array.from({length:+amount-bodies.length},()=>crypto.randomUUID())])}>Добавить до указанного числа</button>
 </div></details>
 {bodies.length>1&&<label className="roll-field">Тело<select value={active} disabled={outer.saving} onChange={e=>choose(+e.target.value)}>
 {bodies.map((id,i)=><option key={id} value={i}>{i+1}{selected.history.some(h=>h.harvestBody?.body===id)?' · обработано':''}</option>)}
 </select></label>}
 {results.map(h=>{
  const source=h.harvestBody?.system==='kibbles'?'kibbles-ru':h.harvestBody?.system==='heliana'?'heliana-en-v2':entry.source;
  const origin=playerSourceName(source)+' · '+entry.name;
  const rows=h.changes.map(c=>{
   const m=records.find(r=>r.section==='materials'&&r.source===source&&r.id===c.materialId);
   const sac=c.instance?.helianaBreathSac;
   const protection=(tag?:string)=>tag==='immune'?'иммунитет':tag==='resistant'?'сопротивление':undefined;
   const info=[m?.harvest?.price,m?.harvest?.weight,sac&&protection(sac.fireProtection)&&'огонь · '+protection(sac.fireProtection),sac&&protection(sac.coldProtection)&&'холод · '+protection(sac.coldProtection),c.instance?.charges?'зарядов '+c.instance.charges:undefined].filter(Boolean).join(' · ');
   return {quantity:c.quantity,text:(m?.displayName||c.materialName||m?.name||'Компонент')+' × '+c.quantity+' '+c.unit,info,summary:findMaterialProperties(c.materialId)?.summary};
  });
  const copied=rows.filter(c=>c.quantity>0).map(c=>c.text+' ['+origin+(c.info?' · '+c.info:'')+']').join('\n');
  return <div key={h.id} className="stack">
   <strong>{origin} · {h.summary}</strong>
   {rows.map((c,i)=><div key={i}>{c.text}{c.info&&<small> · {c.info}</small>}{c.summary&&<details><summary>Свойства</summary>{c.summary}</details>}</div>)}
   {copied&&<div className="action-row"><button type="button" className="quiet-button" onClick={async()=>{
    try{await navigator.clipboard.writeText(copied);notify('Добыча скопирована')}catch{notify(copied)}
   }}>Скопировать игроку</button><SendLoot operation={h} source={source}/></div>}
  </div>;
 })}
 {message&&<p role="status" style={{whiteSpace:'pre-line'}}>{message}</p>}
 {!!results.length&&<label><input type="checkbox" checked={override} onChange={e=>allow(e.target.checked)}/> Мастер разрешает дополнительную систему для этого тела</label>}
 {bodies.length>1&&<button type="button" className="quiet-button" disabled={outer.saving} onClick={()=>{if(active+1===bodies.length){setBodies([...bodies,crypto.randomUUID()]);setAmount(String(bodies.length+1))}choose(active+1)}}>{active+1===bodies.length?'Добавить тело':'Следующее тело'}</button>}
 {context.error&&<p role="alert">{context.error}</p>}
 </section>
 </WorkspaceContext.Provider>;
}
