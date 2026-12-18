import { privateTable } from "../privateRuntime/tables";
import { helianaComponentLabel } from '../data/helianaLabels';
import HelianaPreserveField from './HelianaPreserveField';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { helianaBroodmotherRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { confirmHelianaBroodmotherHarvest, helianaBroodmotherEssence, helianaBroodmotherGenericParts, resolveHelianaBroodmotherHarvest } from '../rulesets/helianaBroodmother';
import { useWorkspace } from '../storage/WorkspaceProvider';

type Attempt = Parameters<typeof resolveHelianaBroodmotherHarvest>[0];
const options = privateTable<{ readonly eye: string; readonly tentacle: string; readonly 'broodling-sac': string; readonly hide: string; }>("src/components/HelianaBroodmotherHarvest.tsx#options@77a637613faf");

export default function HelianaBroodmotherHarvest({ typeCatalog }: { typeCatalog: NonNullable<Attempt['typeCatalog']> }) {
  const [encounterId, setEncounterId] = useState(() => crypto.randomUUID());
  const [params] = useSearchParams();
  const { selected, loading, saving, commit } = useWorkspace();
  const [solo, setSolo] = useState(false);
  const [helperCount, setHelperCount] = useState(0);
  const [level, setLevel] = useState<Attempt['huntLevel']>(() => {
    const value = Number(params.get('helianaLevel'));
    return params.get('helianaHunt') === 'broodmother' && (value === 11 || value === 17) ? value : 5;
  });
  const [mythic, setMythic] = useState(false);
  const [rotten, setRotten] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState<ReturnType<typeof resolveHelianaBroodmotherHarvest>>();
  const [plan, setPlan] = useState<Attempt['orderedParts']>([]);
  const fromBrood=params.get('helianaHunt')==='broodmother';
  const requested=fromBrood?params.get('helianaPart'):null;
  const tier=fromBrood?params.get('helianaEssence'):null;
  const [part, setPart] = useState<Attempt['orderedParts'][number]>(()=>{
    if(requested&&Object.hasOwn(options,requested))return requested as keyof typeof options;
    if(tier&&level!==5&&[false,...(level===17?[true]:[])].some(active=>
      helianaBroodmotherEssence(level,active)?.materialId==='heliana:essence:'+tier))return 'essence';
    return 'eye';
  });
  const essence = helianaBroodmotherEssence(level, mythic);
  const generic = helianaBroodmotherGenericParts(typeCatalog);
  const labels = new Map<string, string>([
    ...Object.entries(options) as [string, string][],
    ...generic.map(row => [row.materialId, `${helianaComponentLabel(row.name)} · СЛ ${row.componentDc} · PDF ${row.pdfPage}`] as [string, string]),
    ...(essence ? [['essence', `${helianaComponentLabel(essence.name)} · СЛ ${essence.componentDc}`] as [string, string]] : []),
  ]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || loading || saving || pending) return;
    const data = new FormData(event.currentTarget);
    const activeHarvest = Boolean(plan.length && !rotten);
    const helpers = activeHarvest ? Array.from({ length: helperCount }, (_, index) => ({
      proficiencyBonus: Number(data.get(`helper-bonus-${index}`)),
      proficient: data.has(`helper-proficient-${index}`),
    })) : [];
    const participants = activeHarvest ? Array.from({ length: (solo ? 1 : 2) + helpers.length }, (_, index) => {
      const save = data.get(`save-${index}`);
      return { handlingTotal: Number(data.get(`handling-${index}`)), constitutionSaveTotal: save === '' ? undefined : Number(save) };
    }) : [];
    const attempt: Attempt = {
      huntLevel: level, mythicActivated: mythic, corpse: rotten ? 'first' : 'reborn', collectDetachedEye: data.has('detached'),
      orderedParts: plan, participants, solo, helpers, typeCatalog,
      assessment: Number(data.get('assessment')), carving: Number(data.get('carving')),
      secondsAfterDeath: Number(data.get('seconds')), diedWhileSoulbound: data.has('diedWhileSoulbound'), useSupplies: data.has('useSupplies'), interrupted: data.has('interrupted'),
    };
    setPending(true);
    setNotice('');
    setPreview(undefined);
    try {
      const result = resolveHelianaBroodmotherHarvest(attempt);
      setPreview(result);
      if (result.status === 'save-required') return;
      const operationId = crypto.randomUUID();
      const saved = await commit(state => confirmHelianaBroodmotherHarvest(
        state, selected.id, operationId, String(data.get('encounter')), attempt, new Date().toISOString()));
      if (saved) { setPlan([]); setNotice('Добыча и результат записаны в кампанию.'); }
    } catch (reason) { setNotice(String(reason)); }
    finally { setPending(false); }
  }

  const recipeLink = Object.entries(helianaBroodmotherRecipeLinks).find(([component]) => component === part)?.[1];

  return <details className="panel" id="heliana-broodmother" open={params.get('helianaHunt') === 'broodmother' ? true : undefined}>
    <summary>Heliana · охота на Праматерь</summary>
    <p>{privateTable<string>("src/components/HelianaBroodmotherHarvest.tsx#text@ee3d5391db9eccf4")}</p>
    <form onSubmit={event => void submit(event)}>
      <input type="hidden" name="encounter" value={encounterId} readOnly/><button type="button" className="quiet-button" disabled={saving} onClick={event=>{setEncounterId(crypto.randomUUID());event.currentTarget.form?.reset();}}>Новая встреча</button>
      <label className="roll-field">Уровень охоты<select name="level" value={level} onChange={event => {
        setLevel(Number(event.target.value) as Attempt['huntLevel']);
        setMythic(false);
        setPlan(plan.filter(id => id !== 'essence'));
        setPart('eye');
      }}><option>5</option><option>11</option><option>17</option></select></label>
      <label><input type="checkbox" checked={rotten} onChange={event => setRotten(event.target.checked)}/> Первая, уже сгнившая туша</label>
      {!rotten && <>
        {requested==='detached-eye'&&<p className="note">Отделённый глаз забирают отдельно. Отметьте его ниже, если хотите забрать. В очередь разделки добавлять его не нужно.</p>}
        <label><input type="checkbox" name="detached"/> Забрать отделившийся глаз · СЛ 0</label>
        {level === 17 && <label><input type="checkbox" checked={mythic}
          onChange={event => setMythic(event.target.checked)}/> Мифическая черта активировалась</label>}
        {part==='essence'&&tier&&essence?.materialId!=='heliana:essence:'+tier&&<p className="note" role="status">При выбранных условиях получается другая эссенция. Укажите, сработала ли мифическая черта в этой охоте.</p>}
        <label className="roll-field">Компонент<select value={part} onChange={event => setPart(event.target.value as typeof part)}>
          {[...labels].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        {recipeLink && <Link to={`/workshop?helianaRecipe=${recipeLink.recipeId}`}>Связанный рецепт · PDF 367</Link>}
        <button type="button" disabled={part === 'essence' && plan.includes('essence')} onClick={() => setPlan([...plan, part])}>Добавить компонент</button>
        <ol>{plan.map((id, index) => <li key={index}>{labels.get(id)} <button type="button"
          aria-label={`Убрать позицию ${index + 1}`} onClick={() => setPlan(plan.filter((_, i) => i !== index))}>×</button></li>)}</ol>
        {!!plan.length && <>
          <label><input type="checkbox" checked={solo} onChange={event => setSolo(event.target.checked)}/> Один участник делает обе проверки. Обычно с помехой, «Знаток разделки» её снимает · PDF 226</label>
          <label className="roll-field">Оценка · Интеллект (Магия)<input name="assessment" type="number" required/></label>
          <label className="roll-field">Разделка · Ловкость или заклинательная характеристика (Магия)<input name="carving" type="number" required/></label>
          <label className="roll-field">Секунд после гибели<input name="seconds" type="number" min="0" defaultValue="0" required/></label>
          <HelianaPreserveField/>
      <label><input name="useSupplies" type="checkbox"/> Списать расходники за начатые компоненты · PDF 96</label>
          <label><input name="interrupted" type="checkbox"/> Разделку прерывали</label>
          <label className="roll-field">Число помощников
            <select value={helperCount} onChange={event => setHelperCount(Number(event.target.value))}>
              {[0, 1, 2, 3, 4].map(count => <option key={count}>{count}</option>)}
            </select>
          </label>
          <p>Учитывайте помощников, которые участвовали во всей разделке.</p>
          {Array.from({ length: (solo ? 1 : 2) + helperCount }, (_, index) => {
            const helperIndex = index - (solo ? 1 : 2);
            return <fieldset key={index}>
            <legend>{helperIndex >= 0 ? `Помощник ${helperIndex + 1}` :
              solo ? 'Оценка и разделка' : index === 0 ? 'Оценка' : 'Разделка'}</legend>
            {helperIndex >= 0 && <>
              <label className="roll-field">Бонус мастерства
                <input name={`helper-bonus-${helperIndex}`} type="number" min="0" step="1" required/>
              </label>
              <label><input name={`helper-proficient-${helperIndex}`} type="checkbox"/> Владеет навыком Магия или имеет черту «Знаток разделки»</label>
            </>}
            <label className="roll-field">Ловкость (Ловкость рук)<input name={`handling-${index}`} type="number" required/></label>
            <label className="roll-field">Спасбросок Телосложения при контакте<input name={`save-${index}`} type="number"/></label>
          </fieldset>;
          })}
        </>}
      </>}
      <button className="primary" disabled={!selected || saving || loading || pending}>Записать добычу Праматери</button>
    </form>
    {notice && <p role="status">{notice}</p>}
    {preview?.hazards.map((hazard, index) => <p key={index}>Участник {index + 1}: {
      hazard.status === 'save-required' ? `нужен спасбросок Телосложения СЛ ${hazard.dc}` :
        hazard.status === 'diseased' ? `заболел · PDF 530/532 · яйца: ${hazard.eggs ?? 'нет'}` :
          hazard.status === 'no-contact' ? 'контакта не было' : 'спасбросок успешен'
    }</p>)}
  </details>;
}
