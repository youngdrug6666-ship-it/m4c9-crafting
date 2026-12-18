import { privateTable } from "../privateRuntime/tables";
import { useState } from 'react';
import { HamundVol2HarvestingRuleSet } from '../rulesets/hamundVol2';
import V3AdvantageRoll from './V3AdvantageRoll';

const skills = privateTable<{ Аберрация: string; Великан: string; Гуманоид: string; Дракон: string; Зверь: string; Исчадие: string; Конструкт: string; Монстр: string; Небожитель: string; Нежить: string; Растение: string; Слизь: string; Фея: string; Элементаль: string; }>("src/components/HamundV2Appraisal.tsx#skills@5ecc2c8a9c76");
const rules = new HamundVol2HarvestingRuleSet();

export default function HamundV2Appraisal({ volume = 2, onHarvestAdvantage, knownChallenge, knownType }: {
  volume?: 2 | 3;
  onHarvestAdvantage?: (eligible: boolean) => void;
  knownChallenge?: string;
  knownType?: string;
} = {}) {
  const [type,setType]=useState<keyof typeof skills|' '>(() =>
    knownType && Object.hasOwn(skills, knownType) ? knownType as keyof typeof skills : ' ');
  const [challenge,setChallenge]=useState<string>();
  const [total,setTotal]=useState('');
  const [magic,setMagic]=useState(false);
  const [assists,setAssists]=useState(false);
  const [usingHandbook,setUsingHandbook]=useState(false);
  const [numerator, denominator] = knownChallenge?.split('/') ?? [];
  const defaultChallenge = denominator ? String(Number(numerator) / Number(denominator)) : knownChallenge === '<1' ? '' : knownChallenge ?? '';
  const enteredChallenge = challenge ?? defaultChallenge;
  const dc=rules.appraisalDc(enteredChallenge.trim()?Number(enteredChallenge):challenge===undefined&&knownChallenge==='<1'?0:undefined);
  const result=magic?true:dc!==undefined&&total.trim()&&Number.isFinite(Number(total))?Number(total)>=dc:undefined;
  return <details>
    <summary>Оценка туши · PDF5</summary>
    <label className="roll-field">Тип существа
      <select value={type} onChange={e=>setType(e.target.value as typeof type)}>
        <option value=" ">Выберите тип</option>
        {Object.keys(skills).map(name=><option key={name}>{name}</option>)}
      </select>
    </label>
    {type!==' '&&<p>Оценка: Интеллект ({skills[type]}). Разделка: Ловкость ({skills[type]}).</p>}
    {volume===3&&<p>{privateTable<string>("src/components/HamundV2Appraisal.tsx#text@41bd23e9312cdb55")}</p>}
    {volume===2&&<label className="checkbox-label"><input type="checkbox" checked={magic} onChange={e=>setMagic(e.target.checked)}/>На тушу применено Выявление Уязвимостей · PDF87</label>}
    {!magic&&<>
      {/* Volume II RU5 explicitly gives 1 minute; Volume III original EN5 leaves it unspecified. */}
      <p>{volume===3?'Длительность оценки в общем правиле не указана.':'Оценка занимает одну минуту. Справочник Хамунда даёт преимущество на оценку (PDF85).'}</p>
      {volume===3&&<label className="checkbox-label">
        <input type="checkbox" checked={usingHandbook} onChange={e=>{setUsingHandbook(e.target.checked);setTotal('');onHarvestAdvantage?.(false);}}/>
        Оценщик использует Справочник Хамунда · PDF133
      </label>}
      {volume===3&&usingHandbook&&<V3AdvantageRoll
        label="Посчитать оценку с преимуществом"
        onTotal={value=>{setTotal(String(value));onHarvestAdvantage?.(false);}}/>}
      {knownChallenge==='<1'&&challenge===undefined&&<p>Подтверждён диапазон ПО меньше 1. Для оценки этого достаточно.</p>}
      <label className="roll-field">Подтверждённый ПО для оценки<input type="number" min="0" step="any" value={enteredChallenge} onChange={e=>{setChallenge(e.target.value);onHarvestAdvantage?.(false);}}/></label>
      {dc!==undefined&&<label className="roll-field">Итог оценки · СП {dc}<input type="number" value={total} onChange={e=>{setTotal(e.target.value);onHarvestAdvantage?.(false);}}/></label>}
    </>}
    <label className="checkbox-label"><input type="checkbox" checked={assists} onChange={e=>{setAssists(e.target.checked);onHarvestAdvantage?.(false);}}/>Оценщик разделывает сам или помогает до конца</label>
    {result!==undefined&&<p role="status">{result?'Оценка успешна.':'Оценка не удалась.'} {result&&assists?'Разделка с преимуществом: введите выбранный итог в поле разделки.':''}</p>}
    {result&&assists&&onHarvestAdvantage&&<button type="button" onClick={()=>onHarvestAdvantage(true)}>Учесть преимущество оценки</button>}
  </details>;
}
