import type {PlayerRecord} from './catalog';
import {referenceAmount} from '../encyclopedia/format';

// The directory is deliberately limited to labels and short, unconditional facts.
// The full catalogue remains authoritative for all actions, costs and private imports.
export type DirectoryRow = [section:PlayerRecord['section'],id:string,label:string,alias:string,summary:string,itemRow?:number];
export const keyFor = (r:Pick<PlayerRecord,'section'|'id'>) => r.section+'/'+r.id;
const normalize=(s:string)=>s.toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}+]+/gu,' ').trim();
const text=(a:Array<string|undefined>)=>a.filter(Boolean).join(' · ');
export function summaries(records:readonly PlayerRecord[]){
  const byMonster=new Map<string,PlayerRecord[]>();
  const hints=new Map<string,string>();
  for(const r of records){
    if(r.section==='materials'&&r.harvest){
      for(const id of r.related??[]){
        const list=byMonster.get(id)??[];
        list.push(r);byMonster.set(id,list);
      }
    }
  }
  for(const r of records){
    let hint='';
    if(r.section==='monsters'){
      const drops=byMonster.get(r.id)??[];
      const first=drops[0],h=first?.harvest;
      if(h){
        hint=text([first.name,h.dc!=null?'СЛ '+h.dc:undefined,
          h.quantity!=null&&!h.quantityCondition?referenceAmount(h.quantity,first.unit):undefined,
          drops.length>1?'ещё '+(drops.length-1):undefined]);
      }
    }else if(r.section==='materials'&&r.harvest){
      const h=r.harvest;
      hint=text([h.dc!=null?'СЛ '+h.dc:undefined,h.price,h.weight]);
    }else if(r.section==='recipes'&&!r.blocked&&!r.referenceVariants?.length){
      hint=text(['Сложность','Время','Стоимость в рецепте'].map(label=>r.facts?.find(f=>f.label===label)?.value));
    }
    if(hint&&hint.length<105)hints.set(keyFor(r),hint);
  }
  return hints;
}
export function buildDirectory(records:readonly PlayerRecord[]):DirectoryRow[]{
  const hints=summaries(records);
  const itemIndex=new Map<string,number>();
  records.forEach((r,i)=>{
    if(r.section==='items')for(const id of [r.id,...(r.related??[])])itemIndex.set(id,i);
  });
  return records.map(r=>{
    const row:DirectoryRow=[r.section,r.id,r.displayName??r.name,
      text([r.displayName&&r.displayName!==r.name?r.name:undefined,r.aliases]),hints.get(keyFor(r))??''];
    const item=r.section==='recipes'?itemIndex.get(r.id):undefined;
    if(item!==undefined)row.push(item);
    return row;
  });
}
const cachedNames=new WeakMap<DirectoryRow,[string,string]>();
export function searchDirectory(rows:readonly DirectoryRow[],query:string){
  const q=normalize(query);
  if(!q)return [];
  const matches:Array<{row:DirectoryRow;rank:number}>=[];
  for(const row of rows){
    let pair=cachedNames.get(row);
    if(!pair){pair=[normalize(row[2]),normalize(row[3])];cachedNames.set(row,pair)}
    const [title,names]=pair;
    const rank=title===q?0:names===q?1:title.startsWith(q)?2:names.startsWith(q)?3:
      title.includes(q)||names.includes(q)?4:Infinity;
    if(rank<Infinity)matches.push({row,rank});
  }
  const hits:DirectoryRow[]=[];
  for(const {row} of matches.sort((a,b)=>a.rank-b.rank||a.row[2].length-b.row[2].length)){
    // Suppress a recipe only when its item is already in these results.
    if(row[5]!==undefined&&hits.includes(rows[row[5]]))continue;
    hits.push(row);
    if(hits.length===20)break;
  }
  return hits;
}
