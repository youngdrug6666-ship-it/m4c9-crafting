import {huntLoot,huntMaterialAction} from '../encyclopedia/huntLoot';
import {helianaHasExtraplanarRecall} from '../rulesets/helianaHarvesting';
import {useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {type PlayerRecord} from '../player/catalog';
import {creatureHarvestOptions,sizeLabels} from '../player/creatureHarvestOptions';
import {helianaCreatureTypeLabel} from '../data/helianaLabels';
import {anatomyEvidence} from '../encyclopedia/anatomy';
import {anatomyStatus,profiles} from '../encyclopedia/anatomyStatus';
import {compareChallenge,ranked} from '../encyclopedia/search';
import {HelianaGuide} from './FieldGuide';
import ReferenceTooltip from './ReferenceTooltip';

export default function DonorGuide({entry,candidates,records,tier,initial}:{entry:PlayerRecord;candidates:PlayerRecord[];records:PlayerRecord[];tier?:string;initial:string|null}){
 const [chosen,select]=useState(initial??''),[query,search]=useState(''),[filters,set]=useState<Record<string,string>>({});
 const all=useMemo(()=>{
  const proof=tier?new Map<string,PlayerRecord>():anatomyEvidence(entry,candidates,records);
  return candidates.map(row=>{
   const {type,size,challenge}=creatureHarvestOptions(row);
   const evidence=proof.get(row.id);
   const body=profiles[row.id]?.body;
   const special=huntLoot(row);
   const part=special&&[...special.parts,...special.essences].find(p=>p.id===entry.id);
   const condition=part?'Особая охота':type&&helianaHasExtraplanarRecall(type,false,false)?'Родной план или круг':body==='incorporeal'?'Бестелесность':body==='disperses'?'Исчезновение останков':body==='volatile'?'Нестабильные останки':!size?'Уточнить размер':row.creatureContext?'Переменные параметры':'Проверить сохранность';
   const status=part?'Особая таблица':tier?'Подходит по ПО':evidence?'Подтверждена анатомия':anatomyStatus(row,entry)?.status==='plausible'?'Есть основания':'Решение мастера';
   return {row,type,size,part,challenge,evidence,condition,status,cr:row.challenge??'Уточнить'};
  }).sort((a,b)=>Number(!!b.evidence)-Number(!!a.evidence)||a.row.name.localeCompare(b.row.name,'ru'));
 },[entry,candidates,records,tier]);
 type Field='type'|'size'|'cr'|'status'|'condition';
 const matching=ranked(all.filter(x=>Object.entries(filters).every(([k,v])=>!v||x[k as Field]===v)),query,x=>[x.row.name,x.row.aliases]);
 const [offset,move]=useState(0);
 const start=offset<matching.length?offset:0;
 const options=matching.slice(start,start+24);
 const active=matching.find(x=>x.row.id===chosen||x.row.tracker?.aliasId===chosen)??(matching.length===1?matching[0]:undefined);
 function menu(k:Field,label:string,format=(v:string)=>v){
  const values=[...new Set(all.map(r=>r[k]).filter(Boolean))].sort((a,b)=>k==='cr'?compareChallenge(String(a),String(b)):String(a).localeCompare(String(b),'ru',{numeric:true}));
  if(values.length<2)return null;
  return <label className="roll-field">{label}<select value={filters[k]??''} onChange={e=>{set({...filters,[k]:e.target.value});select('');move(0)}}><option value="">Все</option>{values.map(v=>v&&<option key={v} value={v}>{format(v)}</option>)}</select></label>
 }
 const component=entry.facts?.find(f=>f.label.startsWith('Сложность'))?.value.match(/^СЛ (\d+)$/);
 const type=active?.type??all.find(x=>x.type===filters.type)?.type??(new Set(matching.map(x=>x.type)).size===1?matching[0]?.type:undefined);
 const params=new URLSearchParams(entry.action?.split('?')[1]??'');
 if(active){
  params.set('helianaCreature',active.row.name);
  if(active.type)params.set('helianaType',active.type);
  if(active.size)params.set('helianaSize',active.size);
  if(tier)params.set('helianaEssence',tier);
  if(active.challenge!==undefined&&active.row.challenge)params.set('helianaCr',active.row.challenge);
 }
 return <section className="panel donor-guide"><h2>Как добыть · Хелиана</h2>
 <p>{tier?'Одна эссенция на существо. Подходящий ПО не гарантирует, что тело сохранилось.':'Проверьте наличие и количество пригодных частей. Подтверждение анатомии по Хамунду не разрешает замену сырья.'} Навык зависит от типа, время — от размера.</p>
 {tier&&component&&<div className="rule-note"><strong>Поставьте эссенцию первой.</strong> Оценка + извлечение должны достичь СЛ {component[1]}.
 {Number(component[1])===25?' Например, 14 + 13 = 27 — хватает. Если до неё взять часть со СЛ 5, потребуется 30, и эссенция не достанется.':Number(component[1])===30?' Например, 17 + 15 = 32 — хватает. После части со СЛ 5 понадобится уже 35.':' Сложность каждой предыдущей части прибавляется к порогу.'}</div>}
 <div className="donor-fields"><label className="roll-field">Поиск донора<input type="search" value={query} placeholder="Имя на русском или английском" onChange={e=>{search(e.target.value);select('');move(0)}}/></label>

 <label className="roll-field">Существо · {matching.length}<select value={active?.row.id??''} onChange={e=>select(e.target.value)}>
 <option value="">{matching.length?matching.length>24?(start+1)+'–'+(start+options.length)+' · уточните поиск':'Выберите донора':'Нет совпадений'}</option>
 {[...options,...(active&&!options.includes(active)?[active]:[])].map(x=><option key={x.row.id} value={x.row.id}>{x.row.displayName??x.row.name} · ПО {x.cr}</option>)}</select></label></div>
 <details><summary>Фильтры и страницы доноров{Object.values(filters).filter(Boolean).length?' · есть фильтры':''}</summary><div className="donor-fields">
 {menu('type','Тип',helianaCreatureTypeLabel)}{menu('size','Размер',v=>sizeLabels[v]??v)}{menu('cr','ПО')}{menu('status','Применимость')}{menu('condition','Особые условия')}
 {matching.length>24&&<div className="action-row"><button type="button" className="quiet-button" disabled={!start} onClick={()=>{move(start-24);select('')}}>Назад</button><button type="button" className="quiet-button" disabled={start+24>=matching.length} onClick={()=>{move(start+24);select('')}}>Далее</button></div>}
 <button className="quiet-button" onClick={()=>{set({});search('');select('');move(0)}}>Сбросить фильтры</button></div></details>
 {active&&<p><Link className="text-link" to={'/monsters?entry='+encodeURIComponent(active.row.id)}>{active.row.name}</Link> · {active.type&&helianaCreatureTypeLabel(active.type)} · {active.size&&sizeLabels[active.size]} · {active.status} · {active.condition}
 {active.evidence&&<> · <Link to={'/materials?entry='+encodeURIComponent(active.evidence.id)}>{active.evidence.name}</Link></>}
 {!active.part&&active.condition!=='Проверить сохранность'&&<strong> · Сначала мастер подтверждает возможность сбора.</strong>}</p>}
  {type&&helianaHasExtraplanarRecall(type,false,false)&&<p className="reference-hold">Вне родного плана без магического круга остаётся только пыль. Другие части и эссенцию получить нельзя.</p>}
 {active?.part&&<p>{active.part.note} {active.part.limit!==null&&'Предел на тушу · '+active.part.limit+' шт.'}</p>}
 {active?.part?.dc!==0&&<HelianaGuide type={type||undefined} size={active?.size||undefined} dc={active?.part?.dc??(component?Number(component[1]):undefined)}/>}
 {entry.componentGuide?.trade&&<small>При учёте расходников · {entry.componentGuide.trade.supplies} зм за начатую единицу. <ReferenceTooltip label="Инструменты и расходники">Обе основные проверки используют навык. Расходники для хранения учитываются отдельно от инструментов. Проверьте особые требования выбранного компонента.</ReferenceTooltip></small>}
 {active?.size&&active.type&&<p><Link className="text-link" to={huntMaterialAction(entry,active.row)??('/harvest?'+params)}>Подготовить разделку · {active.row.name}</Link></p>}
 </section>
}
