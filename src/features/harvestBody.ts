import type {OperationRecord, WorkspaceState} from '../types/catalog';
import type {GameSystem} from './gameSystems';

export interface BodyStamp { body:string; donor:string; system:GameSystem; method:string; override?:true }
export function bodyMethod(system:GameSystem,subject:string){
 return system==='kibbles'?subject:system;
}
export function checkBody(history:readonly OperationRecord[],stamp:BodyStamp){
 const past=history.filter(h=>h.harvestBody?.body===stamp.body).map(h=>h.harvestBody!);
 if(past.some(p=>p.donor!==stamp.donor))return 'Тело относится к другому существу.';
 if(past.some(p=>p.system===stamp.system&&p.method===stamp.method))return 'Этот способ уже применён к телу. Для другой туши выберите новое тело.';
 const same=past.filter(p=>p.system===stamp.system);
 if(same.length&&!(stamp.system==='kibbles'&&same.every(p=>['kibbles-exotic','kibbles-basic'].includes(p.method))&&['kibbles-exotic','kibbles-basic'].includes(stamp.method)))return 'Способы сбора несовместимы.';
 if(past.length&&!stamp.override){
  if(past.every(p=>p.system==='kibbles'&&['kibbles-exotic','kibbles-basic'].includes(p.method))&&
     stamp.system==='kibbles'&&['kibbles-exotic','kibbles-basic'].includes(stamp.method))return;
  return 'Это тело уже обработано. Для другой системы нужно отдельное решение мастера.';
 }
}
export function recordBody(before:WorkspaceState,after:WorkspaceState,campaignId:string,stamp:Omit<BodyStamp,'method'>){
 if(after===before)return before;
 const prior=before.campaigns.find(c=>c.id===campaignId);
 if(!prior)throw Error('Кампания недоступна');
 const ids=new Set(prior.history.map(h=>h.id));
 return {...after,campaigns:after.campaigns.map(c=>{
  if(c.id!==campaignId)return c;
  const seen=[...prior.history];
  const history=c.history.map(h=>{
   if(ids.has(h.id)||h.kind!=='harvest')return h;
   const harvestBody={...stamp,method:bodyMethod(stamp.system,h.subjectId)};
   const issue=checkBody(seen,harvestBody);
   if(issue)throw Error(issue);
   const tagged={...h,harvestBody};
   seen.push(tagged);
   return tagged;
  });
  return {...c,history};
 })};
}
