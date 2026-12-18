import { privateTable } from "../privateRuntime/tables";
import { useState, type FormEvent } from 'react';
import { updateLine } from '../features/engine';
import { confirmHelianaBroodmotherCraft, confirmHelianaBroodmotherUpgrade, planHelianaBroodmotherCraft } from '../rulesets/helianaBroodmotherCraft';
import { useWorkspace } from '../storage/WorkspaceProvider';
import { helianaEssenceLabel, helianaRarityLabel } from '../data/helianaLabels';

type Plan = Parameters<typeof planHelianaBroodmotherCraft>[0];
const recipes = privateTable<{ readonly 'broodmothers-embrace': string; readonly broodslinger: string; readonly 'tome-of-living-memories': string; }>("src/components/HelianaBroodmotherWorkshop.tsx#recipes@e346629f59d5");
const abilities = privateTable<{ readonly intelligence: string; readonly wisdom: string; readonly charisma: string; }>("src/components/HelianaBroodmotherWorkshop.tsx#abilities@88e2714d85f6");

export default function HelianaBroodmotherWorkshop({initialRecipe,tier,time}:{initialRecipe?:Plan['recipeId'];tier?:string|null;time?:string|null}={}) {
  const { selected, commit, loading, saving } = useWorkspace();
  const [recipeId, setRecipe] = useState<Plan['recipeId']>(initialRecipe??'broodmothers-embrace');
  const [variant, setVariant] = useState(tier&&/^[0-2]$/.test(tier)?Number(tier):0);
  const [optionalTime, setOptionalTime] = useState<Plan['optionalAttunementTime']>(
    initialRecipe==='tome-of-living-memories'&&(time==='attunement'||time==='non-attunement')?time:undefined);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [upgrade, setUpgrade] = useState(false);
  const [higherEssence, setHigherEssence] = useState<Plan['higherEssence']>();
  const isTome = recipeId === 'tome-of-living-memories';
  const plan = !isTome || optionalTime ? planHelianaBroodmotherCraft({
    recipeId, variant, optionalAttunementTime: optionalTime, spellcastingAbility: 'intelligence', higherEssence: upgrade ? undefined : higherEssence,
  }) : undefined;
  const baseId = `heliana:base:${recipeId}`;
  const stock = selected?.entries.filter(row => row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' && row.unit === 'шт.') ?? [];
  const bases = stock.filter(row => row.materialId === (upgrade ? `heliana:enchanted:${recipeId}` : baseId) && row.quantity === 1 && row.instance &&
    (!upgrade || !row.note?.includes(' · высшая эссенция,')));
  const amount = (id: string) => stock.find(row => row.materialId === id && !row.instance)?.quantity ?? 0;
  const ready = plan && bases.length > 0 && (upgrade || amount(plan.ingredient.materialId) >= plan.ingredient.quantity) && amount(plan.essenceId) >= 1;
  const disabled = !selected || busy || loading || saving;

  async function submit(event: FormEvent<HTMLFormElement>, mode: 'base' | 'craft') {
    event.preventDefault();
    if (!selected || disabled) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const campaignId = selected.id;
    const operation = crypto.randomUUID();
    setBusy(true);
    setNotice('');
    try {
      if (mode === 'base') {
        const name = String(data.get('baseName') ?? '').trim();
        if (!name || !data.has('approved')) return;
        if (await commit(state => updateLine(state, campaignId, {
          materialId: baseId, materialName: name, ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
          unit: 'шт.', quantity: 1, instance: { id: operation, charges: 0 },
        }))) {
          form.reset();
          setNotice('Основа записана в запасах.');
        }
      } else {
        const ability = (Object.keys(abilities) as Plan['spellcastingAbility'][]).find(key => key === data.get('ability'));
        if (!ready || !ability) return;
        if (await commit(state => (upgrade ? confirmHelianaBroodmotherUpgrade : confirmHelianaBroodmotherCraft)(state, campaignId, operation, {
          recipeId, variant, optionalAttunementTime: optionalTime, spellcastingAbility: ability, higherEssence: upgrade ? undefined : higherEssence,
          baseInstanceId: String(data.get('base')), checkTotal: Number(data.get('check')),
          hoursWorked: Number(data.get('hours')),
        }, new Date().toISOString()))) {
          form.reset();
          setNotice('Результат зачарования записан в историю.');
        }
      }
    } finally { setBusy(false); }
  }

  return <details className="panel" open={initialRecipe?true:undefined}>
    <summary>Heliana · зачарование трофеев Праматери</summary>
    <p>Обычную основу утверждает мастер.</p>
    <label className="roll-field">Предмет Праматери<select value={recipeId} onChange={event => {
      setRecipe(event.target.value as Plan['recipeId']); setVariant(0); setHigherEssence(undefined); setNotice('');
    }}>{Object.entries(recipes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
    <label className="roll-field">Редкость<select value={variant} onChange={event => { setVariant(Number(event.target.value)); setHigherEssence(undefined); }}>
      {(recipeId === 'broodmothers-embrace' ? ['Редкая', 'Очень редкая', 'Легендарная'] : ['Необычная', 'Редкая', 'Очень редкая'])
        .map((label, index) => <option key={label} value={index}>{label}</option>)}
    </select></label>
    {isTome && <label className="roll-field">Категория времени при необязательной настройке
      <select value={optionalTime ?? ''} onChange={event => setOptionalTime(event.target.value as Plan['optionalAttunementTime'] || undefined)}>
        <option value="">Решение мастера</option><option value="non-attunement">Без настройки</option><option value="attunement">С настройкой</option>
      </select>
    </label>}
    {!upgrade && plan && <label className="roll-field">Более редкая эссенция<select value={higherEssence ?? ''}
      onChange={event => setHigherEssence(plan.higherOptions.find(tier => tier.essence === event.target.value)?.essence)}>
      <option value="">Эссенция книжного варианта</option>
      {plan.higherOptions.map(tier => <option key={tier.essence} value={tier.essence}>{helianaEssenceLabel(tier.essence)} · {helianaRarityLabel(tier.rarity)}</option>)}
    </select></label>}
    {plan?.enchant && <p>{helianaRarityLabel(plan.enchant.rarity)} · Магия · СЛ {plan.enchant.dc} · {plan.hours} ч. {!upgrade && <>Компонент: {amount(plan.ingredient.materialId)} / {plan.ingredient.quantity} · </>} {helianaEssenceLabel(plan.enchant.essence)}: {amount(plan.essenceId)} / 1.</p>}
    {!selected ? <p>Выберите кампанию.</p> : <>
      <label><input type="checkbox" checked={upgrade} onChange={event => setUpgrade(event.target.checked)}/> Повысить редкость готового трофея</label>
      {!upgrade && <form onSubmit={event => void submit(event, 'base')}>
        <label className="roll-field">Название имеющейся основы<input name="baseName" required/></label>
        <label><input name="approved" type="checkbox" required/> Мастер согласовал основу для этого предмета</label>
        <button disabled={disabled}>Записать основу</button>
      </form>}
      <form onSubmit={event => void submit(event, 'craft')}>
        <label className="roll-field">{upgrade ? 'Готовый экземпляр' : 'Экземпляр основы'}<select name="base" required>
          {bases.map(base => <option key={base.instance!.id} value={base.instance!.id}>{base.materialName}{upgrade && base.note ? ` · ${base.note.split(' · ')[0]}` : ''} · {base.instance!.id.slice(0, 8)}</option>)}
        </select></label>
        <label className="roll-field">Характеристика заклинаний<select name="ability" required>
          {Object.entries(abilities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="roll-field">Отработано часов<input type="number" name="hours" min={plan?.hours} required/></label>
        <label className="roll-field">Итог проверки Магии<input type="number" name="check" required/></label>
        <button className="primary" disabled={disabled || !ready}>{upgrade ? 'Повысить редкость' : 'Зачаровать трофей'}</button>
      </form>
    </>}
    {notice && <p role="status">{notice}</p>}
  </details>;
}
