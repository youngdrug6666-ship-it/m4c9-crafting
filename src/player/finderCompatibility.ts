import type {PlayerRecord} from './catalog';
import {profiles} from '../encyclopedia/anatomyStatus';
import type {InventoryLine} from '../types/catalog';

export function substitutionIndex(records:readonly PlayerRecord[]){
 const materials=new Map(records.filter(r=>r.section==='materials').map(x=>[x.id,x]));
 const donors=new Map(records.filter(r=>r.section==='monsters').map(x=>[x.id,x]));
 const evidence=new Map<string,Set<string>>();
 for(const [id,profile] of Object.entries(profiles)){
  if(!donors.has(id))continue;
  for(const [part,[status,material]] of Object.entries(profile.parts)){
   if(status!=='confirmed'||!profile.type)continue;
   const target='heliana:'+profile.type+':'+part;
   if(!materials.has(target))continue;
   const targets=evidence.get(material)??new Set<string>();
   targets.add(target);evidence.set(material,targets);
  }
 }
 return (stock:InventoryLine[])=>stock.flatMap(line=>{
  const original=materials.get(line.materialId);
  if(!original||line.sourceBookId!==original.source||!original.source.startsWith('hamund-'))return [];
  const targets=evidence.get(line.materialId);
  if(!targets)return [];
  return [...targets].map(id=>{
   const target=materials.get(id)!;
   const sameUnit=target.unit&&line.unit===original.unit&&line.unit.replace(/\.$/,'')===target.unit.replace(/\.$/,'');
   const reason=!sameUnit?'Несовместимо · разные единицы или размер порции':
    targets.size!==1||line.instance||original.harvest?.uses||target.id.includes(':pouch-')||target.id.includes(':phial-')?
    'Недостаточно данных · требуется проверка происхождения, объёма или свойств отдельного экземпляра':undefined;
   return {line,original,target,reason};
  });
 });
}
