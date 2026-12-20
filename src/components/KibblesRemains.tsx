import CheckRoll from './CheckRoll';
import type {PlayerRecord} from '../player/catalog';
import HarvestYields,{rollRanges} from './HarvestYields';
import { exoticTypes, kibblesExotic } from '../rulesets/kibblesExotic';
import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {recordKibblesLoot, kibblesRemains, remainsTypes, remainsBandLabels, parseRemainsBand} from '../rulesets/kibblesRemains';

export default function KibblesRemains({preset,records}:{records?:PlayerRecord[];preset?:URLSearchParams}) {
  const {selected, state, commit, saving} = useWorkspace();
  const [search] = useSearchParams();
  const params=preset??search;
  const creature = params.get('creature')?.trim();
  const [mode, setMode] = useState(params.get('method') === 'exotic' ? 'exotic' : 'remains');
  const [exoticType, setExoticType] = useState(() => exoticTypes.find(value => value === params.get('type')) ?? exoticTypes[0]);
  const [check, setCheck] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState(() => remainsTypes.find(value => value === params.get('type')) ?? remainsTypes[0]);
  const [band, setBand] = useState(() => parseRemainsBand(params.get('band')));
  const [roll, setRoll] = useState('');
  const [id, setId] = useState(() => crypto.randomUUID());
  const saved = state.campaigns.some(c => c.history.some(h => h.id === id));
  const total = Number(roll);
  const rolled = Number.isInteger(total) && total >= 1 && total <= 100;
  const exotic = kibblesExotic(exoticType, band, check.trim() ? Number(check) : NaN, total);
  const failed = !!check.trim() && Number.isFinite(Number(check)) && Number(check) < exotic.dc;
  const loot = mode === 'exotic' ? exotic.drop : rolled ? kibblesRemains(type, band, total) : null;
  const die = mode === 'exotic' ? exotic.drop?.die : undefined;
  const count = die ? Number(amount) : 1;
  const valid = mode === 'remains' ? rolled : failed || exotic.valid && (!die || Number.isInteger(count) && count >= 1 && count <= die);
  return <section className="panel stack">
    {!preset&&<h2>Добыча · Кибблз</h2>}
    {preset&&<strong>{mode==='exotic'?exoticType:type} · ПО {remainsBandLabels[band]}</strong>}
    {!preset&&creature && <p><strong>{creature}</strong></p>}
    {preset&&mode==='exotic'?<p>Если туша пригодна для сбора, потратьте 10 минут. Проверка · {['Конструкт','Нежить'].includes(exoticType)?'Магия':exoticType==='Растение'?'Природа':exoticType==='Дракон / Великан / Монстр'?'Медицина':'навык уточняет мастер'} против СЛ {exotic.dc}. Бросьте к20, прибавьте модификатор характеристики навыка и бонус мастерства при владении. Если итог не ниже сложности, бросьте к100 для выбора добычи. Вторая разделка — с помехой.</p>:mode === 'remains' ? <p>Годится для существ, от которых остались только магические следы. Сбор занимает минуту и не требует проверки навыка. Бросьте к100 и найдите строку, в диапазон которой попал результат.</p> : <p>Обычно 10 минут. Мастер подтверждает пригодность туши и навык. Для драконов и монстров используется Медицина, для конструктов и подходящей нежити — Магия, для растений — Природа. При второй разделке той же туши введите итог с учётом помехи.</p>}
    {records&&<details open><summary>Добыча по результату к100</summary>
     {rollRanges(n=>mode==='exotic'?kibblesExotic(exoticType,band,exotic.dc,n).drop:kibblesRemains(type,band,n)).map(({from,to,drop})=>{
      const range=from===to?String(from):from+'–'+to;
      return drop?<HarvestYields key={from+drop.id} records={records} id={drop.id} name={drop.name} label={range+' · '+(drop.die?'1к'+drop.die:'1 шт.')}/>:<p key={from}>{range} · нет добычи</p>;
     })}
    </details>}
    <details open={!preset} className="optional-roll"><summary>Рассчитать добычу</summary><fieldset disabled={saved || saving}>
      <legend>{preset?'Броски':'Существо'}</legend>
      {!preset&&<>
      <label className="roll-field">Способ<select disabled={!!preset} value={mode} onChange={e => { setMode(e.target.value); setRoll(''); setAmount(''); }}>
        <option value="remains">Экзотические останки</option><option value="exotic">Экзотическая разделка</option>
      </select></label>
      {mode === 'exotic' ? <label className="roll-field">Тип<select disabled={!!preset} value={exoticType} onChange={e => {setAmount(''); setExoticType(exoticTypes.find(value=>value===e.target.value) ?? exoticTypes[0]);}}>
        {exoticTypes.map(value => <option key={value}>{value}</option>)}
      </select></label> :
      <label className="roll-field">Тип<select disabled={!!preset} value={type} onChange={e => setType(e.target.value as typeof type)}>
        {remainsTypes.map(value => <option key={value}>{value}</option>)}
      </select></label>}
      <label className="roll-field">Показатель опасности<select disabled={!!preset} value={band} onChange={e => setBand(parseRemainsBand(e.target.value))}>
        {Object.entries(remainsBandLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      </>}
      {mode === 'exotic' && <label className="roll-field">Итог проверки · СЛ {exotic.dc}<input type="number" value={check} onChange={e => setCheck(e.target.value)}/></label>}
      {mode==='exotic'&&<CheckRoll onRoll={setCheck}/>}
      {!((mode === 'exotic') && failed) && <><label className="roll-field">Результат к100<input type="number" min="1" max="100" step="1" value={roll} onChange={e => setRoll(e.target.value)}/></label>
      <button className="quiet-button" onClick={() => setRoll(String(1+Math.floor(Math.random()*100)))}>Бросить к100</button></>}
      {die && <label className="roll-field">{loot?.name} · количество (1к{die})<input type="number" min="1" max={die} value={amount} onChange={e => setAmount(e.target.value)}/><button className="quiet-button" onClick={() => setAmount(String(1+Math.floor(Math.random()*die)))}>Бросить к{die}</button></label>}
    </fieldset>
    {valid && <p role="status">{loot ? <Link className="text-link" to={'/materials?entry='+loot.id}>{loot.name} · {count} шт.</Link> : 'Добычи нет.'}</p>}
    {!selected && <p>Выберите кампанию для сохранения результата.</p>}
    <div className="action-row">
      <button className="action-button" disabled={!valid || !selected || saved || saving} onClick={() => {
        if (selected) void commit(current => recordKibblesLoot(current,selected.id,id,'kibbles-'+mode,[creature, mode==='exotic'?'Экзотическая разделка · '+exoticType:'Экзотические останки · '+type].filter(Boolean).join(' · '),mode==='exotic'?'10 минут':'1 минута',new Date().toISOString(),loot,count));
      }}>{saved ? 'Результат сохранён' : 'Подтвердить сбор'}</button>
      {saved && !preset && <button className="quiet-button" onClick={() => { setId(crypto.randomUUID()); setRoll(''); setCheck(''); setAmount(''); }}>Новое существо</button>}
    </div>
  </details>
  </section>;
}
