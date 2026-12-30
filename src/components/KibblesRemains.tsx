import {CheckHelp} from './FieldGuide';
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
    {preset&&mode!=='exotic'&&<strong>{mode==='exotic'?exoticType:type} · ПО {remainsBandLabels[band]}</strong>}
    {!preset&&creature && <p><strong>{creature}</strong></p>}
    {mode==='exotic'?<>
    <p>{exoticType} · ПО {remainsBandLabels[band]} · пригодность туши подтверждает мастер. {exoticType==='Нежить'&&'Для нежити нужно его разрешение.'} Обычно 10 минут. При второй разделке той же туши — помеха.</p>
    <div className="steps"><div>① Проверка · СЛ {exotic.dc}
    {(exoticType==='Аберрация'||exoticType==='Дракон / Великан / Монстр'&&(!preset||params.get('donorType')==='giant'))?<small>Навык и характеристику уточните у мастера. {exoticType!=='Аберрация'&&'Для драконов и монстров — Мудрость (Медицина), для великана — решение мастера.'} к20 + модификатор + бонус мастерства при владении.</small>:exoticType==='Дракон / Великан / Монстр'?<CheckHelp ability="Мудрость" skill="Медицина"/>:<CheckHelp ability="Интеллект" skill={exoticType==='Растение'?'Природа':'Магия'}/>}</div>
    <div>② Выберите добычу<small>При успехе бросьте к100 по таблице. При провале добычи нет, к100 не нужен.</small></div>
    <div>③ Определите количество<small>Бросайте указанный кубик только для переменного количества. Остальные значения берите из строки.</small></div></div></>:<div className="remains-key"><strong>1 минута</strong><strong>Без проверки навыка</strong><span>Если остались магические следы, бросьте <b>к100</b>. Найдите результат и количество в таблице для этого типа и ПО.</span></div>}

    {records&&<details open><summary>Добыча по результату к100</summary>
     {rollRanges(n=>mode==='exotic'?kibblesExotic(exoticType,band,exotic.dc,n).drop:kibblesRemains(type,band,n)).map(({from,to,drop})=>{
      const range=from===to?String(from):from+'–'+to;
      return drop?<HarvestYields key={from+drop.id} records={records} id={drop.id} name={drop.name} label={range+' · '+(drop.die?'1к'+drop.die:'1 шт.')}/>:<p key={from}>{range} · нет добычи</p>;
     })}
    </details>}
    <details open={!preset} className="optional-roll"><summary>Рассчитать добычу</summary><fieldset disabled={saved || saving}>
      <legend>{preset?'Броски':'Существо'}</legend>
      {!preset&&<>
      <label className="roll-field">Способ<select disabled={!!preset} value={mode} onChange={e => { setMode(e.target.value); setCheck('');setRoll(''); setAmount(''); }}>
        <option value="remains">Экзотические останки</option><option value="exotic">Экзотическая разделка</option>
      </select></label>
      {mode === 'exotic' ? <label className="roll-field">Тип<select disabled={!!preset} value={exoticType} onChange={e => {setAmount('');setCheck('');setRoll(''); setExoticType(exoticTypes.find(value=>value===e.target.value) ?? exoticTypes[0]);}}>
        {exoticTypes.map(value => <option key={value}>{value}</option>)}
      </select></label> :
      <label className="roll-field">Тип<select disabled={!!preset} value={type} onChange={e => {setRoll("");setType(e.target.value as typeof type)}}>
        {remainsTypes.map(value => <option key={value}>{value}</option>)}
      </select></label>}
      <label className="roll-field">Показатель опасности<select disabled={!!preset} value={band} onChange={e => {setCheck("");setRoll("");setAmount("");setBand(parseRemainsBand(e.target.value))}}>
        {Object.entries(remainsBandLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      </>}
      {mode === 'exotic' && <label className="roll-field">Итог проверки · СЛ {exotic.dc}<input type="number" value={check} onChange={e => {setCheck(e.target.value); setRoll("");setAmount("")}}/></label>}
      {mode==='exotic'&&<CheckRoll dc={exotic.dc} ability={exoticType==='Аберрация'||exoticType==='Дракон / Великан / Монстр'&&(!preset||params.get('donorType')==='giant')?undefined:exoticType==='Дракон / Великан / Монстр'?'Мудрость':'Интеллект'} skill={exoticType==='Дракон / Великан / Монстр'?'Медицина':exoticType==='Растение'?'Природа':'Магия'} onRoll={v=>{setCheck(v);setRoll('');setAmount('')}} onSequence={score=>{
        setCheck(score);
        const r=+score>=exotic.dc?1+Math.floor(Math.random()*100):0;
        setRoll(r?String(r):'');
        const sides=r?kibblesExotic(exoticType,band,+score,r).drop?.die:undefined;
        setAmount(sides?String(1+Math.floor(Math.random()*sides)):'');
      }}/>}
      {!((mode === 'exotic') && failed) && <><label className="roll-field">Результат к100 · строка добычи<input type="number" min="1" max="100" step="1" value={roll} onChange={e => {setRoll(e.target.value);setAmount("")}}/></label>
      <button className="quiet-button" onClick={() => {setRoll(String(1+Math.floor(Math.random()*100)));setAmount("")}}>Бросить к100</button></>}
      {die && <label className="roll-field">{loot?.name} · количество (1к{die})<input type="number" min="1" max={die} value={amount} onChange={e => setAmount(e.target.value)}/><button className="quiet-button" onClick={() => setAmount(String(1+Math.floor(Math.random()*die)))}>Бросить к{die}</button></label>}
    </fieldset>
    {valid&&mode==="exotic"&&<small>Проверка {check} против СЛ {exotic.dc} · {failed?"провал, добычи нет":"успех · к100 → "+total+(die?" · к"+die+" → "+count:"")}</small>}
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
