import { useState } from 'react';
import { v3AdvantageTotal } from '../rulesets/hamundVol3';

export default function V3AdvantageRoll({disabled=false,onTotal,label="Посчитать итог с преимуществом"}:{disabled?:boolean;onTotal:(total:number)=>void;label?:string}){
 const [first,setFirst]=useState('');
 const [second,setSecond]=useState('');
 const [modifier,setModifier]=useState('0');
 const total=modifier.trim()?v3AdvantageTotal(Number(first),Number(second),Number(modifier)):undefined;
 return <details>
  <summary>{label}</summary>
  <p>Используйте, если у сборщика есть преимущество и помеха его не отменяет.</p>
  <label className="roll-field">Первый d20<input type="number" min={1} max={20} value={first} onChange={e=>setFirst(e.target.value)} disabled={disabled}/></label>
  <label className="roll-field">Второй d20<input type="number" min={1} max={20} value={second} onChange={e=>setSecond(e.target.value)} disabled={disabled}/></label>
  <label className="roll-field">Сумма модификаторов<input type="number" value={modifier} onChange={e=>setModifier(e.target.value)} disabled={disabled}/></label>
  <button type="button" disabled={disabled||total===undefined} onClick={()=>{if(total!==undefined)onTotal(total);}}>Подставить итог</button>
 </details>;
}
