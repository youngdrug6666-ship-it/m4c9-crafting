import {helianaCheckLabel as skillLabel} from '../data/helianaLabels';
import CopyLoot from './CopyLoot';
import {helianaHarvestSuppliesGp} from '../rulesets/helianaHarvesting';
import {useRef} from 'react';
import CheckRoll from './CheckRoll';
import {lootRow} from '../player/lootText';
import SendLoot from './SendLoot';
import {useEffect,useState} from 'react';
import {availableHelianaHarvestText} from '../publicData/library';
import {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';

import {emptyWorkspace,createCampaign} from '../features/engine';
import {helianaHarvestProcedure,helianaHasExtraplanarRecall,resolveHelianaHarvest} from '../rulesets/helianaHarvesting';
import {confirmHelianaTypeHarvest,helianaEssenceRow} from '../rulesets/helianaHarvestInventory';
import {anatomyStatus,anatomyLabels} from '../encyclopedia/anatomyStatus';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {playerSourceName,type PlayerRecord} from '../player/catalog';
import type {OperationRecord} from '../types/catalog';
import {playerText} from '../player/text';

type Rows=ReturnType<typeof parseHelianaTypeHarvest>;
type Attempt=Parameters<typeof confirmHelianaTypeHarvest>[3];
type Props={selectPart:React.MutableRefObject<((id:string)=>void)|null>;donor:PlayerRecord;records:PlayerRecord[];type:Attempt['creatureType'];size:Attempt['size'];challenge?:number};
type Result={harvested:boolean[];attempt:Attempt;operation:OperationRecord;timestamp:string};
export default function QuickHeliana(props:Props){
 const [rows,setRows]=useState<Rows>();
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  availableHelianaHarvestText().then(text=>{
   if(!text)throw Error();
   if(active)setRows(parseHelianaTypeHarvest(text));
  }).catch(()=>{if(active)setError('Не удалось открыть таблицу компонентов.')});
  return()=>{active=false};
 },[]);
 return rows?<Calculator {...props} rows={rows}/>:<p>{error||'Открываем таблицу…'}</p>;
}
function Calculator({selectPart,donor,records,type,size,challenge,rows}:Props&{rows:Rows}){
 const {selected,commit,saving,error,previewOnly}=useWorkspace();
 const [quantity,setQuantity]=useState('1');
 const [plan,setPlan]=useState<string[]>([]),[choice,setChoice]=useState('');
 const [solo,setSolo]=useState(false),[context,setContext]=useState('');
 const [body]=useState(()=>crypto.randomUUID());
 const [result,setResult]=useState<Result>(),[notice,setNotice]=useState('');
 const procedure=helianaHarvestProcedure(type,size,solo);
 const planar=type==='celestial'||type==='fiend';
 const dust=helianaHasExtraplanarRecall(type,context==='home',context==='circle');
 const essence=challenge===undefined||dust?null:helianaEssenceRow(challenge);
 const cards=new Map(records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2').map(r=>[r.id,r]));
 const options=rows.filter(r=>r.creatureType===type&&(!dust||r.name==='pouch of dust')).flatMap(row=>{
  const card=cards.get(row.materialId);
  const info=card&&anatomyStatus(donor,card);
  return card&&info&&info.status!=='excluded'?[{...row,label:card.name+' · '+anatomyLabels[info.status],rank:Object.keys(anatomyLabels).indexOf(info.status)}]:[];
 }).sort((a,b)=>a.rank-b.rank);
 const list=[...options,...(essence?[{...essence,label:cards.get(essence.materialId)?.name??'Эссенция'}]:[])];
 const parts=plan.map(id=>list.find(r=>r.materialId===id)!);
 useEffect(()=>{
  selectPart.current=(id:string)=>{
   setResult(undefined);setChoice(id);setQuantity('1');
   if(!list.some(r=>r.materialId===id)){setNotice('Для этих условий гибели часть недоступна.');return}
   if(planar&&!context){setNotice('Сначала укажите место гибели и проверьте, остались ли части.');return}
   if(plan.includes(id)){setNotice('Эта часть уже в очереди. Если у существа несколько таких частей, укажите дополнительное количество.');return}
   setPlan([...plan,id]);setNotice('Добавлена одна единица. Поставьте нужный компонент первым.');
  };
  return ()=>{selectPart.current=null};
 },[list,selectPart,plan,planar,context]);
 const current=list.find(r=>r.materialId===choice);
 const already=selected?.history.some(h=>h.id===body);
 const consequences=result?.operation.summary.slice(donor.name.length).replace(/^ · /,'').replace(/heliana:[a-z-]+:[a-z-]+/g,id=>cards.get(id)?.name??'компонент');
 const loot=result?.operation.changes.filter(line=>line.quantity>0).map(line=>lootRow(cards.get(line.materialId),line,playerSourceName('heliana-en-v2')+' · '+donor.name).copied).join('\n');
 const applyRoll=(field:string,total:string)=>{
  const input=rollForm.current?.elements.namedItem(field);
  if(input instanceof HTMLInputElement){input.value=total;reset()}
 };
 const rollForm=useRef<HTMLFormElement>(null);
 const reset=()=>{setNotice('');setResult(undefined)};
 let threshold=0;
 return <section className="quick-heliana">
 <form ref={rollForm} key={body} onChange={reset} onSubmit={e=>{
  e.preventDefault();reset();
  const data=new FormData(e.currentTarget);
  const value=(key:string)=>Number(data.get(key));
  const attempt:Attempt={creatureName:donor.name,creatureType:type,size,challenge,
   orderedMaterialIds:plan,assessment:value('assessment'),carving:value('carving'),
   interrupted:data.has('interrupted'),secondsAfterDeath:value('elapsed'),diedWhileSoulbound:data.has('soul'),
   diedOnHomePlane:context==='home',diedInMagicCircle:context==='circle',
   helpers:Array.from({length:procedure.helpers},(_,i)=>({proficiencyBonus:value('bonus'+i),proficient:data.has('trained'+i)})).filter(h=>h.proficiencyBonus>0),
   naturalRolls:data.get('die1')&&data.get('die2')?{assessment:value('die1'),carving:value('die2')}:undefined,
   fireProtection:(data.get('fireProtection')??undefined) as Attempt['fireProtection'],
   coldProtection:(data.get('coldProtection')??undefined) as Attempt['coldProtection'],
   creatureHasAdditionalAttackDamage:data.has('damage')};
  try{
   if(data.has('damage')&&!data.get('die1'))throw Error('Для особого урона укажите оба натуральных броска.');
   if(!!data.get('die1')!==!!data.get('die2'))throw Error('Укажите оба натуральных броска.');
   const timestamp=new Date().toISOString();
   const preview=confirmHelianaTypeHarvest(createCampaign(emptyWorkspace(),'preview','Расчёт'), 'preview',body,attempt,rows,timestamp);
   const roll=resolveHelianaHarvest({...attempt,components:parts});
   setResult({harvested:roll.rows.map(r=>r.harvested),attempt,operation:preview.campaigns[0].history[0],timestamp});
   setNotice('Итог '+roll.total+' · '+(roll.degraded?'Компоненты испорчены':roll.rows.filter(r=>r.harvested).length+' из '+roll.rows.length+' получено'));
  }catch(err){setNotice(playerText((err as Error).message))}
 }}>
 {planar&&<label>Место гибели<select required value={context} onChange={e=>{setContext(e.target.value);setPlan([]);setChoice('')}}>
 <option value="">Укажите условие</option><option value="home">Родной план</option><option value="circle">В магическом круге</option><option value="away">Чужой план без круга · только пыль</option></select></label>}
 {plan.includes('heliana:dragon:breath-sac')&&<fieldset><legend>Свойства донора дыхательного мешка</legend>
 {(['fireProtection','coldProtection'] as const).map(tag=><label key={tag}>{tag==='fireProtection'?'Огонь':'Холод'}
 <select name={tag}><option value="unknown">Неизвестно</option><option value="none">Нет защиты</option><option value="resistant">Сопротивление</option><option value="immune">Иммунитет</option></select></label>)}
 <small>Учитывается при подборе зачарований. Укажите только подтверждённые свойства дракона.</small></fieldset>}
 <label>Часть или эссенция<select value={choice} onChange={e=>setChoice(e.target.value)}>
 <option value="">Выберите компонент</option>
 {list.map(r=><option key={r.materialId} value={r.materialId}>{r.label} · +{r.componentDc}</option>)}</select></label>
  {current&&<small>{current.label} · СЛ {current.componentDc}</small>}
 {current&&cards.get(choice)?.componentGuide?.hazard&&<p className="reference-hold">{cards.get(choice)?.componentGuide?.hazard}</p>}
 <div className="queue-tools">
 {current&&choice!==essence?.materialId&&<label>Количество<input type="number" min={1} max={99} value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>}
 <button type="button" className="quiet-button" disabled={!current||(choice===essence?.materialId?plan.includes(choice):!Number.isInteger(+quantity)||+quantity<1||+quantity>99)} onClick={()=>{reset();setPlan([...plan,...Array(choice===essence?.materialId?1:+quantity).fill(choice)]);setQuantity('1')}}>{plan.includes(choice)&&choice!==essence?.materialId?'Добавить ещё':'Добавить в очередь'}</button></div>
 {!!parts.length&&<div className="quick-part queue-caption"><span>Компонент</span><span>СЛ</span><span title="СЛ всех единиц до этой включительно. При сумме проверок 35 доступны пороги до 35.">Общая СЛ</span><span>Порядок</span></div>}
 {parts.map((p,i)=>{
  threshold+=p.componentDc;
  return <div className="quick-part" key={i}><span>{i+1}. {cards.get(p.materialId)?.name}{result&&<small className={result.harvested[i]?'obtained':'missing'}>{result.harvested[i]?' · добыто':' · не добыто'}</small>}</span><span>Часть +{p.componentDc}</span><strong>Сумма СЛ {threshold}</strong><div>
  <button type="button" className="quiet-button" disabled={!i} aria-label="Поднять выше" onClick={()=>{reset();const next=[...plan];[next[i-1],next[i]]=[next[i],next[i-1]];setPlan(next)}}>↑</button>
  <button type="button" className="quiet-button" aria-label={'Убрать '+(i+1)} onClick={()=>{reset();setPlan(plan.filter((_,j)=>i!==j))}}>×</button></div></div>;
 })}
 {!!parts.length&&<small>Если применять расходники и начать все части, потребуется {helianaHarvestSuppliesGp(parts.map(p=>({componentDc:p.componentDc,started:true})))} зм. Быстрый расчёт ничего не списывает.</small>}
 <label><input type="checkbox" checked={solo} onChange={e=>setSolo(e.target.checked)}/> Один персонаж выполняет обе проверки</label>
 {solo&&<p>Обе проверки с помехой. Введите уже рассчитанные итоги.</p>}
 <label>Оценка · Интеллект<input type="number" name="assessment" required/></label><CheckRoll ability="Интеллект" skill={skillLabel(procedure.assessment.skill)} key={"assess"+solo} defaultDisadvantage={solo} onRoll={n=>applyRoll('assessment',n)}/>
 <label>Извлечение · {procedure.carving.allowsSpellcastingAbility?'Ловкость или заклинательная характеристика':'Ловкость'}<input type="number" name="carving" required/></label><CheckRoll ability="Ловкость" skill={skillLabel(procedure.carving.skill)} key={"carve"+solo} defaultDisadvantage={solo} onRoll={n=>applyRoll('carving',n)}/>
 <label>Секунд от гибели до начала<input type="number" min="0" name="elapsed" defaultValue="0" required/></label>
 <details><summary>Помощники и особые условия</summary>
 {Array.from({length:procedure.helpers},(_,i)=><div key={i}><label>Помощник {i+1} · бонус мастерства<input type="number" name={'bonus'+i} min="0"/></label>
 <label><input type="checkbox" name={'trained'+i}/> Владеет навыком</label></div>)}
 <label><input type="checkbox" name="interrupted"/> Разделка прервана</label>
 <label><input type="checkbox" name="soul"/> При гибели душа была связана</label>
 <label><input type="checkbox" name="damage"/> Есть дополнительный урон атаки</label>
 <label>Оценка · на к20<input type="number" min="1" max="20" name="die1"/></label>
 <label>Извлечение · на к20<input type="number" min="1" max="20" name="die2"/></label>
 </details>
 <label><input key={JSON.stringify(plan)} type="checkbox" required/> Проверены анатомия, количество и сохранность частей</label>
 <small>Для повреждённых тел, мифической формы, дополнительных находок и учёта расходников используйте полную форму.</small>
 <button className="action-button" disabled={!plan.length}>Рассчитать добычу</button>
 </form>
 <p role="status">{notice}</p>
 {result&&<div className="stack">
 {consequences&&<p className="reference-hold">{playerText(consequences)}</p>}
 {loot&&<><SendLoot operation={result.operation} source="heliana-en-v2"/><div style={{whiteSpace:'pre-line'}}>{loot}</div>
 <CopyLoot key={loot} text={loot} label="Скопировать добычу"/></>}
 {selected&&<button className="action-button" disabled={saving||already} onClick={async()=>{
  const ok=await commit(state=>confirmHelianaTypeHarvest(state,selected.id,body,result.attempt,rows,result.timestamp));
  if(ok)setNotice('Результат учтён');
 }}>{already?'Уже учтено':previewOnly?'Учесть в расчёте':'Записать в кампанию · '+selected.name}</button>}
 {error&&<p role="alert">{playerText(error)}</p>}
 </div>}
 </section>;
}
