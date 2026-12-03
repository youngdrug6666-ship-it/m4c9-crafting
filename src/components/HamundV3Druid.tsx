import { privateTable } from "../privateRuntime/tables";
import { useState } from 'react';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';
import { spendV3DruidHeart, v3DruidHearts } from '../rulesets/hamundV3Druid';
import { useWorkspace } from '../storage/WorkspaceProvider';

export default function HamundV3Druid({ rows }: { rows: readonly VerifiedV3Row[] }) {
  const { selected, commit, saving } = useWorkspace();
  const [id, setId] = useState('');
  const [personallyHarvested, setPersonallyHarvested] = useState(false);
  const [featureConfirmed, setFeatureConfirmed] = useState(false);
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const [saved, setSaved] = useState(false);
  if (!selected) return null;
  const candidates = v3DruidHearts(selected, rows);
  return <details>
    <summary>Чудовищный дикий облик · EN PDF 112</summary>
    <p>{privateTable<string>("src/components/HamundV3Druid.tsx#text@30e2ca2f6e365455")}</p>
    <label className="roll-field">Форма и соответствующее сердце<select value={id} disabled={saved} onChange={e => setId(e.target.value)}>
      <option value="">Выберите форму</option>
      {candidates.map(({ row, line, kind }) => <option key={row.id} value={row.id}>{row.monsterName} · {kind} · {row.name} ×{line.quantity}</option>)}
    </select></label>
    <label className="checkbox-label"><input type="checkbox" disabled={saved} checked={personallyHarvested} onChange={e => setPersonallyHarvested(e.target.checked)}/>Друид добывал это сердце лично</label>
    <label className="checkbox-label"><input type="checkbox" disabled={saved} checked={featureConfirmed} onChange={e => setFeatureConfirmed(e.target.checked)}/>Мастер подтвердил применение способности или смену формы в рамках заклинания</label>
    <button type="button" disabled={saving || saved || !candidates.some(c => c.row.id === id) || !personallyHarvested || !featureConfirmed}
      onClick={async () => {
        if (await commit(state => spendV3DruidHeart(state, selected.id, operationId, rows, { materialId: id, personallyHarvested, featureConfirmed }, new Date().toISOString()))) setSaved(true);
      }}>Израсходовать сердце</button>
    {saved && <><p role="status">Сердце списано. Использование записано в историю.</p><button type="button" onClick={() => {
      setId(''); setPersonallyHarvested(false); setFeatureConfirmed(false); setOperationId(crypto.randomUUID()); setSaved(false);
    }}>Записать новое превращение</button></>}
  </details>;
}
