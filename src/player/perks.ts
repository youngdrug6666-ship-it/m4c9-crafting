import {trades,missing,type Tool} from './trades';
export type Approval={enabled:boolean;known:Tool[];approved:boolean};
export function eligible(p:Approval,index:number){
 return p.enabled===true&&p.approved===true&&Array.isArray(p.known)&&!missing(trades[index],p.known).length
}
// The price comes from the manufacturing table, never from a discounted previous quote.
export function potionPrice(gp:number,type:string,approval?:Approval){
 if(!approval)return gp;
 if(type!=='potion'||!eligible(approval,1)||!Number.isSafeInteger(gp*100)||gp<=0)throw Error('Скидка доступна только мастеру зельеварения для обычного сырья основы.');
 return Math.ceil(Math.round(gp*100)*9/10)/100;
}
export function packedLife(output:number,approval?:Approval){
 if(!approval)return;
 if(!eligible(approval,9)||![5,10].includes(output))throw Error('Для этой партии консервация недоступна.');
 return output===5?'1 день → 36 ч':'1 месяц → 1½ месяца';
}
