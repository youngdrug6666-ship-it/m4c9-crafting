import { privateTable } from "../privateRuntime/tables";
import { useState } from 'react';
import CampaignPicker from './CampaignPicker';
import {useWorkspace} from '../storage/WorkspaceProvider';
import { confirmUnlistedPart, unlistedLiquidFlasks, unlistedPartDcs } from '../rulesets/hamundV3Unlisted';

const parts = privateTable<{ liquid: string; softTissue: string; hardTissue: string; bone: string; eye: string; organ: string; simpleLimb: string; hide: string; complexLimb: string; brain: string; }>("src/components/HamundV3UnlistedPart.tsx#parts@bae0bbeed6a1");

const sizes = privateTable<{ tiny: string; small: string; medium: string; large: string; huge: string; gargantuan: string; }>("src/components/HamundV3UnlistedPart.tsx#sizes@bb5c5a0f84d6");

export default function HamundV3UnlistedPart() {
  const [part, setPart] = useState<keyof typeof parts>('liquid');
  const [size, setSize] = useState<keyof typeof sizes | ''>('');
  const {selected,commit,saving}=useWorkspace();
  const [corpseId,setCorpseId]=useState('');
  const [monsterName,setMonsterName]=useState('');
  const [partName,setPartName]=useState('');
  const [dc,setDc]=useState('');
  const [total,setTotal]=useState('');
  const [quantity,setQuantity]=useState('');
  const [approved,setApproved]=useState(false);
  const [saved,setSaved]=useState(false);
  return <details>
    <summary>Разделка части вне таблицы · PDF 134</summary>
    <p>Мастер определяет, подходит ли часть для добычи, и при необходимости меняет СЛ с учётом анатомии.</p>
    <label className="roll-field">Категория части
      <select value={part} onChange={event => setPart(event.target.value as keyof typeof parts)}>
        {Object.entries(parts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
    {part === 'liquid' && <label className="roll-field">Размер существа
      <select value={size} onChange={event => setSize(event.target.value as keyof typeof sizes | '')}>
        <option value="">Выберите размер</option>
        {Object.entries(sizes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>}
    <p role="status">Базовая СЛ {unlistedPartDcs[part]}{part === 'liquid' && size && ' · обычно флаконов: ' + unlistedLiquidFlasks[size]}.</p>
    <p>Фиксированной цены нет. Возможную сделку мастер определяет отдельно.</p>
    <CampaignPicker/>
    <fieldset disabled={!selected || saving || saved}>
      <legend>Записать попытку в кампанию</legend>
      <label className="roll-field">Отметка туши<input value={corpseId} maxLength={100} onChange={e=>setCorpseId(e.target.value)}/></label>
      <label className="roll-field">Существо<input value={monsterName} maxLength={120} onChange={e=>setMonsterName(e.target.value)}/></label>
      <label className="roll-field">Название трофея<input value={partName} maxLength={120} onChange={e=>setPartName(e.target.value)}/></label>
      <label className="roll-field">СЛ по решению мастера<input type="number" min="1" placeholder={String(unlistedPartDcs[part])} value={dc} onChange={e=>setDc(e.target.value)}/></label>
      <label className="roll-field">Итог проверки<input type="number" value={total} onChange={e=>setTotal(e.target.value)}/></label>
      <label className="roll-field">Количество при успехе<input type="number" min="1" placeholder={part==='liquid'&&size?String(unlistedLiquidFlasks[size]):undefined} value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
      <label className="checkbox-label"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>Мастер подтвердил пригодность и первую попытку</label>
      <button className="action-button" disabled={!approved || ![corpseId,monsterName,partName,total,quantity].every(value=>value.trim())}
        onClick={async()=>{
          if(selected && await commit(current=>confirmUnlistedPart(current,selected.id,{
            corpseId,monsterName,partName,category:part,dc:dc.trim()?Number(dc):unlistedPartDcs[part],
            total:Number(total),quantity:Number(quantity),suitableFirstAttempt:approved,
          },new Date().toISOString()))) setSaved(true);
        }}>Сохранить попытку</button>
    </fieldset>
    {saved && <button className="quiet-button" onClick={()=>{setSaved(false);setCorpseId('');setTotal('');setApproved(false);}}>Другая туша</button>}
  </details>;
}
