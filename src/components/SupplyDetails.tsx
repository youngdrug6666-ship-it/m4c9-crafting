import {useContext,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {WorkspaceContext} from '../storage/WorkspaceProvider';
import {activities,localFinds} from '../player/foraging';
import {kibblesBiomes,ubiquitousMaterials} from '../rulesets/kibblesGathering';
import {expeditionChecks,marketSource} from '../encyclopedia/kibblesAcquisition';
import {referenceMaterialPrice} from '../encyclopedia/materials';
import {substitutionIndex} from '../player/finderCompatibility';
import {rulesBySource} from '../player/recipeReadiness';
import type {PlayerRecord} from '../player/catalog';

const areas=new Map<string,ReturnType<typeof localFinds>>();
function findWays(id:string){
 return kibblesBiomes.flatMap(b=>{
  if(!areas.has(b))areas.set(b,localFinds(b));
  const drops=areas.get(b)!.find(x=>x.id===id);
  return activities.flatMap(kind=>{
   const way=drops?.ways.find(w=>w.kind===kind);
   return way?[{b,kind,dc:way.dc}]:[]
  })
 })
}
export default function SupplyDetails({material:m,records}:{material:PlayerRecord;records:readonly PlayerRecord[]}){
 const [open,expand]=useState(false)
 const ctx=useContext(WorkspaceContext),c=ctx?.previewOnly?undefined:ctx?.selected;
 const held=c?.entries.filter(x=>x.materialId===m.id&&x.sourceBookId===m.source&&x.ruleSetId===(rulesBySource[m.source]??'heliana'));
 const market=m.source==='kibbles-ru'?marketSource(m.id,m.name):undefined;
 const ways=useMemo(()=>open&&m.source==='kibbles-ru'?findWays(m.id):[],[open,m]);
 const alternatives=useMemo(()=>open&&c&&m.source==='heliana-en-v2'?substitutionIndex(records)(c.entries).filter(x=>x.target.id===m.id):[],[open,m,c,records]);
 return <details className="supply-details" onToggle={e=>expand(e.currentTarget.open)}>
 <summary>{held?.length?'Есть в запасах':'Где взять'} · варианты</summary>
 {open&&<div>{c&&<p>{c.name} · {held?.length?held.map(x=>x.quantity+' '+x.unit+(x.instance?' ('+x.instance.charges+' зар.)':'')).join(', '):'в общих запасах нет'}</p>}
 {m.componentGuide?.summary&&<p>{m.componentGuide.summary}</p>}
 {activities.map(k=>{
 const local=ways.filter(w=>w.kind===k);
 return local.length?<div key={k}><p>{expeditionChecks[k]}</p><div className="quick-links">{local.map(({b,dc})=><Link key={b} to={'/foraging?'+new URLSearchParams({biome:b,kind:k,material:m.id})}>{b} · СЛ {dc}</Link>)}</div></div>:null})}
 {m.source==='kibbles-ru'&&ubiquitousMaterials.some(x=>x.id===m.id)&&<Link className="text-link" to={'/harvest?source=kibbles&method=gather&mode=ubiquitous&material='+encodeURIComponent(m.id)}>Повсеместный сбор · СЛ 8</Link>}
 <p>{market?'Покупка · '+market.price+(market.sufficient?'':' · сверить требования'):referenceMaterialPrice(m.id)?'Оценка · '+referenceMaterialPrice(m.id)+'. Доступность у продавца уточните у мастера.':'Продажу уточните у мастера.'}</p>
 {!!m.baseFormulas?.length&&<Link className="text-link" to={'/materials?method=manufacture&entry='+encodeURIComponent(m.id)}>Изготовить основу</Link>}
 {alternatives.length?alternatives.map(x=><p key={x.original.id}>{x.original.name} · {x.reason??'только с разрешения мастера, отдельно в подборе'}</p>):<small>Между книгами автоматической замены нет.</small>}
 </div>}</details>
}
