import type {PlayerRecord} from '../player/catalog';
import HarvestYields from './HarvestYields';
import {remainsBandLabels,parseRemainsBand} from '../rulesets/kibblesRemains';
import {useState} from 'react';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {Link,useSearchParams} from 'react-router-dom';
import {individualTreasure,individualTreasureRanges,hoardTreasure} from '../rulesets/kibblesTreasure';
import {recordKibblesHarvest} from '../rulesets/kibblesRemains';

export default function KibblesTreasure({preset,records}:{preset?:URLSearchParams;records?:PlayerRecord[]}) {
  const {selected,commit,saving,state}=useWorkspace();
  const [search]=useSearchParams();
  const params=preset??search;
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
    {preset?<strong>Гуманоид · ПО {remainsBandLabels[band]}</strong>:<h2>{hoard?'Замена ценностей в сокровищнице':'Добыча с гуманоидов'} · Кибблз</h2>}
    <p>{hoard?'Используйте бросок сокровищницы. Полученные материалы заменяют часть её ценностей.':'Индивидуальные сокровища всех диапазонов ПО. Монеты и их альтернативный эквивалент учитывает мастер.'}</p>
    {records&&!hoard&&<details open={!!preset}><summary>Индивидуальные сокровища · к100</summary>
     <p>Обыск гуманоида · определите индивидуальные сокровища по ПО. К100 выбирает строку имущества без проверки разделки. Количество определите по этой строке. Денежный эквивалент — альтернатива, не дополнительная награда.</p>
     {individualTreasureRanges(band).map(row=><section key={row.min}>
      <strong>{row.min}–{row.max}</strong> {row.coins}{row.equivalentGp!==null&&' · эквивалент '+row.equivalentGp.toLocaleString('ru-RU')+' зм'}
      {row.issue&&<p>{row.issue}</p>}
      {row.drops.map(part=><HarvestYields key={part.id} id={part.id} name={part.name} records={records} label={part.die?'1к'+part.die:String(part.fixed??1)}/>)}
     </section>)}
    </details>}
    <details open={!preset} className="optional-roll"><summary>Рассчитать добычу</summary><fieldset disabled={saved||saving}>
      <legend>Бросок по таблице</legend>
      {!preset&&<label className="roll-field">ПО<select disabled={!!preset} value={band} onChange={e=>{setBand(parseRemainsBand(e.target.value));setAmounts({});setReplacement(false);}}>
        {Object.entries(remainsBandLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>}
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
      {saved&&!preset&&<button className="quiet-button" onClick={()=>{setRoll('');setAmounts({});setReplacement(false);setId(crypto.randomUUID());}}>Новая добыча</button>}
    </div>
  </details>
  </section>;
}
