import {anatomyStatus,anatomyLabels} from '../encyclopedia/anatomyStatus';
import {availableHelianaHarvestText as loadHelianaHarvestText} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { helianaCheckLabel, helianaComponentLabel, helianaCreatureTypeLabel } from '../data/helianaLabels';
import HelianaPreserveField from './HelianaPreserveField';
import HelianaTrade from './HelianaTrade';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import HelianaBroodmotherHarvest from './HelianaBroodmotherHarvest';
import HelianaKoboldzillaHarvest from './HelianaKoboldzillaHarvest';
import HelianaLooseTrophies from './HelianaLooseTrophies';
import HelianaSpecialHunts from './HelianaSpecialHunts';
import {parseHelianaTypeHarvest,saveHelianaHarvestText} from '../private/helianaHarvestCatalog';
import { lineKey, updateLine } from '../features/engine';
import { helianaHarvestSupplies, previewHelianaTypeHarvest, confirmHelianaTypeHarvest, helianaEssenceRow, helianaOozeFindRows } from '../rulesets/helianaHarvestInventory';
import { helianaHarvestProcedure } from '../rulesets/helianaHarvesting';
import { helianaElementalHarvestHazard } from '../rulesets/helianaHarvestHazards';
import { useWorkspace } from '../storage/WorkspaceProvider';

type Rows = ReturnType<typeof parseHelianaTypeHarvest>;
const sizes = privateTable<{ readonly tiny: string; readonly small: string; readonly medium: string; readonly large: string; readonly huge: string; readonly gargantuan: string; }>("src/components/BookHarvestHeliana.tsx#sizes@a545f6e4677f");

