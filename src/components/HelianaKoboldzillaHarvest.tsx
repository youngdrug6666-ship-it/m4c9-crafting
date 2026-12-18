import { privateTable } from "../privateRuntime/tables";
import HelianaRecipeName from './HelianaRecipeName';
import { helianaComponentLabel } from '../data/helianaLabels';
import HelianaPreserveField from './HelianaPreserveField';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { helianaKoboldzillaRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { confirmHelianaKoboldzillaHarvest, helianaKoboldzillaCr, helianaKoboldzillaGenericParts, helianaKoboldzillaParts } from '../rulesets/helianaKoboldzilla';
import { collectHelianaKoboldzillaReward, helianaKoboldzillaRewards } from '../rulesets/helianaKoboldzilla';
import { helianaEssenceRow } from '../rulesets/helianaHarvestInventory';
import { useWorkspace } from '../storage/WorkspaceProvider';

type Attempt = Parameters<typeof confirmHelianaKoboldzillaHarvest>[4];
type Part = Attempt['orderedParts'][number];
const names: Record<keyof typeof helianaKoboldzillaParts, string> = privateTable<Record<keyof typeof helianaKoboldzillaParts, string>>("src/components/HelianaKoboldzillaHarvest.tsx#names@afc19d046766");

export default function HelianaKoboldzillaHarvest({ typeCatalog }: { typeCatalog: NonNullable<Attempt['typeCatalog']> }) {
  const [encounterId, setEncounterId] = useState(() => crypto.randomUUID());
  const [params] = useSearchParams();
  const { selected, commit, saving, loading } = useWorkspace();
  const [plan, setPlan] = useState<Part[]>([]);
  const [huntLevel, setHuntLevel] = useState<keyof typeof helianaKoboldzillaCr>(() => {
    const value = Number(params.get('helianaLevel'));
    return params.get('helianaHunt') === 'koboldzilla' && (value === 14 || value === 20) ? value : 7;
  });
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const disabled = !selected || saving || loading || pending;
  const essence = helianaEssenceRow(helianaKoboldzillaCr[huntLevel])!;
  const [part,setPart]=useState<Part>(()=>{
    if(params.get('helianaHunt')!=='koboldzilla')return 'phial-of-oil';
    const requested=params.get('helianaPart');
    if(requested&&Object.hasOwn(helianaKoboldzillaParts,requested))return requested as keyof typeof helianaKoboldzillaParts;
    return essence.materialId==='heliana:essence:'+params.get('helianaEssence')?'essence':'phial-of-oil';
  });
  const options = new Map<Part, { name: string; dc: number; maximum: number | null }>();
  for (const id of Object.keys(names) as (keyof typeof names)[]) {
    options.set(id, { name: names[id], ...helianaKoboldzillaParts[id] });
  }
  options.set('essence', { name: essence.name, dc: essence.componentDc, maximum: 1 });
  for (const row of helianaKoboldzillaGenericParts(typeCatalog)) {
    options.set(row.materialId as Part, { name: row.name, dc: row.componentDc, maximum: null });
  }
  const max = options.get(part)?.maximum ?? null;
  const canAdd = max === null || plan.filter(id => id === part).length < max;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !selected || !plan.length) return;
    const data = new FormData(event.currentTarget);
    const operationId = crypto.randomUUID();
    const campaignId = selected.id;
    const helpers = Array.from({ length: 10 }, (_, index) => ({
      proficiencyBonus: Number(data.get(`kobold-helper-${index}`)),
      proficient: data.has(`kobold-skilled-${index}`),
    })).filter(helper => helper.proficiencyBonus > 0);
    setPending(true);
    setMessage('');
    try {
      const saved = await commit(state => confirmHelianaKoboldzillaHarvest(
        state, campaignId, operationId, String(data.get('kobold-encounter')), {
          orderedParts: plan, huntLevel, typeCatalog, helpers, assessment: Number(data.get('kobold-assessment')),
          carving: Number(data.get('kobold-carving')), secondsAfterDeath: Number(data.get('kobold-seconds')), diedWhileSoulbound: data.has('diedWhileSoulbound'),
          useSupplies: data.has('useSupplies'), interrupted: data.has('kobold-interrupted'),
        }, new Date().toISOString()));
      if (saved) { setPlan([]); setMessage('Добыча записана в кампанию.'); }
    } finally { setPending(false); }
  }

  let cumulativeDc = 0;
  async function collect(form: HTMLFormElement | null, reward: keyof typeof helianaKoboldzillaRewards | 'precious-metals') {
    if (disabled || !selected || !form) return;
    const data = new FormData(form);
    const encounter = String(data.get('kobold-encounter') ?? '');
    const rawCheck = String(data.get('wreckage-check') ?? '');
    if (reward === 'precious-metals' && !rawCheck.trim()) {
      setMessage('Укажите итог проверки Силы (Расследование).');
      return;
    }
    const campaignId = selected.id;
    const operationId = crypto.randomUUID();
    setPending(true);
    setMessage('');
    try {
      const saved = await commit(state => collectHelianaKoboldzillaReward(
        state, campaignId, operationId, encounter, reward, new Date().toISOString(),
        reward === 'precious-metals' ? { huntLevel, checkTotal: Number(rawCheck) } : undefined));
      if (saved) setMessage(reward === 'precious-metals' ? 'Разбор обломков записан.'
        : `Трофей ${helianaKoboldzillaRewards[reward]} записан.`);
    } finally { setPending(false); }
  }

  return <details className="panel" id="heliana-koboldzilla" open={params.get('helianaHunt') === 'koboldzilla' ? true : undefined}>
    <summary>Heliana · добыча Кобольдзиллы</summary>
    <p>{privateTable<string>("src/components/HelianaKoboldzillaHarvest.tsx#text@cb749c7756cb64e6")}</p>
    <form onSubmit={event => void submit(event)}>
      <input type="hidden" name="kobold-encounter" value={encounterId} readOnly/><button type="button" className="quiet-button" disabled={saving} onClick={event=>{setEncounterId(crypto.randomUUID());event.currentTarget.form?.reset();}}>Новая встреча</button>
      <details open={params.get('helianaReward') === 'dimensional-doorknob' ? true : undefined}>
        <summary>Готовые находки · PDF 424</summary>
        <p>{privateTable<string>("src/components/HelianaKoboldzillaHarvest.tsx#text@7ed11510306d259e")}</p>
        {(Object.keys(helianaKoboldzillaRewards) as Array<keyof typeof helianaKoboldzillaRewards>).map(reward =>
          <button key={reward} type="button" disabled={disabled}
            onClick={event => void collect(event.currentTarget.form, reward)}>
            Записать {helianaKoboldzillaRewards[reward]}
          </button>)}
      </details>
      <label className="roll-field">Уровень охоты<select value={huntLevel} onChange={event =>
        setHuntLevel(Number(event.target.value) as typeof huntLevel)}>
        <option value={7}>7 · ПО 12</option><option value={14}>14 · ПО 21</option><option value={20}>20 · ПО 27</option>
      </select></label>
      <label className="roll-field">Драгоценные металлы из обломков · итог Силы (Расследование)
        <input name="wreckage-check" type="number" step="1"/>
      </label>
      <button type="button" disabled={disabled}
        onClick={event => void collect(event.currentTarget.form, 'precious-metals')}>Записать разбор обломков</button>
      {Object.entries(helianaKoboldzillaRecipeLinks).filter(([, link]) => link.part === part).map(([id]) =>
        <p key={id}><Link to={`/workshop?helianaRecipe=${id}`}><HelianaRecipeName id={id}/> · рецепт PDF 424</Link></p>)}
      <label className="roll-field">Компонент<select value={part} onChange={event => setPart(event.target.value as Part)}>
        {[...options].map(([id, row]) => <option key={id} value={id}>{helianaComponentLabel(row.name)} · СЛ {row.dc}</option>)}
      </select></label>
      <button type="button" disabled={!canAdd || pending} onClick={() => setPlan([...plan, part])}>Добавить в порядок добычи</button>
      <ol>{plan.map((id, index) => {
        const row = options.get(id);
        cumulativeDc += row?.dc ?? 0;
        return <li key={index}>{row?.name ?? id} · СЛ {cumulativeDc} <button type="button" disabled={pending}
          aria-label={`Убрать позицию ${index + 1}`} onClick={() => setPlan(plan.filter((_, i) => i !== index))}>×</button></li>;
      })}</ol>
      <label className="roll-field">Оценка · Интеллект (Расследование)<input name="kobold-assessment" type="number" required/></label>
      <label className="roll-field">Разделка · Ловкость (Расследование)<input name="kobold-carving" type="number" required/></label>
      <label className="roll-field">Секунд после гибели<input name="kobold-seconds" type="number" defaultValue="0" min="0" required/></label>
      <HelianaPreserveField/>
      <label><input name="useSupplies" type="checkbox"/> Списать расходники за начатые компоненты · PDF 96</label>
      <label><input type="checkbox" name="kobold-interrupted"/> Разделку прерывали</label>
      <details>
        <summary>Помощники</summary>
        <p>Укажите бонусы участников, помогавших все 12 часов.</p>
        {Array.from({ length: 10 }, (_, index) => <div key={index}>
          <label className="roll-field">Бонус помощника {index + 1}<input name={`kobold-helper-${index}`} type="number" min="0" step="1"/></label>
          <label><input name={`kobold-skilled-${index}`} type="checkbox"/> Владеет Расследованием или имеет черту «Знаток разделки»</label>
        </div>)}
      </details>
      <p><button className="primary" disabled={disabled || !plan.length}>Записать добычу Кобольдзиллы</button></p>
    </form>
    {message && <p role="status">{message}</p>}
  </details>;
}
