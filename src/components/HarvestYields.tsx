import {referenceMaterialPrice} from '../encyclopedia/materials';
import LootUse from './LootUse';
import type {PlayerRecord} from '../player/catalog';

type Drop={id:string;name:string;die?:number};
export function rollRanges(at:(roll:number)=>Drop|null|undefined){
 const ranges:{from:number;to:number;drop?:Drop|null}[]=[];
 for(let n=1;n<=100;n++){
  const drop=at(n),last=ranges.at(-1);
  if(last&&last.drop?.id===drop?.id&&last.drop?.die===drop?.die)last.to=n;
  else ranges.push({from:n,to:n,drop});
 }
 return ranges;
}
export default function HarvestYields({records,id,name,label}:{records:PlayerRecord[];id:string;name:string;label:string}){
 const part=records.find(r=>r.id===id&&r.section==='materials'&&r.source==='kibbles-ru');
 const price=part&&(part.harvest?.price??referenceMaterialPrice(part.id)??part.marketSource?.price);
 return <div className="yield-guide"><strong>{label}{price&&<small>Цена · {price}</small>}</strong>{part?<LootUse m={part} rows={records}/>:name}</div>
}
