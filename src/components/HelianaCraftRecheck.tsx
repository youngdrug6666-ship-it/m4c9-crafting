import { useRef, useState, type FormEvent } from 'react';
import { helianaEssenceLabel, helianaToolLabel } from '../data/helianaLabels';
import { confirmHelianaCraftRecheck } from '../rulesets/helianaCraftRecheck';
import { useWorkspace } from '../storage/WorkspaceProvider';

export default function HelianaCraftRecheck() {
  const { selected, commit, saving } = useWorkspace();
  const [selection, setSelection] = useState('');
  const pending = useRef(false);
  const items = selected?.entries.filter(item => item.instance?.helianaManufacturing || item.instance?.helianaEnchanting) ?? [];
  const item = items.find(row => row.instance?.id === selection);
  if (!selected || items.length === 0) return null;
  const campaignId = selected.id;
  async function repeat(event: FormEvent<HTMLFormElement>, stage: 'manufacturing' | 'enchanting') {
    event.preventDefault();
    if (!item?.instance || pending.current) return;
    const data = new FormData(event.currentTarget);
    const instanceId = item.instance.id;
    const operationId = crypto.randomUUID();
    pending.current = true;
    try {
      await commit(state => confirmHelianaCraftRecheck(state, campaignId, operationId, instanceId, stage,
        Number(data.get('check')), data.has('tools'), new Date().toISOString(),
        data.get('insertOutcome') === 'recover' ? 'recover' : data.get('insertOutcome') === 'destroy' ? 'destroy' : undefined));
    } finally { pending.current = false; }
  }
  return <details>
    <summary>Повторить проверку изделия Heliana · PDF 116</summary>
    <label className="roll-field">Изделие<select value={item ? selection : ''} onChange={event => setSelection(event.target.value)}>
      <option value="">Выберите изделие</option>
      {items.map(row => <option key={row.instance!.id} value={row.instance!.id}>{row.materialName ?? row.materialId}</option>)}
    </select></label>
    {item && (['manufacturing', 'enchanting'] as const).map(stage => {
      const manufacturing = stage === 'manufacturing' ? item.instance?.helianaManufacturing : undefined;
      const enchanting = stage === 'enchanting' ? item.instance?.helianaEnchanting : undefined;
      const record = manufacturing ?? enchanting;
      if (!record) return null;
      const label = manufacturing ? 'Изготовление' : 'Зачарование';
      return <form key={`${item.instance!.id}:${stage}`} onSubmit={event => void repeat(event, stage)}>
        <p>{label} · СЛ {record.dc} · изъяны: {record.flaws}, преимущества: {record.boons}</p>
        {manufacturing && <label><input name="tools" type="checkbox" required/> Исходные инструменты: {helianaToolLabel(manufacturing.tool)}</label>}
        {enchanting && enchanting.essence !== 'none' && <p>Расходуется свежая {helianaEssenceLabel(enchanting.essence)}.</p>}
        <label className="roll-field">Итог проверки<input name="check" type="number" required/></label>
        {item.instance?.helianaSocket && <label className="roll-field">Решение мастера о вставке при уничтожении основы
          <select name="insertOutcome"><option value="">Решить при необходимости</option><option value="recover">Вставка сохраняется</option><option value="destroy">Вставка уничтожается</option></select>
        </label>}
        <p>Особенности этой стадии заменятся. При результате на 13 и более ниже СЛ изделие будет уничтожено.</p>
        <button disabled={saving}>Повторить: {label.toLowerCase()}</button>
      </form>;
    })}
  </details>;
}
