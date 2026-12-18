import type {PlayerRecord} from '../player/catalog';
import {findMaterialProperties} from './materials';
/** Source-reviewed alternatives of ONE random component, never an inventory merge. */
export const lootVariantDefinitions=[
 {source:'hamund-v1-ru',id:'beholder-eyestalk',name:'Глазной стебель бехолдера',ids:Array.from({length:10},(_,i)=>'hamund-v1-beholder-eyestalk-'+(i+1)),note:'Один стебель; тип определяется броском 1к10. Ниже можно посмотреть каждый вариант, это не десять одновременно добываемых компонентов.',page:14},
 {source:'hamund-v1-ru',id:'spectator-eyestalk',name:'Глазной стебель наблюдателя',ids:Array.from({length:4},(_,i)=>'hamund-v1-spectator-eyestalk-'+(i+1)),note:'Один стебель; тип определяется броском 1к4. Варианты не суммируются.',page:14},
 {source:'hamund-v2-ru',id:'mindwitness-eyestalk',name:'Глазной стебель свидетеля разума',ids:Array.from({length:6},(_,i)=>'hamund-v2-mindwitness-eyestalk-'+(i+1)),note:'Добывается один стебель. Тип определяется броском 1к6.',page:55},
] as const;
export interface LootReferenceGroup {id:string;name:string;note?:string;variants:PlayerRecord[]}
/** Only collapse equal reference text inside one reviewed variant group. */
export function lootPropertyCards(group:LootReferenceGroup){
 const cards=group.variants.filter(row=>findMaterialProperties(row.id));
 if(cards.length<2||cards.length!==group.variants.length)return cards;
 const signature=(row:PlayerRecord)=>{
   const {summary,independentUses,verificationStatus,references}=findMaterialProperties(row.id)!;
   return JSON.stringify([summary,independentUses,verificationStatus,references]);
 };
 const first=signature(cards[0]);
 return cards.every(row=>signature(row)===first)?[{...cards[0],name:group.name}]:cards;
}
export function groupLootVariants(records:readonly PlayerRecord[]):LootReferenceGroup[]{
 const seen=new Set<string>(),result:LootReferenceGroup[]=[];
 for(const row of records){
  if(seen.has(row.id))continue;
  const definition=lootVariantDefinitions.find(group=>group.source===row.source&&group.ids.includes(row.id));
  const variants=definition?definition.ids.flatMap(id=>records.filter(r=>r.id===id&&r.source===row.source)): [row];
  for(const record of variants)seen.add(record.id);
  result.push({id:definition?.id??row.id,name:definition?.name??row.name,note:definition?.note,variants});
 }
 return result;
}
