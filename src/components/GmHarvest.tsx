import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {publicCreatures} from '../publicData/catalog';
import {applyHarvest,type HarvestResult} from '../features/engine';
import {useWorkspace} from '../storage/WorkspaceProvider';
import CampaignPicker from './CampaignPicker';
import type {Material} from '../types/catalog';

/** User-defined collection only. Never supplies substitute Hamund/Heliana parameters. */
export function gmLoot(monsterId:string,name:string,quantity:number,unit:string,approved:boolean,total?:number,dc?:number):HarvestResult{
 if(!publicCreatures.some(m=>m.id===monsterId)||!name.trim()||!Number.isFinite(quantity)||quantity<=0||!unit.trim()||!approved)throw Error('Укажите компонент, количество, единицу и подтвердите решение мастера');
 if((total===undefined)!==(dc===undefined)||[total,dc].some(n=>n!==undefined&&!Number.isFinite(n)))throw Error('Для проверки нужны оба значения: итог и СЛ');
 const success=dc===undefined||total!>=dc;
 const id='user-material:'+encodeURIComponent(name.trim().normalize('NFKC').toLocaleLowerCase('ru'));
 return {monsterId,monsterName:publicCreatures.find(m=>m.id===monsterId)!.name,outcome:success?'success':'failure',lines:success?[{materialId:id,materialName:name.trim(),quantity,unit:unit.trim(),ruleSetId:'gm-decision',sourceBookId:'user-created'}]:[],details:[{entryId:id,success,reason:'Состав и условия заданы мастером; это не книжная таблица разделки.'}]};
}
export default function GmHarvest(){
 const [params]=useSearchParams();const {state,selected,commit,saving}=useWorkspace();
 const [monster,setMonster]=useState(params.get('creature')??publicCreatures[0].id);
 const [name,setName]=useState('');const [quantity,setQuantity]=useState('');const [unit,setUnit]=useState('шт.');
 const [roll,setRoll]=useState('');const [dc,setDc]=useState('');const [approved,setApproved]=useState(false);const [error,setError]=useState('');
 const [id,setId]=useState(()=>crypto.randomUUID());const [result,setResult]=useState<HarvestResult>();
 const saved=state.campaigns.some(c=>c.history.some(h=>h.id===id));
 async function confirm(){if(!selected||!result)return;const material:Material={id:result.details[0].entryId,name:{ru:name.trim()},source:{bookId:'user-created'},origin:'user-created',category:'По решению мастера',harvestEntryIds:[],recipeIds:[]};await commit(current=>applyHarvest(current,selected.id,id,result,{materials:[material]},new Date().toISOString()));}
 return <section className="panel"><h2>Получение добычи · решение мастера</h2><p>В открытом справочнике нет защищённых книжных таблиц. Состав добычи, количество и необходимость проверки задаёт мастер. Такие материалы не считаются ингредиентами Кибблза автоматически.</p><CampaignPicker/>
 <form onSubmit={e=>{e.preventDefault();try{setResult(gmLoot(monster,name,Number(quantity),unit,approved,roll===''?undefined:Number(roll),dc===''?undefined:Number(dc)));setError('');}catch(error){setResult(undefined);setError(String(error));}}} onChange={()=>setResult(undefined)}>
 <label className="roll-field">Существо<select value={monster} disabled={saved} onChange={e=>setMonster(e.target.value)}>{publicCreatures.map(m=><option key={m.id} value={m.id}>{m.name} ({m.englishName})</option>)}</select></label>
 <label className="roll-field">Компонент по решению мастера<input required value={name} disabled={saved} onChange={e=>setName(e.target.value)}/></label>
 <label className="roll-field">Количество<input required type="number" min="0.001" step="any" value={quantity} disabled={saved} onChange={e=>setQuantity(e.target.value)}/></label>
 <label className="roll-field">Единица измерения<input required value={unit} disabled={saved} onChange={e=>setUnit(e.target.value)}/></label>
 <details><summary>Проверка, если её назначил мастер</summary><label className="roll-field">Итог проверки<input type="number" value={roll} disabled={saved} onChange={e=>setRoll(e.target.value)}/></label><label className="roll-field">СЛ мастера<input type="number" value={dc} disabled={saved} onChange={e=>setDc(e.target.value)}/></label></details>
 <label className="checkbox-label"><input type="checkbox" checked={approved} disabled={saved} onChange={e=>setApproved(e.target.checked)}/>Мастер подтвердил состав добычи и условия</label>
 <button className="action-button" disabled={!selected||saved||saving}>Рассчитать добычу</button></form>
 {error&&<p role="alert">{error}</p>}{result&&<div className="result-box"><p role="status">{saved?'Добыча и история сохранены':result.outcome==='success'?`К получению: ${quantity} ${unit} · ${name}`:'Проверка не пройдена, добыча не начисляется'}</p><button className="action-button" disabled={saved||saving} onClick={()=>void confirm()}>{saved?'Операция уже сохранена':'Подтвердить результат'}</button></div>}
 <button className="quiet-button" onClick={()=>{setId(crypto.randomUUID());setResult(undefined);setError('');}}>Новая встреча / отменить расчёт</button><Link className="text-link" to="/inventory">Запасы и история →</Link>
 </section>;
}
