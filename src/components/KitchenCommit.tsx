import {useTrades} from '../player/artisans';
import {approval,packedLife,eligible} from '../player/perks';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {confirmMeal,ingredientStock,previewMeal,type Attempt} from '../player/kitchenOperation';
import {kPlan,type KMeal} from '../player/kibblesMeals';
import {isSystemEnabled} from '../features/gameSystems';

export default function KitchenCommit({dish,sweet,mode,values,names,reset}:{reset:()=>void;dish:KMeal;sweet:boolean;mode:string;values:number[];names:Map<string,{name:string}>}){
 const {selected:c,loading,saving,commit,previewOnly}=useWorkspace();
 const [id,renew]=useState(()=>crypto.randomUUID());
 const [picks,pick]=useState<Record<number,string>>({});
 const [heat,fire]=useState(false),[verified,verify]=useState(false),[stop,interrupt]=useState(false);
 const {prefs:p,revision,current}=useTrades();
 const scope=JSON.stringify([revision,dish.id,sweet,mode,c?.id]);
 const [packed,pack]=useState('');
 const permission=approval(p);
 const allow=eligible(permission,9,'cook')&&[5,10].includes(dish.output);
 const [review,setReview]=useState<Attempt>();
 if(!c||loading||previewOnly)return <p>Для списания выберите <Link className="text-link" to="/campaigns">кампанию</Link>. Справочный расчёт доступен без неё.</p>;
 if(!isSystemEnabled(c,'kibbles'))return <p>Для этой кампании Кибблз выключен.</p>;
 const saved=c.history.find(o=>o.id===id);
 if(saved)return <div role="status"><p>{saved.summary}</p><Link className="text-link" to="/inventory">Открыть запасы и историю</Link> · <button type="button" className="quiet-button" onClick={()=>{setReview(undefined);pack('');pick({});fire(false);verify(false);interrupt(false);reset();renew(crypto.randomUUID())}}>Новая партия</button></div>;
 const {slots,dc}=kPlan(dish,c.entries,sweet);
 const fresh=slots.some(s=>s.condition||s.ids.some(x=>/meat|fresh-ingredients/.test(x)));
 const chosen=slots.map((s,i)=>picks[i]??s.ids.find(x=>(ingredientStock(c,x)?.quantity??0)>=s.qty)??'');
 const canStop=mode==='progress'&&values.length>0&&values[values.length-1]<dc&&values.slice(-3).filter(v=>v<dc).length<3&&values.filter(v=>v>=dc).length<dish.checks;
 const attempt:Attempt={preserve:allow&&packed===scope?permission:undefined,dishId:dish.id,sweet,chosen,mode:mode as Attempt['mode'],totals:values,heat,verified,stop:canStop&&stop};
 let result,problem;
 try{result=previewMeal(c,attempt)}catch(e){problem=(e as Error).message}
 const ready=result&&review&&JSON.stringify(review)===JSON.stringify(attempt);
 return <details className="panel"><summary>Приготовить из запасов · {c.name}</summary>
 <p>Списываются только общие запасы выбранной кампании. Ручной список и личные запасы персонажей не затрагиваются.</p>
 <fieldset className="stack" disabled={saving||!!ready}>
 {slots.map((s,i)=><label className="roll-field" key={i}>{s.label??names.get(s.ids[0])?.name} × {s.qty}
 <select value={chosen[i]} onChange={e=>pick({...picks,[i]:e.target.value})}><option value="">Выберите из запасов</option>
 {s.ids.map(id=>{const held=ingredientStock(c,id)?.quantity??0;return <option key={id} value={id} disabled={held<s.qty}>{names.get(id)?.name??'Материал'} · есть {held}</option>})}</select>{s.condition}</label>)}
 <label className="checkbox-label"><input type="checkbox" checked={heat} onChange={e=>fire(e.target.checked)}/>Готовлю с нагревом за один подход</label>
 {fresh&&<label className="checkbox-label"><input type="checkbox" checked={verified} onChange={e=>verify(e.target.checked)}/>Свежесть и свойства донора подтверждены</label>}
 {allow&&<div className="trade-note"><strong>Ваш персонаж может применить специализацию</strong>
 <p>Полевой повар · M4C9. Хранение · {packedLife(dish.output,permission)}. Прибавка {dish.output===5?'12 ч':'½ месяца'} без изменения времени, состава и проверок.</p>
 <button type="button" className="quiet-button" aria-pressed={packed===scope} onClick={()=>pack(packed===scope?'':scope)}>{packed===scope?'Отменить консервацию':'Законсервировать с разрешения мастера'}</button></div>}
 {canStop&&<label className="checkbox-label"><input type="checkbox" checked={stop} onChange={e=>interrupt(e.target.checked)}/>Прервать после неудачи и потерять сырьё</label>}
 </fieldset>
 {problem&&<p>{problem}</p>}
 {result&&!ready&&<button type="button" className="action-button" onClick={()=>setReview(attempt)}>Проверить списание</button>}
 {result&&ready&&<><strong>{result.success?'Успех':'Провал · блюдо не получится'}</strong>
 <ul>{result.changes.map(l=><li key={l.materialId}>{l.quantity>0?'+':''}{l.quantity} · {l.materialName}</li>)}</ul>
 <div className="action-row"><button type="button" className="quiet-button" disabled={saving} onClick={()=>{setReview(undefined);pack('')}}>Отмена</button>
 <button type="button" className="action-button" disabled={saving} onClick={()=>void commit(state=>{current();return confirmMeal(state,c.id,id,attempt,new Date().toISOString())})}>Подтвердить списание</button></div></>}
 </details>;
}
