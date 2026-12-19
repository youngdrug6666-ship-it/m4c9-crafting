import type {InventoryLine,OperationRecord} from '../types/catalog';
import {combineStock,rulesBySource} from './finder';

let lines:InventoryLine[]=[];
const receipts=new Set<string>();
export const finderBasket={
 read:()=>lines,
 update(next:InventoryLine[],reset=false){
  if(reset||!next.length)receipts.clear();
  lines=combineStock(next);
  return lines;
 },
 add(operation:OperationRecord,source:string){
  if(receipts.has(operation.id))return;
  const ruleSetId=source==='heliana-en-v2'?'heliana':rulesBySource[source];
  if(!ruleSetId)return;
  const gains=operation.changes.filter(c=>c.quantity>0).map(c=>({...c,ruleSetId,sourceBookId:source}));
  lines=combineStock([...lines,...gains]);
  receipts.add(operation.id);
 }
};
