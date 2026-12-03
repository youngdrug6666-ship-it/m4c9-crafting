import { privateTable } from "../privateRuntime/tables";
import { useState, type FormEvent } from 'react';
import { helianaEssenceLabel } from '../data/helianaLabels';
import { confirmHelianaEssenceSalvage, confirmHelianaMundaneSalvage, helianaEssenceSalvagePlan, helianaMundaneSalvagePlan } from '../rulesets/helianaSalvage';
import { useWorkspace } from '../storage/WorkspaceProvider';

export default function HelianaEssenceSalvage() {
  const { selected, commit, saving } = useWorkspace();
  const [instanceId, setInstanceId] = useState('');
  if (!selected) return null;
  const plans = selected.entries.flatMap(row => {
    const plan = row.instance && (row.instance.helianaEnchanting ? helianaEssenceSalvagePlan(selected, row.instance.id)
      : helianaMundaneSalvagePlan(selected, row.instance.id));
    return plan ? [plan] : [];
  });
  if (!plans.length) return null;
  const plan = plans.find(row => row.item.instance?.id === instanceId);
  const campaignId = selected.id;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plan || saving) return;
    const data = new FormData(event.currentTarget);
    const operationId = crypto.randomUUID();
    const now = new Date().toISOString();
    void commit(state => 'essence' in plan ? confirmHelianaEssenceSalvage(state, campaignId, operationId, instanceId, {
      checkTotal: Number(data.get('check')), hoursWorked: Number(data.get('hours')),
      originalSpellcastingCheck: data.has('originalSpellcastingCheck'),
      averagePartyLevel: data.get('partyLevel') ? Number(data.get('partyLevel')) : undefined,
    }, now) : confirmHelianaMundaneSalvage(state, campaignId, operationId, instanceId, Number(data.get('hours')), now));
  }
  return <details>
    <summary>Разобрать изделие или извлечь эссенцию · PDF 125</summary>
    <label className="roll-field">Изделие<select value={plan ? instanceId : ''} onChange={event => setInstanceId(event.target.value)}>
      <option value="">Выберите изделие</option>
      {plans.map(row => <option key={row.item.instance!.id} value={row.item.instance!.id}>{row.item.materialName ?? row.item.materialId}</option>)}
    </select></label>
    {plan && <form key={instanceId} onSubmit={submit}>
      {'essence' in plan ? <>
      <p>При успехе возвращается основа и {helianaEssenceLabel(plan.essence)}{privateTable<string>("src/components/HelianaEssenceSalvage.tsx#text@10a9c9c15a2d0943")}</p>
      <label className="roll-field">Итог исходной заклинательной проверки · СЛ {plan.dc}<input name="check" type="number" required/></label>
      <label><input name="originalSpellcastingCheck" type="checkbox" required/> Заклинатель повторил исходную проверку</label>
      <label className="roll-field">Средний уровень группы для урона при провале<input name="partyLevel" type="number" min="1" max="20"/></label>
      </> : <>
        <p>Изделие будет разобрано. Возврат: {plan.recovered.map(row => `${row.quantity} ${row.unit} · ${row.materialName ?? row.materialId}`).join(', ')}.</p>
        <label><input type="checkbox" required/> Подтверждаю разбор изделия</label>
      </>}
      <label className="roll-field">Отработано часов<input name="hours" type="number" min={plan.hours} step="any" required/></label>
      <button disabled={saving}>{'essence' in plan ? 'Подтвердить извлечение' : 'Разобрать изделие'}</button>
    </form>}
  </details>;
}
