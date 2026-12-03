import { privateTable } from "../privateRuntime/tables";
import { coldStorageTimeline } from '../rulesets/hamundV2ColdStorage';
import { useState } from 'react';
import { evaluateTransfusion, transfusionThresholds } from '../rulesets/hamundV2Transfusion';

export default function HamundV2SpellReference() {
  const [elapsed,setElapsed]=useState('');
  const [stored,setStored]=useState('');
  const validTimeline=elapsed.trim()&&stored.trim()&&Number.isFinite(Number(elapsed))&&
    Number.isFinite(Number(stored))&&Number(stored)>=0&&Number(elapsed)>=Number(stored);
  const timeline=validTimeline?coldStorageTimeline(Number(elapsed),Number(stored)):undefined;
  const [slot,setSlot]=useState('2');
  const [size,setSize]=useState<keyof typeof transfusionThresholds>('medium');
  const [hit,setHit]=useState(false);
  const [damage,setDamage]=useState('');
  const validSlot=Number.isInteger(Number(slot))&&Number(slot)>=2&&Number(slot)<=9;
  const validDamage=!hit||damage.trim()&&Number.isSafeInteger(Number(damage))&&Number(damage)>=0;
  const result=validSlot&&validDamage?evaluateTransfusion(Number(slot),size,hit,Number(damage)):undefined;
  return <details>
    <summary>Заклинания и сохранность туши · PDF87–88</summary>
    <h3>Переливание · PDF87</h3>
    <p>{privateTable<string>("src/components/HamundV2SpellReference.tsx#text@7c8f968e641bf1d3")}</p>
    <label className="roll-field">Уровень ячейки<input type="number" min="2" max="9" value={slot} onChange={e=>setSlot(e.target.value)}/></label>
    <label className="roll-field">Размер цели<select value={size} onChange={e=>setSize(e.target.value as keyof typeof transfusionThresholds)}>
      <option value="tiny">Крохотный</option><option value="small">Маленький</option>
      <option value="medium">Средний</option><option value="large">Большой</option>
      <option value="huge">Огромный</option><option value="gargantuan">Громадный</option>
    </select></label>
    {validSlot&&<p>Некротический урон при попадании: {Number(slot)-1}к4. Порог поглощения: {transfusionThresholds[size]}.</p>}
    <label className="checkbox-label"><input type="checkbox" checked={hit} onChange={e=>setHit(e.target.checked)}/>Атака попала</label>
    {hit&&<label className="roll-field">Нанесённый урон<input type="number" min="0" value={damage} onChange={e=>setDamage(e.target.value)}/></label>}
    {result&&<p role="status">Пузырьков крови: {result.bubbles}. {result.requiresConstitutionSave?privateTable<string>("src/components/HamundV2SpellReference.tsx#text@9739f92a8538ad4a"):'Порог поглощения не достигнут.'}</p>}
    <p>{privateTable<string>("src/components/HamundV2SpellReference.tsx#text@1a265d89e50d56fe")}</p>
    <h3>Холодное Хранение · PDF88</h3>
    <p>{privateTable<string>("src/components/HamundV2SpellReference.tsx#text@2ef7f08e4e11572b")}</p>
      <label className="roll-field">Минут с момента смерти<input type="number" min="0" step="any" value={elapsed} onChange={e=>setElapsed(e.target.value)}/></label>
    <label className="roll-field">Из них минут в Холодном Хранении<input type="number" min="0" step="any" value={stored} onChange={e=>setStored(e.target.value)}/></label>
    {elapsed.trim()&&stored.trim()&&!timeline&&<p role="status">Время хранения должно быть между нулём и временем после смерти.</p>}
    {timeline&&<div role="status">
      <p>Без хранения: {timeline.decayMinutes} мин. Минутное окно PDF85 {timeline.specialWindowOpen?'ещё открыто':'истекло'}.</p>
      {timeline.guidance.length>0&&<><p>По опциональному правилу разложения PDF6:</p><ul>{timeline.guidance.map(text=><li key={text}>{text}</li>)}</ul></>}
    </div>}</details>;
}
