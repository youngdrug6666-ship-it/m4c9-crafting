import {adjust,trades,missing,type Tool} from './trades';
import type {Artisan} from './artisans';

export type Approval={enabled:boolean;known:Tool[];approved:boolean;held:Tool[]};
export const approval=(p:Artisan):Approval=>({approved:true,known:p.known,enabled:p.enabled,held:p.held});
export function eligible(p:Approval,index:number,tool?:Tool){
 return !!trades[index]&&p.enabled===true&&p.approved===true&&Array.isArray(p.known)&&!missing(trades[index],p.known).length&&
  (!tool||Array.isArray(p.held)&&p.held.includes(tool))
}
export function potionTool(k:string):Tool|undefined{
 return k==='alchemist'||k==='brewer'?k:k==='herbalism'?'herbalist':undefined
}
// The price comes from the manufacturing table, never from a discounted previous quote.
export function potionPrice(gp:number,type:string,approval?:Approval,tool?:string){
 if(!approval)return gp;
 const price=adjust(gp,'cost'),kit=potionTool(tool??'alchemist');
 if(type!=='potion'||!kit||!eligible(approval,1,kit)||!price)throw Error('Для скидки нужны владения мастера зельеварения, выбранный инструмент и обычное сырьё основы.');
 return price;
}
export function packedLife(output:number,approval?:Approval){
 if(!approval)return;
 if(!eligible(approval,9,'cook')||![5,10].includes(output))throw Error('Для этой партии консервация недоступна.');
 return output===5?'1 день → 36 ч':'1 месяц → 1½ месяца';
}

// A link carries a one-use request, never a price or a persistent approval.
let pending:{id:string;profile:Artisan;recipe:string;plan:string;revision:number}|undefined;
export function requestDiscount(profile:Artisan,recipe:string,plan:string,revision:number){
 const id=crypto.randomUUID();
 pending={id,profile,recipe,plan,revision};
 return id
}
export function takeDiscount(id:unknown,profile:Artisan,recipe:string,revision:number,plan?:string|null){
 const ticket=pending;
 if(!ticket||ticket.id!==id)return false;
 pending=undefined;
 return ticket.profile===profile&&ticket.recipe===recipe&&ticket.revision===revision&&ticket.plan===plan&&eligible(approval(profile),1)
}
