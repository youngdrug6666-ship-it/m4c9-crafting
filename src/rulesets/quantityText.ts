/** Russian counted units; unknown and invalid amounts are not silently zero. */
export function spiritPaperQuantity(amount:number|undefined):string {
 if(amount===undefined||!Number.isInteger(amount)||amount<0)return 'количество листов неизвестно';
 const last100=amount%100,last=amount%10;
 const word=last100>=11&&last100<=14?'листов':last===1?'лист':last>=2&&last<=4?'листа':'листов';
 return `${amount} ${word}`;
}
