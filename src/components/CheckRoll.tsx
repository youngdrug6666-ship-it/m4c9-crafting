import {useState} from 'react';
export default function CheckRoll({onRoll,defaultDisadvantage=false}:{defaultDisadvantage?:boolean;onRoll:(total:string)=>void}){
 const [bonus,setBonus]=useState('0'),[mode,setMode]=useState(defaultDisadvantage?'low':'normal'),[detail,setDetail]=useState('');
 return <details className="check-roll"><summary>Бросить к20 здесь</summary>
  <div className="action-row">
   <label className="roll-field">Итоговый бонус<input type="number" value={bonus} onChange={e=>setBonus(e.target.value)}/></label>
   <label className="roll-field">Условия<select value={mode} onChange={e=>setMode(e.target.value)}>
    <option value="normal">Обычный бросок</option><option value="low">Помеха</option><option value="high">Преимущество</option>
   </select></label>
   <button type="button" className="quiet-button" disabled={!bonus.trim()||!Number.isSafeInteger(Number(bonus))} onClick={()=>{
    const roll=()=>Math.floor(Math.random()*20)+1;
    const dice=mode==='normal'?[roll()]:[roll(),roll()];
    const picked=mode==='low'?Math.min(...dice):Math.max(...dice);
    const total=picked+Number(bonus);
    onRoll(String(total));setDetail('к20 · '+dice.join(', ')+' → '+picked+' + ('+bonus+') = '+total);
   }}>Бросить</button>
  </div>
  {detail&&<small>Последний бросок · {detail}</small>}
 </details>;
}