export default function BookHarvestHeliana({manageSources = false}: {manageSources?: boolean} = {}) {
  const [params] = useSearchParams();
  const [preview,showPreview]=useState<ReturnType<typeof previewHelianaTypeHarvest>>();
  const [custom,setCustom]=useState(false);
  const donor=custom?null:params.get('donor');
  const anatomy=(id:string)=>donor?anatomyStatus({id:donor},{id}):undefined;
  const { selected, saving, loading, commit } = useWorkspace();
  const [rows, setRows] = useState<Rows>([]);
  const [creatureType, setCreatureType] = useState<Rows[number]['creatureType']>('aberration');
  const [destruction, setDestruction] = useState('');
  const [size, setSize] = useState<keyof typeof sizes>('medium');
  const [solo, setSolo] = useState(false);
  const [plan, setPlan] = useState<string[]>([]);
  const [choice, setChoice] = useState('');
  const [challenge, setChallenge] = useState('');
  const [mythicChallenge, setMythicChallenge] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const types = [...new Set(rows.map(row => row.creatureType))];
  const cr = challenge === '' ? undefined : Number(challenge);
  const mythicCr = mythicChallenge === '' ? undefined : Number(mythicChallenge);
  const validCr = cr !== undefined && Number.isFinite(cr) && cr >= 0 &&
    (mythicCr === undefined || Number.isFinite(mythicCr) && mythicCr >= cr);
  const essence = validCr ? helianaEssenceRow(cr, mythicCr) : null;
  const [oozeRolls, setOozeRolls] = useState('');
  const [oozeDonor, setOozeDonor] = useState<'celestial' | 'fey' | 'fiend'>();
  const oozeFinds = creatureType === 'ooze' && oozeRolls.trim() ?
    { rolls: oozeRolls.trim().split(/[ ,]+/).map(Number), donor: oozeDonor } : undefined;
  let extra: Rows = [], oozeError = '';
  if (oozeFinds) {
    try { extra = helianaOozeFindRows(oozeFinds, rows); }
    catch (reason) { oozeError = String(reason); }
  }
  const options = [...rows.filter(row => row.creatureType === creatureType && anatomy(row.materialId)?.status!=='excluded'), ...new Map(extra.map(row => [row.materialId, row])).values(), ...(essence ? [essence] : [])];
  const chosenComponent = rows.find(row => row.materialId === choice);
  const extraLimit = extra.filter(row => row.materialId === choice).length;
  const reachedExtraLimit = extraLimit > 0 && plan.filter(id => id === choice).length >= extraLimit;
  const procedure = helianaHarvestProcedure(creatureType, size, solo);

  useEffect(() => {
    setCustom(false);showPreview(undefined);
    let active = true;
    loadHelianaHarvestText().then(text => {
      if (!active || !text) return;
      const saved = parseHelianaTypeHarvest(text);
      setRows(saved);
      const requested = saved.find(row => row.creatureType === params.get('helianaType') &&
        row.name === params.get('helianaComponent') &&
        anatomyStatus({id:params.get('donor')??''},{id:row.materialId})?.status!=='excluded');
      const requestedType = saved.find(row => row.creatureType === params.get('helianaType'));
      const initialRow = requested ?? requestedType ?? saved[0];
      if (initialRow) setCreatureType(initialRow.creatureType);
      const initialCr = params.get('helianaCr') ?? '';
      const [numerator, denominator] = initialCr.split('/');
      const normalizedCr = denominator === undefined ? Number(numerator) : Number(numerator)/Number(denominator);
      setChallenge(initialCr && Number.isFinite(normalizedCr) && normalizedCr >= 0 ? String(normalizedCr) : '');
      const initialSize = params.get('helianaSize');
      if (initialSize && Object.hasOwn(sizes,initialSize)) setSize(initialSize as keyof typeof sizes);
      const requestedEssence = params.get('helianaEssence');
      const initialEssence = requestedEssence && initialCr && Number.isFinite(normalizedCr) && normalizedCr >= 0 ? helianaEssenceRow(normalizedCr) : null;
      setChoice(requested?.materialId ?? initialEssence?.materialId ?? '');
      setPlan([]);
    }).catch(reason => { if (active) setError(String(reason)); });
    return () => { active = false; };
  }, [params]);

  async function loadFile(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const imported = await saveHelianaHarvestText(await file.text());
      setRows(imported);
      setCreatureType(imported[0].creatureType);
      setChoice('');
      setPlan([]);
      setMessage(`Загружено компонентов: ${imported.length}`);
    } catch (reason) { setError(String(reason)); }
    finally { setBusy(false); }
  }

  const supplies = selected?.entries.find(entry => lineKey(entry) === lineKey(helianaHarvestSupplies))?.quantity ?? 0;

  async function saveSupplies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy || saving || loading) return;
    const quantity = Number(new FormData(event.currentTarget).get('stock'));
    await commit(state => updateLine(state, selected.id, { ...helianaHarvestSupplies, quantity }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const write=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='save';
    if ((write&&!selected) || saving || busy || !!oozeError || !plan.length) return;
    const data = new FormData(event.currentTarget);
    if (!data.has('anatomyConfirmed')) return;
    showPreview(undefined);
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const attempt:Parameters<typeof previewHelianaTypeHarvest>[0]={
        creatureName: String(data.get('creature')),
        assessment: Number(data.get('assessment')), carving: Number(data.get('carving')),
        secondsAfterDeath: Number(data.get('elapsed')), diedWhileSoulbound: data.has('diedWhileSoulbound'), interrupted: data.has('interrupted'),
        diedOnHomePlane: data.has('home'), diedInMagicCircle: data.has('circle'),
        challenge: cr, activatedMythicChallenge: mythicCr,
        fireProtection: (['unknown', 'none', 'resistant', 'immune'] as const).find(value => data.get('fireProtection') === value),
        coldProtection: (['unknown', 'none', 'resistant', 'immune'] as const).find(value => data.get('coldProtection') === value),
        naturalRolls: data.get('assessmentDie') && data.get('carvingDie') ? {
          assessment: Number(data.get('assessmentDie')), carving: Number(data.get('carvingDie')),
        } : undefined,
        creatureHasAdditionalAttackDamage: data.has('specialDamage'),
        oozematCoatWornAndAttuned: data.has('oozematCoat'),
        corpseDamage: destruction === 'killing-blow' ? {
          mode: 'killing-blow', killingDamageType: String(data.get('lethalType')),
        } : destruction === 'challenge-rating' ? {
          mode: 'challenge-rating', cr: cr ?? NaN,
          damageSinceLongRest: [{ type: 'fire', hpDamage: Number(data.get('destructiveDamage')), vulnerable: false, resistant: false }],
          exactThreshold: (['ruins', 'preserves'] as const).find(value => value === data.get('exactThreshold')) ?? 'gm-decision',
        } : undefined,
        lethalOverflow: destruction === 'massive-damage' ? {
          remainingDamage: Number(data.get('overflowDamage')), maximumHp: Number(data.get('maximumHp')),
        } : undefined,
        salvagingDisadvantageApplied: data.has('salvagingDisadvantageApplied'),
        useSupplies: data.has('useSupplies'), orderedMaterialIds: plan, size, creatureType, oozeFinds,
        helpers: Array.from({ length: procedure.helpers }, (_, index) => ({
          proficiencyBonus: Number(data.get(`helper-${index}`)),
          proficient: data.has(`proficient-${index}`),
        })).filter(helper => helper.proficiencyBonus > 0),
      };
      if(!write||!selected){
        showPreview(previewHelianaTypeHarvest(attempt,rows));
        return;
      }
      const operationId=crypto.randomUUID();
      const saved=await commit(state=>confirmHelianaTypeHarvest(state,selected.id,operationId,attempt,rows,new Date().toISOString()));
      if (saved) { setMessage('Разделка записана в историю кампании'); setPlan([]); }
    } catch(reason){setError((reason instanceof Error?reason.message:String(reason)).replace(/ · PDF [0-9]+/g,''))}
    finally { setBusy(false); }
  }

  let dc = 0;
  if (manageSources) return <><section className="panel stack">
    <h2>Импорт таблиц</h2>
