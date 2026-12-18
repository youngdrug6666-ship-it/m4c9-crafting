import { privateTable } from "../privateRuntime/tables";
import HelianaRecipeName from './HelianaRecipeName';
import { helianaComponentLabel, helianaSizeLabel, helianaCheckLabel } from '../data/helianaLabels';
import HelianaPreserveField from './HelianaPreserveField';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { helianaSpecialHuntRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { confirmHelianaSpecialHunt, helianaSpecialHunts, helianaSpecialHuntVariants, helianaSpecialHuntGenericParts, helianaSpecialHuntTypes, type HelianaSpecialAttempt } from '../rulesets/helianaSpecialHunts';
import { helianaEssenceRow } from '../rulesets/helianaHarvestInventory';
import { helianaHarvestProcedure } from '../rulesets/helianaHarvesting';
import { useWorkspace } from '../storage/WorkspaceProvider';


export default function HelianaSpecialHunts({ typeCatalog }: { typeCatalog: NonNullable<HelianaSpecialAttempt["typeCatalog"]> }) {
  const [encounterId, setEncounterId] = useState(() => crypto.randomUUID());
  const [params] = useSearchParams();
  const requested = params.get('helianaHunt');
  const openedHunt = requested && Object.hasOwn(helianaSpecialHunts, requested) ? requested as HelianaSpecialAttempt['hunt'] : undefined;
  const requestedVariant = params.get('helianaVariant') ?? '';
  const { selected, saving, loading, commit } = useWorkspace();
  const [hunt, setHunt] = useState<HelianaSpecialAttempt['hunt']>(openedHunt ?? 'suneater');
  const [parts, setParts] = useState<string[]>([]);
  const [variantId, setVariant] = useState(() => openedHunt && Object.hasOwn(helianaSpecialHuntVariants[openedHunt], requestedVariant) ? requestedVariant : '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const table = helianaSpecialHunts[hunt];
  const variants = helianaSpecialHuntVariants[hunt];
  const variant = variants[variantId];
  const generic = helianaSpecialHuntGenericParts(hunt, typeCatalog);
  const choices = new Map<string, readonly [number, number | null]>([
    ...Object.entries(table.parts).map(([id, row]) =>
      [id, hunt === 'polyhedrooze' && id === 'membrane' ? [row[0], variant?.sides ?? 0] as const : row] as const),
    ...generic.map(row => [row.materialId, [row.componentDc, null]] as const),
  ]);
  const essence = variant && helianaEssenceRow(variant.cr);
  const requestedParts = hunt === openedHunt ? [...new Set(params.getAll('helianaPart'))].filter(part => choices.has(part)) : [];
  const procedure = variant && helianaHarvestProcedure(helianaSpecialHuntTypes[hunt], variant.size, false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy || saving || loading || !parts.length) return;
    const data = new FormData(event.currentTarget);
    if (!variant || !procedure) return;
    const helpers = Array.from({ length: procedure.helpers }, (_, index) => ({
      proficiencyBonus: Number(data.get(`helper-${index}`)),
      proficient: data.has(`helper-skill-${index}`),
    })).filter(helper => helper.proficiencyBonus > 0);
    setBusy(true);
    setMessage('');
    try {
      if (await commit(state => confirmHelianaSpecialHunt(state, selected.id, crypto.randomUUID(),
        String(data.get('encounter')), {
          hunt, variant: variantId, size: variant.size, orderedParts: parts, helpers, typeCatalog,
          assessment: Number(data.get('assessment')), carving: Number(data.get('carving')),
          secondsAfterDeath: Number(data.get('seconds')), diedWhileSoulbound: data.has('diedWhileSoulbound'), useSupplies: data.has('useSupplies'), interrupted: data.has('interrupted'),
        }, new Date().toISOString()))) {
        setParts([]);
        setMessage('Добыча записана в кампанию.');
      }
    } finally { setBusy(false); }
  }

  let dc = 0;
  return <details className="panel" id="heliana-special-hunts" open={openedHunt ? true : undefined}>
    <summary>Heliana · {table.name}</summary>
    <label className="roll-field">Охота<select value={hunt} onChange={event => {
      setHunt(event.target.value as typeof hunt); setParts([]); setMessage(''); setVariant('');
    }}>{Object.entries(helianaSpecialHunts).map(([id, row]) => <option key={id} value={id}>{row.name}</option>)}</select></label>
    <p>PDF {table.pdf}{privateTable<string>("src/components/HelianaSpecialHunts.tsx#text@517a9dd7e5120847")}</p>
    {requestedParts.length > 0 && <p>
      Из ссылки на сбор: {requestedParts.map(part => `${helianaComponentLabel(part.replaceAll('-', ' '))} (СЛ ${choices.get(part)?.[0]})`).join(', ')}
    </p>}
    {hunt === 'pygmy-rakshasa' && <p>Ошейник сохраняет тело ракшаса для разделки. <Link
      to="/harvest?helianaTrophy=collar-of-the-cat#heliana-loose-trophies">Записать готовый Collar of the Cat</Link>.</p>}
    {hunt === 'dreamholder' && <p><Link to="/harvest?helianaTrophy=second-chance#heliana-loose-trophies">
      Записать найденный Second Chance
    </Link>. Главный глаз летучий · PDF 388.</p>}
    {hunt === 'polyhedrooze' && <p>Предел мембран зависит от числа граней. <Link
      to="/harvest?helianaTrophy=goo-luck-dice#heliana-loose-trophies">Записать найденные Goo Luck Dice</Link>.</p>}
    {Object.entries(helianaSpecialHuntRecipeLinks).filter(([, link]) => link.hunt === hunt)
      .map(([id, link]) => <p key={id}><Link to={`/workshop?helianaRecipe=${id}`}><HelianaRecipeName id={id}/> · {[link.part, ...(link.additionalParts ?? [])].map(part => helianaComponentLabel(part.replaceAll('-', ' '))).join(' + ')}</Link></p>)}
    <form key={hunt} onSubmit={event => void save(event)}>
      <input type="hidden" name="encounter" value={encounterId} readOnly/><button type="button" className="quiet-button" disabled={saving} onClick={event=>{setEncounterId(crypto.randomUUID());event.currentTarget.form?.reset();}}>Новая встреча</button>
      <label className="roll-field">Вариант существа<select value={variantId} required onChange={event => {
        setVariant(event.target.value);
        setParts(parts.filter(part => part !== 'essence' && (hunt !== 'polyhedrooze' || part !== 'membrane')));
      }}>
        <option value="">Выберите вариант</option>{Object.entries(variants).map(([id, row]) =>
          <option key={id} value={id}>{row.label} · {helianaSizeLabel(row.size)} · ПО {row.cr} · PDF {row.pdf}</option>)}
      </select></label>
      {variant?.huntCr !== undefined && <p>Описание охоты указывает ПО {variant.huntCr}; статблок — {variant.cr}.</p>}
      {procedure && <p>Время разделки: {procedure.minutes} мин · Навык: {helianaCheckLabel(procedure.assessment.skill)}.</p>}
      <details open={requestedParts.length>0||undefined}><summary>Выбрать компоненты</summary><div className="component-choices">{[...choices].sort(([a],[b])=>Number(requestedParts.includes(b))-Number(requestedParts.includes(a))).map(([id, [difficulty, maximum]]) => <button key={id} type="button"
        disabled={busy || (maximum !== null && parts.filter(part => part === id).length >= maximum)}
        onClick={() => setParts([...parts, id])}>{requestedParts.includes(id)?'Добавить в очередь · ':''}{helianaComponentLabel(generic.find(row => row.materialId === id)?.name ?? id.replaceAll('-', ' '))} · СЛ {difficulty}</button>)}</div></details>
      {essence && <button type="button" disabled={parts.includes('essence') || busy}
        onClick={() => setParts([...parts, 'essence'])}>{hunt===openedHunt&&essence.materialId==='heliana:essence:'+params.get('helianaEssence')?'Добавить в очередь · ':''}{helianaComponentLabel(essence.name)} · СЛ {essence.componentDc}</button>}
      <ol>{parts.map((id, index) => {
        const rule = choices.get(id);
        const difficulty = id === 'essence' ? essence?.componentDc : rule?.[0];
        if (difficulty !== undefined) dc += difficulty;
        return <li key={index}>{id === 'essence' ? helianaComponentLabel(essence?.name ?? 'эссенция') : helianaComponentLabel(generic.find(row => row.materialId === id)?.name ?? id.replaceAll('-', ' '))} · СЛ {difficulty === undefined ? 'неизвестна' : dc} <button type="button" disabled={busy}
          aria-label={`Убрать позицию ${index + 1}`} onClick={() => setParts(parts.filter((_, i) => i !== index))}>×</button></li>;
      })}</ol>
      <label className="roll-field">Итог оценки<input name="assessment" type="number" required/></label>
      <label className="roll-field">Итог разделки<input name="carving" type="number" required/></label>
      <label className="roll-field">Секунд после гибели или снятия сохранения<input name="seconds" type="number" min="0" defaultValue="0" required/></label>
      <HelianaPreserveField/>
      <label><input name="useSupplies" type="checkbox"/> Списать расходники за начатые компоненты · PDF 96</label>
      <label><input type="checkbox" name="interrupted"/> Разделку прерывали</label>
      {procedure && procedure.helpers > 0 && <details key={variantId}>
        <summary>Помощники (до {procedure.helpers})</summary>
        <p>Учитывайте только тех, кто участвовал во всей разделке.</p>
        {Array.from({ length: procedure.helpers }, (_, index) => <div key={index}>
          <label className="roll-field">Бонус мастерства помощника {index + 1}
            <input name={`helper-${index}`} type="number" min="0" step="1"/>
          </label>
          <label><input type="checkbox" name={`helper-skill-${index}`}/> Владеет навыком {helianaCheckLabel(procedure.assessment.skill)} или имеет черту «Знаток разделки»</label>
        </div>)}
      </details>}
      <p><button className="primary" disabled={!selected || !variant || !parts.length ||
        parts.some(id => id === 'essence' ? !essence : !choices.has(id)) || busy || saving || loading}>Записать добычу охоты</button></p>
    </form>
    {message && <p role="status">{message}</p>}
  </details>;
}
