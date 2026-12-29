import type {Tool} from '../player/trades';
import {findCreatureMetadata} from '../encyclopedia/creatures';
import {harvestSkill} from '../encyclopedia/harvestReferences';
import {useState,useEffect} from 'react';
import {checkBonus,chance,useTrades,type Ability} from '../player/artisans';
export default function CheckRoll({onRoll,onSequence,tool,defaultAdvantage=false,defaultDisadvantage=false,ability,skill,dc}:{tool?:Tool;defaultAdvantage?:boolean;onSequence?:(total:string)=>void;ability?:Ability;skill?:string;dc?:number;defaultDisadvantage?:boolean;onRoll:(total:string)=>void}){
 const {prefs}=useTrades();
 const value=ability?checkBonus(prefs,ability,skill,tool).bonus:undefined;
 const [all,batch]=useState(false);
 const [bonus,setBonus]=useState(value?.toString()??''),[mode,setMode]=useState(defaultDisadvantage===defaultAdvantage?'normal':defaultDisadvantage?'low':'high'),[detail,setDetail]=useState('');
 useEffect(()=>{setBonus(value?.toString()??'');setDetail('')},[prefs.id,value]);
 return <details className="check-roll"><summary>Бросить к20 здесь {value!==undefined&&' · '+prefs.name+' · к20 '+(value>=0?'+':'')+value}</summary>
 <p>{ability&&ability+' · '+(skill??'навык по типу существа')+'. '}Введите общий бонус, включая модификатор и одно владение. Компетентность удваивает только бонус мастерства. Преимущество и помеха вместе отменяются.</p>
 {dc!==undefined&&bonus.trim()&&Number.isSafeInteger(+bonus)&&<strong>Шанс достичь СЛ {dc} · {chance(dc,+bonus,mode==='low'?'disadvantage':mode==='high'?'advantage':'normal')}%</strong>}
  {onSequence&&<label className="checkbox-label"><input type="checkbox" checked={all} onChange={()=>batch(!all)}/>Сразу бросить за добычу и количество при успехе</label>}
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
    (all&&onSequence?onSequence:onRoll)(String(total));setDetail('к20 · '+dice.join(', ')+' → '+picked+' + ('+bonus+') = '+total);
   }}>Бросить</button>
  </div>
  {detail&&<small>Последний бросок · {detail}</small>}
 </details>;
}

export function HarvestDie({monster,book,dcs,apply}:{monster:string;book:string;dcs:readonly (number|null|undefined)[];apply:(value:number)=>void}){
 const skill=harvestSkill(book,findCreatureMetadata(monster)?.creatureType)
 const targets=dcs.filter((n):n is number=>typeof n==='number'&&Number.isFinite(n));
 return <CheckRoll key={monster} ability={skill?'Ловкость':undefined} skill={skill} dc={targets.length?Math.min(...targets):undefined} onRoll={n=>apply(+n)}/>
}
