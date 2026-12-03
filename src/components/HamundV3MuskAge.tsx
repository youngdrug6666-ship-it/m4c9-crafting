import { useState } from 'react';
import { setCorpseFlowerMuskAge } from '../rulesets/hamundV3Inventory';
import { useWorkspace } from '../storage/WorkspaceProvider';
import type { InventoryInstance } from '../types/catalog';

export default function HamundV3MuskAge({ campaignId, instance }: { campaignId: string; instance?: InventoryInstance }) {
  const { commit, saving } = useWorkspace();
  const [input, setInput] = useState<string>();
  const age = instance?.corpseFlowerMusk;
  if (!instance || !age) return <p>Срок этого флакона не подтверждён в инвентаре. Пригодность определяет мастер.</p>;
  const remaining = age.shelfLifeDays - age.daysSinceDeath;
  const nextAge = input?.trim() ? Number(input) : NaN;
  return <details>
    <summary>Срок мускуса · EN PDF 16</summary>
    <p role="status">{remaining > 0
      ? `Осталось ${remaining.toLocaleString('ru-RU', { maximumFractionDigits: 6 })} игр. дн.`
      : 'Срок истёк. Мускус утратил свойства.'}</p>
    <label className="roll-field">Игровых дней с гибели Трупного Цветка
      <input type="number" min={age.daysSinceDeath} step="any" value={input ?? String(age.daysSinceDeath)} onChange={e => setInput(e.target.value)}/>
    </label>
    <button type="button" disabled={saving || !Number.isFinite(nextAge) || nextAge <= age.daysSinceDeath}
      onClick={async () => {
        if (await commit(state => setCorpseFlowerMuskAge(state, campaignId, instance.id, nextAge))) setInput(undefined);
      }}>Сохранить игровое время</button>
  </details>;
}
