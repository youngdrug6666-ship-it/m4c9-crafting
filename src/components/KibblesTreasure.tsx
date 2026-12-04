import {remainsBandLabels,parseRemainsBand} from '../rulesets/kibblesRemains';
import {useState} from 'react';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {Link,useSearchParams} from 'react-router-dom';
import {individualTreasure,hoardTreasure} from '../rulesets/kibblesTreasure';
import {recordKibblesHarvest} from '../rulesets/kibblesRemains';

export default function KibblesTreasure() {
  const {selected,commit,saving,state}=useWorkspace();
  const [params]=useSearchParams();
  const hoard=params.get('method')==='hoard';
  const [replacement,setReplacement]=useState(false);
  const [band,setBand]=useState(()=>parseRemainsBand(params.get('band')));
  const [roll,setRoll]=useState('');
  const [amounts,setAmounts]=useState<Record<string,string>>({});
  const [id,setId]=useState(()=>crypto.randomUUID());
  const saved=state.campaigns.some(c=>c.history.some(h=>h.id===id));
  const result=(hoard?hoardTreasure:individualTreasure)(band,Number(roll));
  const drops=result?.drops.map(part=>({...part,quantity:part.die?Number(amounts[part.id]):part.fixed??1}))??[];
  const valid=result && !result.issue && (!hoard || replacement) && drops.every(part=>Number.isInteger(part.quantity)&&part.quantity>=1&&part.quantity<=(part.die??part.fixed??1));
  return <section className="panel stack">
    <h2>{hoard?'Замена ценностей в сокровищнице':'Добыча с гуманоидов'} · Кибблз</h2>
    <p>{hoard?'Используйте бросок сокровищницы. Полученные материалы заменяют часть её ценностей.':'Индивидуальные сокровища всех диапазонов ПО. Монеты и их альтернативный эквивалент учитывает мастер.'}</p>
    <fieldset disabled={saved||saving}>
      <legend>Бросок по таблице</legend>
      <label className="roll-field">ПО<select value={band} onChange={e=>{setBand(parseRemainsBand(e.target.value));setAmounts({});setReplacement(false);}}>
        {Object.entries(remainsBandLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <label className="roll-field">Результат к100<input type="number" min="1" max="100" value={roll} onChange={e=>{setRoll(e.target.value);setAmounts({});setReplacement(false);}}/></label>
      <button className="quiet-button" onClick={()=>{setRoll(String(1+Math.floor(Math.random()*100)));setAmounts({});setReplacement(false);}}>Бросить к100</button>
      {result && <>
        {result.coins && <p>Монеты: {result.coins}.</p>}
        {result.equivalentGp !== null && <p>Денежный эквивалент: {result.equivalentGp.toLocaleString('ru-RU')} зм.</p>}
        {hoard && <label className="checkbox-label"><input type="checkbox" checked={replacement} onChange={event=>setReplacement(event.target.checked)}/>Мастер подтвердил замену ценностей на эту сумму</label>}
        {result.issue && <p role="status">{result.issue}</p>}
        {drops.map(part=><div className="workshop-need" key={part.id}>
          <Link className="text-link" to={'/materials?entry='+part.id}>{part.name}</Link>
          {part.die?<label className="roll-field">Количество · 1к{part.die}<input type="number" min="1" max={part.die} value={amounts[part.id]??''}
            onChange={e=>setAmounts({...amounts,[part.id]:e.target.value})}/></label>:<span> · {part.quantity} шт.</span>}
        </div>)}
        {drops.some(part=>part.die) && <button className="quiet-button" onClick={()=>setAmounts(Object.fromEntries(
          drops.flatMap(part=>part.die?[[part.id,String(1+Math.floor(Math.random()*part.die))]]:[]),
        ))}>Бросить количество</button>}
      </>}
    </fieldset>
    {!selected && <p>Выберите кампанию для начисления найденных материалов.</p>}
    <div className="action-row">
      <button className="action-button" disabled={!selected||!valid||saved||saving} onClick={()=>{
        if(selected&&result) void commit(current=>recordKibblesHarvest(current,selected.id,id,hoard?'kibbles-hoard':'kibbles-individual-treasure',
          hoard?'Замена ценностей · '+result.equivalentGp+' зм':'Добыча с гуманоида','',new Date().toISOString(),drops));
      }}>{saved?'Материалы сохранены':'Начислить материалы'}</button>
      {saved&&<button className="quiet-button" onClick={()=>{setRoll('');setAmounts({});setReplacement(false);setId(crypto.randomUUID());}}>Новая добыча</button>}
    </div>
  </section>;
}
