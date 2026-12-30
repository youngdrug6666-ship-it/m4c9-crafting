import type {WorkspaceState,CampaignInventory,OperationRecord,InventoryLine} from '../types/catalog';
import {lineKey,updateLine} from '../features/engine';
import {isSystemEnabled} from '../features/gameSystems';
import {ubiquitousMaterials,kibblesWildMaterials} from '../rulesets/kibblesGathering';
import {ingredientStock} from './kitchenOperation';
import {adjust,benefitSummary,missing,trades,type Tool} from './trades';
import type {Artisan} from './artisans';

// Design values below describe optional, non-magical M4C9 projects only.
type Job={key:string;name:string;trade:number;hours:number;dc:number;ability:'Сила'|'Ловкость'|'Интеллект';parts:Record<string,number>;limit:string;transport?:Tool};
export const jobs:Job[]=[
 {key:'barrier',name:'Баррикада',trade:5,hours:3,dc:12,ability:'Сила',parts:{'Обычная ветвь':4,'Струна':2},limit:'Одна преграда в проходе. Размер и прочность определяет мастер.'},
 {key:'stakes',name:'Частокол',trade:5,hours:8,dc:14,ability:'Сила',parts:{'Обычная ветвь':12,'Струна':4},limit:'Одна секция. Нужна подходящая почва.'},
 {key:'door',name:'Укреплённая дверь',trade:5,hours:5,dc:15,ability:'Сила',parts:{'Обычная ветвь':5,'Металлический лом':4},limit:'Одна створка в подготовленный проём. Не даёт автоматически бонуса Занатара.'},
 {key:'shelter',name:'Походное укрытие',trade:5,hours:3,dc:10,ability:'Ловкость',parts:{'Обычная ветвь':4,'Обрезки шкур':5,'Струна':2},limit:'Временное укрытие от осадков. Не заменяет отдых.'},
 {key:'grip',name:'Деревянная рукоять',trade:10,hours:2,dc:10,ability:'Ловкость',parts:{'Обычная ветвь':1,'Обрезки кожи':1},limit:'Деталь для ремонта. Не является оружием.'},
 {key:'case',name:'Походный чехол',trade:11,hours:2,dc:11,ability:'Ловкость',parts:{'Обрезки кожи':3,'Струна':1,'Пряжка':1},limit:'Один чехол для мелкого инструмента. Без магической защиты.'},
 {key:'sleeve',name:'Оплётка для сосуда',trade:6,hours:1,dc:11,ability:'Ловкость',parts:{'Обрезки кожи':2,'Струна':1},limit:'Защитный кожух. Сосуд нужен отдельно, зачарованную тару не заменяет.'},
 {key:'setting',name:'Оправа для линзы',trade:7,hours:3,dc:14,ability:'Ловкость',parts:{'Металлический лом':2,'Обрезки кожи':1},limit:'Немагическая основа. Нужны нагрев и подходящий металл. Без линзы и зачарования.'},
 {key:'trim',name:'Отделка мантии',trade:8,hours:4,dc:13,ability:'Ловкость',parts:{'Обрезки кожи':2,'Струна':2,'Пряжка':1},limit:'Заготовка для одежды. Мантия и магия отдельно.'},
 ...(['land','water'] as const).map((transport):Job=>({key:transport,name:transport==='land'?'Ремонтный комплект для повозки':'Ремонтный комплект для лодки',trade:12,transport,hours:3,dc:12,ability:'Интеллект',parts:{'Обрезки древесины':5,'Металлический лом':2,'Струна':2},limit:'Детали для полевого ремонта. Нужен соответствующий транспорт. Не восстанавливает хиты автоматически.'}))
];
export const requiredTools=(job:Job)=>[...trades[job.trade].needs,...job.transport?[job.transport]:[]];
export function jobAvailable(p:Artisan,job:Job){
 return p.enabled===true&&!missing(trades[job.trade],p.known).length&&requiredTools(job).every(k=>p.known.includes(k));
}
export function jobParts(c:CampaignInventory|undefined,job:Job){
 return Object.entries(job.parts).map(([name,n])=>{
  const id=[...ubiquitousMaterials,...kibblesWildMaterials].find(m=>m.name===name)?.id;
  const line=c&&id?ingredientStock(c,id):undefined;
  return {name,n,id,line,held:line?.quantity??0}
 })
}
type Project={key:string;fast:boolean;approved:boolean;total:number};
export function buildJob(state:WorkspaceState,cid:string,id:string,p:Artisan,project:Project,now:string){
 const subjectId='m4c9:project:'+project.key;
 const old=state.campaigns.flatMap(c=>c.history).find(h=>h.id===id);
 if(old?.subjectId===subjectId&&old.campaignId===cid&&old.kind==='craft')return state;
 const c=state.campaigns.find(c=>c.id===cid),job=jobs.find(j=>j.key===project.key);
 if(!c||state.selectedCampaignId!==cid||c.archived||!isSystemEnabled(c,'kibbles')||!job||project.approved!==true||typeof project.fast!=='boolean'||!jobAvailable(p,job)||!requiredTools(job).every(t=>t==='water'||t==='land'||p.held.includes(t))||!Number.isSafeInteger(project.total)||old||!id.trim())throw Error('Проверьте кампанию, инструменты, решение мастера и итог проверки.');
 const changes:InventoryLine[]=jobParts(c,job).map(({n,line})=>{
  if(!line||!Number.isFinite(line.quantity)||line.quantity<n||!Number.isSafeInteger(n)||n<=0)throw Error('Недостаточно обычного сырья.');
  return {...line,quantity:-n}
 });
 const success=project.total>=job.dc;
 if(success)changes.push({ruleSetId:'gm-decision',sourceBookId:'user-created',unit:'шт',materialId:'user-material:'+subjectId,materialName:job.name+' · M4C9',quantity:1});
 let next=state;
 for(const change of changes){
  const before=c.entries.find(x=>lineKey(x)===lineKey(change))?.quantity??0;
  next=updateLine(next,cid,{...change,quantity:before+change.quantity})
 }
 const hours=project.fast?adjust(job.hours,'time')!:job.hours;
 const op:OperationRecord={id,campaignId:cid,subjectId,kind:'craft',timestamp:now,changes,outcome:success?'success':'failure',
  duration:hours+' ч',
  summary:'M4C9 · '+job.name+' · '+trades[job.trade].name+(project.fast?' · время '+benefitSummary(job.hours,hours,'ч'):'')+' · '+project.total+' против СЛ '+job.dc+(success?' · готово':' · сырьё потеряно')};
 return {...next,campaigns:next.campaigns.map(row=>row.id===cid?{...row,history:[op,...row.history]}:row)}
}
