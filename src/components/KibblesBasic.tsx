import {CheckHelp} from './FieldGuide';
import CheckRoll from './CheckRoll';
import type {PlayerRecord} from '../player/catalog';
import HarvestYields from './HarvestYields';
import { useSearchParams } from 'react-router-dom';
import { resolveKibblesCoverModifier, kibblesElementLabels } from '../rulesets/kibblesBasic';
import {useState} from 'react';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {basicSizes,basicCovers,basicMaterials,kibblesBasicPlan,kibblesMeatGrades,upgradeKibblesMeat} from '../rulesets/kibblesBasic';
import {recordKibblesHarvest} from '../rulesets/kibblesRemains';

export default function KibblesBasic({preset,records}:{records?:PlayerRecord[];preset?:{name:string;size:string;type:string;challenge?:number}}) {
  const [params] = useSearchParams();
  const material=params.get('material') ?? '';
  const coverLink=/^kibbles-(sturdy|resistant-(fire|cold|acid|lightning|thunder)|dragon-(fire|cold|acid|lightning|thunder))-(hide|scales)$/.exec(material);
  const {selected,state,commit,saving} = useWorkspace();
  const [size,setSize] = useState<typeof basicSizes[number]>(basicSizes.find(x=>x===preset?.size)??'Средний');
  const [cover,setCover] = useState<typeof basicCovers[number]>(coverLink?.[4]==='scales'?'Чешуя':'Шкура');
  const [plant,setPlant] = useState(false);
  const [check,setCheck] = useState('');
  const [challenge,setChallenge] = useState(String(preset?.challenge??''));
  const [modifier,setModifier] = useState<'sturdy'|'resistant'|'dragon'>(coverLink?.[1].startsWith('resistant')?'resistant':coverLink?.[1].startsWith('dragon')?'dragon':'sturdy');
  const [resistance,setResistance] = useState(coverLink?.[2] ?? coverLink?.[3] ?? 'fire');
  const [dragon,setDragon] = useState(preset?.type==="dragon");
  const [sturdy,setSturdy] = useState(!!coverLink);
  const [armorClass,setArmorClass] = useState('');
  const [coverQuantity,setCoverQuantity] = useState('1');
  const [grade,setGrade] = useState('');
  const [upgradeCount,setUpgradeCount] = useState('1');
  const [amounts,setAmounts] = useState<Record<string,string>>({});
  const [id,setId] = useState(()=>crypto.randomUUID());
  const saved = state.campaigns.some(c=>c.history.some(h=>h.id===id));
  const plantApproval=preset?.type==='plant'&&!plant;
  const plan = kibblesBasicPlan(size,cover,plant||!!plantApproval);
  const attempted = !plantApproval && plan.dc !== null && plan.yields.length > 0 && check.trim() !== '' && Number.isFinite(Number(check));
  const passed = attempted && Number(check) >= plan.dc!;
  const drops = passed ? plan.yields.map(row=>({...row,quantity:row.fixed || Number(amounts[row.id])})) : [];
  const validBase = attempted && drops.every(row=>Number.isInteger(row.quantity) &&
    (row.fixed > 0 || row.quantity >= row.dice && row.quantity <= row.dice*row.sides));
  const meat = drops.find(row=>row.id===basicMaterials.meat.id);
  const meatLimit = meat && Number.isInteger(meat.quantity) ? Math.floor(meat.quantity/2) : 0;
  const chosenGrade = kibblesMeatGrades.find(row=>row.id===grade);
  let result: readonly {id:string;name:string;quantity:number}[] = drops;
  let upgradeError = '';
  if (validBase && grade && meatLimit > 0) {
    try { result = upgradeKibblesMeat(drops,grade,Number(upgradeCount),Number(challenge),Number(check),plan.dc!); }
    catch (error) { upgradeError = error instanceof Error ? error.message : String(error); }
  }
  const covering = !plant && (cover==='Шкура' || cover==='Чешуя')
    ? result.find(row=>row.id===(cover==='Шкура'?basicMaterials.hide.id:basicMaterials.scales.id)) : undefined;
  let coverError = '';
  let modifierFailed = false;
  if (validBase && sturdy && covering && covering.quantity >= 2) {
    try {
      const replacement = resolveKibblesCoverModifier({modifier,ordinaryQuantity:covering.quantity,
        replacementQuantity:Number(coverQuantity),challenge:challenge.trim()?Number(challenge):NaN,
        check:Number(check),baseDc:plan.dc!,cover:cover as 'Шкура'|'Чешуя',armorClass:armorClass.trim()?Number(armorClass):undefined,resistanceType:resistance,dragonConfirmed:dragon});
      modifierFailed = replacement.special === 0;
      if (replacement.special) result = [...result.map(row=>row===covering?{...row,quantity:replacement.ordinary}:row),
        {id:'kibbles-'+(modifier==='sturdy'?'sturdy':modifier==='dragon'?'dragon-'+resistance:'resistant-'+resistance)+'-'+(cover==='Шкура'?'hide':'scales'),
          name:(modifier==='sturdy'?'Прочная':modifier==='dragon'?'Драконья':'Стойкая')+' '+(cover==='Шкура'?'шкура':'чешуя')+(modifier==='sturdy'?'':' · '+kibblesElementLabels[resistance]),quantity:replacement.special}];
    } catch (error) { coverError=error instanceof Error?error.message:String(error); }
  }
  const valid = validBase && !upgradeError && !coverError;
  return <section className="panel stack">
    {preset?<div className="basic-guide">
      <div className="remains-key"><strong>{preset.size}</strong><strong>Обычно 10 минут</strong>{plan.yields.length>0&&<strong>СЛ {plan.dc}</strong>}</div>
      <p className="check-formula"><CheckHelp ability="Мудрость" skill="Выживание"/> · к20 + модификатор Мудрости + бонус мастерства при владении навыком.</p>
      <p>{preset.type==='plant'?'Сбор пищи с растения разрешает мастер.':'Мастер подтверждает пригодность туши. Выберите сохранившийся покров.'} Размер определяет СЛ и количество. При повторной разделке бросайте с помехой.</p>
      <p><strong>При успехе</strong> возьмите фиксированное количество и бросьте указанные кости для переменного. Бросок к100 не нужен. При провале добычи нет.</p>
    </div>:<><h2>Базовая разделка · Кибблз</h2><p>Для зверей, драконов и монстров. Мастер может разрешить сбор пищи с растения. Проверка Мудрости (Выживание), обычно 10 минут. При второй разделке той же туши учитывайте помеху.</p><div className="steps"><div>① Выберите покров<small>Размер определяет СЛ и выход. Мастер подтверждает пригодность туши.</small></div><div>② Проверьте успех<small>10 минут · ниже базовой СЛ добычи нет.</small></div><div>③ Найдите количество<small>После успеха бросайте только кубики из строк с переменным выходом. Фиксированное количество берите сразу, к100 не нужен.</small></div></div></>}
          {preset&&plan.yields.map(row=><div key={row.id}>
        {records?<HarvestYields records={records} id={row.id} name={row.name} label={'Выход · '+(row.fixed||row.dice+'к'+row.sides)}/>:<p>{row.name} · {row.fixed || row.dice+'к'+row.sides}</p>}
      </div>)}
    <fieldset disabled={saved || saving}>
      <legend>Туша и проверка</legend>
      {!preset&&<label className="roll-field">Размер<select disabled={!!preset} value={size} onChange={e=>{setSize(basicSizes.find(value=>value===e.target.value)??'Средний');setSturdy(false);setAmounts({});}}>
        {basicSizes.map(value=><option key={value}>{value}</option>)}
      </select></label>}
      {(!preset||preset.type==="plant")&&<label className="checkbox-label"><input type="checkbox" disabled={!!preset&&preset.type!=="plant"} checked={plant} onChange={e=>{setPlant(e.target.checked);setCheck('');setAmounts({});setSturdy(false);setAmounts({});}}/>Мастер разрешил собрать пищу с растения</label>}
      {!plant && !plantApproval && <label className="roll-field">Покров<select value={cover} onChange={e=>{setCover(basicCovers.find(value=>value===e.target.value)??'Без покрова');setSturdy(false);setModifier('sturdy');setAmounts({});}}>
        {basicCovers.map(value=><option key={value}>{value}</option>)}
      </select></label>}
    </fieldset>
    <details open={!preset} className="optional-roll"><summary>Рассчитать добычу</summary><fieldset disabled={saved||saving||plantApproval}>
      {plan.yields.length > 0 ? <label className="roll-field">Итог проверки · СЛ {plan.dc}
        <input type="number" value={check} onChange={e=>setCheck(e.target.value)}/>
      </label> : <p>Для выбранной туши в таблице нет добычи.</p>}
      {plan.yields.length>0&&<CheckRoll ability="Мудрость" skill="Выживание" dc={plan.dc??undefined} onRoll={setCheck} onSequence={total=>{
        setCheck(total);
        setAmounts(+total>=plan.dc!?Object.fromEntries(plan.yields.filter(r=>r.dice).map(r=>[r.id,String(Array.from({length:r.dice},()=>1+Math.floor(Math.random()*r.sides)).reduce((a,b)=>a+b,0))])):{});
      }}/>}
      {plan.yields.map(row=><div key={row.id}>
        {preset?null:records?<HarvestYields records={records} id={row.id} name={row.name} label={'Выход · '+(row.fixed||row.dice+'к'+row.sides)}/>:<p>{row.name} · {row.fixed || row.dice+'к'+row.sides}</p>}
        {passed && row.dice > 0 && <label className="roll-field">Количество: {row.name}
          <input type="number" min={row.dice} max={row.dice*row.sides} value={amounts[row.id]??''}
            onChange={e=>setAmounts({...amounts,[row.id]:e.target.value})}/>
        </label>}
      </div>)}
      {passed && plan.yields.some(row=>row.dice) && <button className="quiet-button" onClick={()=>{
        setAmounts(Object.fromEntries(plan.yields.filter(row=>row.dice).map(row=>[
          row.id,String(Array.from({length:row.dice},()=>1+Math.floor(Math.random()*row.sides)).reduce((a,b)=>a+b,0)),
        ])));
      }}>Бросить кубики количества</button>}
      {passed && meatLimit > 0 && <details>
        <summary>Особое мясо</summary>
        <label className="roll-field">ПО существа<input type="number" min="0" readOnly={preset?.challenge!==undefined} step="any" value={challenge} onChange={e=>setChallenge(e.target.value)}/></label>
        <label className="roll-field">Редкость<select value={grade} onChange={e=>setGrade(e.target.value)}>
          <option value="">Обычное мясо</option>
          {kibblesMeatGrades.map(row=><option key={row.id} value={row.id}>{row.name} · ПО от {row.minCr} · СЛ {plan.dc!+row.extraDc}</option>)}
        </select></label>
        {chosenGrade && <label className="roll-field">Заменить единиц обычного мяса<input type="number" min="1" max={meatLimit}
          value={upgradeCount} onChange={e=>setUpgradeCount(e.target.value)}/></label>}
        {upgradeError ? <p role="alert">{upgradeError}</p> : chosenGrade && Number(check) < plan.dc!+chosenGrade.extraDc &&
          <p>Повышенная СЛ не достигнута. Мясо остаётся обычным.</p>}
      </details>}
      {coverLink && (!covering || covering.quantity < 2) && <p>
        Для выбранного особого покрова нужны минимум две единицы шкуры или чешуи. Укажите фактический размер туши, итог проверки и количество добычи.
      </p>}
      {covering && covering.quantity>=2 && <details open={coverLink ? true : undefined}><summary>Особый покров</summary>
        <label><input type="checkbox" checked={sturdy} onChange={event=>setSturdy(event.target.checked)}/>Попытаться получить особый материал</label>
        {sturdy && <>
          <label className="roll-field">Свойство<select value={modifier} onChange={event=>setModifier(event.target.value as typeof modifier)}>
            <option value="sturdy">Прочный · СЛ +4</option><option value="resistant">Стойкий · СЛ +5</option>
            {cover==='Чешуя'&&<option value="dragon">Драконья чешуя · СЛ +8</option>}
          </select></label>
          {modifier!=='sturdy' && <label className="roll-field">Подтверждённое сопротивление<select value={resistance} onChange={event=>setResistance(event.target.value)}>
            <option value="fire">Огонь</option><option value="cold">Холод</option><option value="acid">Кислота</option><option value="lightning">Электричество</option><option value="thunder">Звук</option>
          </select></label>}
          {modifier==='dragon' && <label><input type="checkbox" checked={dragon} onChange={event=>setDragon(event.target.checked)}/>Разделывается дракон с указанным типом сопротивления</label>}

          <label className="roll-field">ПО существа<input type="number" readOnly={preset?.challenge!==undefined} step="any" value={challenge} onChange={event=>setChallenge(event.target.value)}/></label>
          <label className="roll-field">КД существа<input type="number" value={armorClass} onChange={event=>setArmorClass(event.target.value)}/></label>
          <label className="roll-field">Заменить единиц<input type="number" min="1" max={Math.floor(covering.quantity/2)} value={coverQuantity} onChange={event=>setCoverQuantity(event.target.value)}/></label>
          <p>{modifier==='dragon'?'ПО от 14.':modifier==='resistant'?'ПО от 8 и подтверждённое сопротивление стихии.':'ПО от 8 и КД от 16.'} Заменяется до половины покрова. При неудаче остаётся обычный материал. {modifier==='sturdy'?'Доспех получает +1 к КД.':modifier==='dragon'?'Доспех получает +1 к КД и соответствующее сопротивление.':'Доспех получает соответствующее сопротивление.'}</p>
          {coverError && <p role="alert">{coverError}</p>}
          {modifierFailed && <p role="status">Повышенная сложность не достигнута. Покров остаётся обычным.</p>}
        </>}
      </details>}
    </fieldset>
    {valid && result.length > 0 && <p role="status">{result.map(row=>row.name+' · '+row.quantity+' шт.').join(', ')}</p>}
    {attempted && !passed && <p role="status">Проверка не пройдена. Добычи нет.</p>}
    {!selected && <p>Выберите кампанию для сохранения результата.</p>}
    <div className="action-row">
      <button className="action-button" disabled={preset?.type==="plant"&&!plant || !valid || !selected || saved || saving} onClick={()=>{
        if (selected) void commit(current=>recordKibblesHarvest(current,selected.id,id,'kibbles-basic',
          [preset?.name,'Базовая разделка',size,sturdy && covering ?
            (modifier==='sturdy'?'Прочный покров':modifier==='dragon'?'Драконья чешуя':'Стойкий покров')+
            (modifier==='sturdy'?'':' · '+kibblesElementLabels[resistance])+
            (modifierFailed?' · повышенная СЛ не достигнута':'') : undefined].filter(Boolean).join(' · '),'10 минут',new Date().toISOString(),result));
      }}>{saved?'Результат сохранён':'Подтвердить разделку'}</button>
      {saved && !preset && <button className="quiet-button" onClick={()=>{setId(crypto.randomUUID());setCheck('');setAmounts({});setGrade('');setChallenge('');setUpgradeCount('1');setSturdy(false);setModifier('sturdy');setResistance('fire');setDragon(false);setArmorClass('');setCoverQuantity('1');}}>Новая туша</button>}
    </div>
  </details>
  </section>;
}