<details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Приватные таблицы (.json)
      <input type="file" accept=".json,application/json" disabled={busy} onChange={event => {
        void loadFile(event.target.files?.[0]);
        event.target.value = '';
      }}/>
    </label></details>
    <p>После импорта откройте бестиарий или мастерскую.</p>
  </section>{error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}</>;
  return <><section className="panel" hidden={!!params.get("helianaHunt")||!!params.get("helianaTrophy")}>
    <h2>Разделка Heliana</h2>
    {manageSources && <details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Приватные таблицы (.json)
      <input type="file" accept=".json,application/json" disabled={busy} onChange={event => {
        void loadFile(event.target.files?.[0]);
        event.target.value = '';
      }}/>
    </label></details>}
    {error && <p className="error-banner" role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
    {selected && <details>
      <summary>Запас расходников разделки</summary>
      <p>В запасе {supplies} зм · {supplies / 50} фунта.</p>
      <form onSubmit={saveSupplies}>
        <label className="roll-field">Фактический запас (зм)<input name="stock" type="number" min="0" step="0.01" required/></label>
        <button disabled={busy || saving || loading}>Записать запас</button>
      </form>
    </details>}
    {!!rows.length && <form onChange={()=>showPreview(undefined)} onSubmit={submit} key={params.toString()}>
      <p>{selected ? `Кампания: ${selected.name}` : 'Справочный расчёт без кампании. Добыча и расходы не записываются.'}</p>
      <label className="roll-field">Существо<input name="creature" onChange={()=>{if(donor){setCustom(true);setChoice('');setPlan([])}}} defaultValue={params.get('helianaCreature') ?? ''} required/></label>
      <label className="roll-field">Тип<select value={creatureType} onChange={event => {
        setCustom(true);setCreatureType(event.target.value as typeof creatureType);
        setPlan([]);
        setChoice('');
      }}>{types.map(type => <option key={type} value={type}>{helianaCreatureTypeLabel(type)}</option>)}</select></label>
      {creatureType === 'ooze' && <details>
        <summary>Случайные находки в слизи</summary>
        <label className="roll-field">Броски d100 по порядку
          <input value={oozeRolls} onChange={event => {
            setOozeRolls(event.target.value); setPlan([]); setChoice('');
          }}/>
        </label>
        <p>97–99 добавляет два броска, 100 — три.</p>
        <label className="roll-field">Подходящий тип для 36–37
          <select value={oozeDonor ?? ''} onChange={event => {
            setOozeDonor((['celestial', 'fey', 'fiend'] as const).find(type => type === event.target.value));
            setPlan([]); setChoice('');
          }}>
            <option value="">Выберите тип</option><option value="celestial">Небожитель</option>
            <option value="fey">Фея</option><option value="fiend">Исчадие</option>
          </select>
        </label>
        {oozeError && <p role="status">{oozeError}</p>}
      </details>}
      <label className="roll-field">Размер<select value={size} onChange={event => setSize(event.target.value as typeof size)}>
        {Object.entries(sizes).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <p>Время разделки: {procedure.minutes} мин · Навык: {helianaCheckLabel(procedure.assessment.skill)}</p>
      <label><input type="checkbox" checked={solo} onChange={event => setSolo(event.target.checked)}/> Обе проверки делает один персонаж</label>
      {solo && <p>{privateTable<string>("src/components/BookHarvestHeliana.tsx#text@bffe4496a3866ef8")}</p>}
      <details>
        <summary>Черты, влияющие на проверки</summary>
        <p>{privateTable<string>("src/components/BookHarvestHeliana.tsx#text@599ee050208536d8")}</p>
        <p>Примените черты при броске и введите итог проверки с учётом этих бонусов.</p>
      </details>
      {procedure.carving.allowsSpellcastingAbility &&
        <p>{privateTable<string>("src/components/BookHarvestHeliana.tsx#text@bf44f7c6f43bf23e")}</p>}
      <p>Учитывайте заклинания и магические эффекты, только если они действуют на участника все {procedure.minutes} мин разделки.</p>
      <details open={params.has('helianaEssence') || undefined}>
        <summary>Эссенция по показателю опасности</summary>
        <label className="roll-field">ПО существа
          <input type="number" min="0" step="any" value={challenge} onChange={event => {
            setChallenge(event.target.value);
            setPlan(plan.filter(id => !id.startsWith('heliana:essence:')));
            setChoice('');
          }}/>
        </label>
        <label className="roll-field">ПО при активированной мифической черте
          <input type="number" min={validCr ? cr : 0} step="any" value={mythicChallenge} onChange={event => {
            setMythicChallenge(event.target.value);
            setPlan(plan.filter(id => !id.startsWith('heliana:essence:')));
            setChoice('');
          }}/>
        </label>
        {essence && <p>{helianaComponentLabel(essence.name)} · СЛ {essence.componentDc}</p>}
      </details>
      {donor&&<small>Выбор учитывает анатомию из бестиария. Если изменить имя или тип, откроется общая таблица и очередь очистится.</small>}
      <label className="roll-field">Компонент<select value={choice} onChange={event => setChoice(event.target.value)}>
        <option value="">Выберите компонент</option>
        {options.map(row => <option key={row.materialId} value={row.materialId}>{helianaComponentLabel(row.name)} · СЛ {row.componentDc}{anatomy(row.materialId)?' · '+anatomyLabels[anatomy(row.materialId)!.status]:''}</option>)}
      </select></label>
      {choice&&anatomy(choice)&&<p>{anatomy(choice)?.reason}</p>}
      {chosenComponent && options.some(row => row.materialId === choice) &&
        <Link to={`/workshop?${new URLSearchParams({
          helianaType: chosenComponent.creatureType, helianaComponent: chosenComponent.name,
        })}`}>Рецепты с этим компонентом</Link>}
      <button type="button" disabled={!options.some(row=>row.materialId===choice) || busy || reachedExtraLimit || (choice === essence?.materialId && plan.includes(choice))}
        onClick={() => {showPreview(undefined);setPlan([...plan, choice])}}>Добавить в порядок добычи</button>
      <ol>{plan.map((id, index) => {
        const row = options.find(option => option.materialId === id)!;
        const hazard = helianaElementalHarvestHazard(id);
        dc += row.componentDc;
        return <li key={`${id}:${index}`}>{helianaComponentLabel(row.name)} · СЛ {dc}
          {hazard && <small> · При провале мастер может применить {hazard.effect}, спасбросок СЛ {hazard.dc}</small>}
          {' '}<button type="button" disabled={busy}
          aria-label={`Убрать позицию ${index + 1}`} onClick={() => {showPreview(undefined);setPlan(plan.filter((_, i) => index !== i))}}>×</button></li>;
      })}</ol>
      <p>Введите итоги двух проверок со всеми модификаторами. Бонусы помощников прибавятся отдельно.</p>
      <label className="roll-field">Оценка (Интеллект)<input name="assessment" type="number" required/></label>
      <label className="roll-field">Разделка ({procedure.carving.allowsSpellcastingAbility ? 'Ловкость или заклинательная характеристика' : 'Ловкость'})
        <input name="carving" type="number" required/></label>
      <label className="roll-field">Секунд после смерти<input name="elapsed" type="number" min="0" defaultValue="0" required/></label>
      <HelianaPreserveField/>
      {procedure.helpers > 0 && <details>
        <summary>Помощники (до {procedure.helpers})</summary>
        <p>{privateTable<string>("src/components/BookHarvestHeliana.tsx#text@76db5d35b0a6593d")}</p>
        {Array.from({ length: procedure.helpers }, (_, index) => <div key={index}>
          <label className="roll-field">Бонус помощника {index + 1}
            <input name={`helper-${index}`} type="number" min="0" step="1" placeholder="Нет помощника"/>
          </label>
          <label><input name={`proficient-${index}`} type="checkbox"/> Владеет навыком {helianaCheckLabel(procedure.assessment.skill)} или имеет черту «Знаток разделки»</label>
        </div>)}
      </details>}
      <details>
        <summary>Необязательное разрушение туши</summary>
        <label className="roll-field">Правило
          <select value={destruction} onChange={event => setDestruction(event.target.value)}>
            <option value="">Выключено</option><option value="killing-blow">Последний удар</option>
            <option value="challenge-rating">Накопленный разрушительный урон</option>
            <option value="massive-damage">Массивный урон</option>
          </select>
        </label>
        {destruction === 'killing-blow' && <label className="roll-field">Тип последнего удара
          <select name="lethalType"><option value="other">Другой</option><option value="acid">Кислота</option>
            <option value="fire">Огонь</option><option value="necrotic">Некротическая энергия</option>
          </select>
        </label>}
        {destruction === 'challenge-rating' && <>
          <p>{privateTable<string>("src/components/BookHarvestHeliana.tsx#text@03e72085a5b2841b")}</p>
          <label className="roll-field">Разрушительный урон<input name="destructiveDamage" type="number" min="0" required/></label>
          <label className="roll-field">Решение при точном пороге 10 × ПО
            <select name="exactThreshold"><option value="">Решить при необходимости</option>
              <option value="ruins">Туша разрушена</option><option value="preserves">Туша цела</option>
            </select>
          </label>
        </>}
        {destruction === 'massive-damage' && <>
          <label className="roll-field">Остаток урона после снижения хитов до 0<input name="overflowDamage" type="number" min="0" required/></label>
          <label className="roll-field">Максимум хитов существа<input name="maximumHp" type="number" min="1" required/></label>
        </>}
        {destruction && <label><input name="salvagingDisadvantageApplied" type="checkbox"/> {privateTable<string>("src/components/BookHarvestHeliana.tsx#text@5db3c76bcda64709")}</label>}
      </details>
      <details>
        <summary>Последствия проверок</summary>
        <p>{privateTable<string>("src/components/BookHarvestHeliana.tsx#text@19425443d4c50dbe")}</p>
        <label className="roll-field">d20 оценки<input name="assessmentDie" type="number" min="1" max="20"/></label>
        <label className="roll-field">d20 разделки<input name="carvingDie" type="number" min="1" max="20"/></label>
        <label><input name="specialDamage" type="checkbox"/> Атаки существа наносят дополнительный урон</label>
        {selected?.entries.some(row => row.materialId === 'heliana:enchanted:oozemat-coat' && row.instance) && <label><input name="oozematCoat" type="checkbox"/> {privateTable<string>("src/components/BookHarvestHeliana.tsx#text@08b7ddfbd08da04d")}</label>}
      </details>
      <label><input name="useSupplies" type="checkbox"/> Учитывать расходники за компоненты, к которым приступили</label>
      <label><input name="interrupted" type="checkbox"/> Разделку прерывали</label>
      {plan.includes('heliana:dragon:breath-sac') && <label className="roll-field">Защита дракона от огня
        <select name="fireProtection">
          <option value="unknown">Неизвестна</option><option value="none">Отсутствует</option>
          <option value="resistant">Сопротивление</option><option value="immune">Иммунитет</option>
        </select>
      </label>}
      {plan.includes('heliana:dragon:breath-sac') && <label className="roll-field">Защита дракона от холода
        <select name="coldProtection">
          <option value="unknown">Неизвестна</option><option value="none">Отсутствует</option>
          <option value="resistant">Сопротивление</option><option value="immune">Иммунитет</option>
        </select>
      </label>}
      {(creatureType === 'celestial' || creatureType === 'fiend') && <div>
        <label><input name="home" type="checkbox"/> Существо погибло на родном плане</label>
        <label><input name="circle" type="checkbox"/> Существо погибло в магическом круге</label>
      </div>}
      <label className="checkbox-label"><input type="checkbox" name="anatomyConfirmed" required/>Мастер подтвердил наличие выбранных компонентов и пригодность туши</label>
      <div className="action-row">
       <button type="submit" className="primary" value="preview" disabled={!plan.length || !!oozeError || busy || loading || saving}>Рассчитать без записи</button>
       {selected&&<button type="submit" value="save" disabled={!plan.length || !!oozeError || busy || loading || saving}>Записать разделку</button>}
      </div>
      {preview&&<section className="panel stack" role="status">
        <h3>Расчёт без записи · итог {preview.result.total}</h3>
        <p>Помощь +{preview.result.helperBonus} · {preview.result.minutes} мин · расходники {preview.suppliesGp} зм</p>
        {preview.result.degraded&&<p>Компоненты испортились.</p>}
        <ol>{preview.result.rows.map((r,i)=><li key={i}>{helianaComponentLabel(preview.chosen[i].name)} · СЛ {r.harvestDc} · {r.harvested?'получено':r.started?'не удалось извлечь':'не приступали'}</li>)}</ol>
        {preview.consequences.specialDamageRoles.map(role=><p key={role}>Особый урон · {role==='assessment'?'оценка':'извлечение'}</p>)}
        {preview.consequences.volatileCandidates.map((r,i)=><p key={i}>Возможная реакция · {helianaComponentLabel(preview.chosen.find(c=>c.materialId===r.materialId)!.name)}</p>)}
      </section>}
    </form>}
  </section><div hidden={!!params.get('helianaHunt')&&params.get('helianaHunt')!=='broodmother'||!!params.get('helianaTrophy')}><HelianaBroodmotherHarvest typeCatalog={rows}/></div><div hidden={!!params.get('helianaHunt')&&params.get('helianaHunt')!=='koboldzilla'||!!params.get('helianaTrophy')}><HelianaKoboldzillaHarvest typeCatalog={rows}/></div><div hidden={['broodmother','koboldzilla'].includes(params.get('helianaHunt')??'')||!!params.get('helianaTrophy')}><HelianaSpecialHunts typeCatalog={rows}/></div><div hidden={!!params.get('helianaHunt')}><HelianaLooseTrophies/></div></>;
}
