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

export function HarvestSession({donor,source,children}:{donor:string;source:string;children:ReactNode}){
 const outer=useWorkspace();
 const [guest,setGuest]=useState(()=>createCampaign(emptyWorkspace(),'preview','Временный расчёт'));
 const current=useRef(guest);
 const [error,setError]=useState('');
 const selected=outer.selected??guest.campaigns[0];
 const [body,setBody]=useState(()=>selected.history.find(h=>h.harvestBody?.donor===donor)?.harvestBody?.body??crypto.randomUUID());
 const [override,allow]=useState(false);
 const results=selected.history.filter(h=>h.harvestBody?.body===body);
 if(outer.loading)return <p>Загрузка запасов…</p>;
 const context:typeof outer=outer.selected?outer:{...outer,previewOnly:true,state:guest,selected,error,replace:async()=>false,
  commit:async update=>{
   try{current.current=update(current.current);setGuest(current.current);setError('');return true}
   catch(e){setError(e instanceof Error?e.message:'Ошибка расчёта');return false}
  }};
 return <WorkspaceContext.Provider value={context}>
 <section className="panel stack">
 <h2>Разделка · {selected.name}</h2>
 {!outer.selected&&<p>Без кампании добыча останется только до закрытия карточки.</p>}
 <small>Домашнее правило · одно тело — одна система. По Кибблзу можно сочетать обычную и экзотическую разделку с помехой на вторую проверку.</small>
 {results.map(h=><div key={h.id}><strong>{h.summary}</strong><SendLoot operation={h} source={h.harvestBody?.system==="kibbles"?"kibbles-ru":h.harvestBody?.system==="heliana"?"heliana-en-v2":source}/>{h.changes.map((c,i)=><div key={i}>{c.materialName||'Компонент'} · {c.quantity} {c.unit}</div>)}</div>)}
 {!!results.length&&<label><input type="checkbox" checked={override} onChange={e=>allow(e.target.checked)}/> Мастер разрешает дополнительную систему для этого тела</label>}
 <button type="button" className="quiet-button" disabled={outer.saving} onClick={()=>{setBody(crypto.randomUUID());allow(false);setError('')}}>Следующее тело</button>
 {context.error&&<p role="alert">{context.error}</p>}
 </section>
 <Session.Provider value={{donor,body,...(override?{override:true}:{})}}><Fragment key={body}>{children}</Fragment></Session.Provider>
 </WorkspaceContext.Provider>;
}
