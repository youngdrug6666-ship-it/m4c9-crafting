import { privateTable } from "../privateRuntime/tables";
import { useRef, useState } from 'react';
import { confirmHelianaPetitFours, petitFoursFlavours } from '../rulesets/helianaPetitFours';
import { useWorkspace } from '../storage/WorkspaceProvider';

export default function HelianaPetitFours() {
  const { selected, commit, loading, saving } = useWorkspace();
  const [bard, setBard] = useState('');
  const pending = useRef(false);
  const [charisma, setCharisma] = useState('');
  const [flavour, setFlavour] = useState<keyof typeof petitFoursFlavours>('bitter');
  const modifier = Number(charisma);
  const quantity = charisma.trim() && Number.isSafeInteger(modifier) ? Math.max(1, modifier) : undefined;
  const batches = selected?.entries.filter(line => line.ruleSetId === 'heliana' && line.sourceBookId === 'heliana-en-v2' &&
    line.materialId.startsWith('heliana:petitfours:') && line.instance && line.instance.charges > 0) ?? [];
  async function record(attempt: Parameters<typeof confirmHelianaPetitFours>[3]) {
    if (!selected || loading || saving || pending.current) return;
    pending.current = true;
    const id = crypto.randomUUID();
    try {
      await commit(state => confirmHelianaPetitFours(state, selected.id, id, attempt, new Date().toISOString()));
    } finally {
      pending.current = false;
    }
  }
  return <details>
    <summary>Маленькие угощения (Petit Fours) · PDF 181</summary>
    <p>{privateTable<string>("src/components/HelianaPetitFours.tsx#text@d870c3639e427504")}</p>
    <label className="roll-field">Имя барда
      <input value={bard} onChange={event => setBard(event.target.value)} />
    </label>
    <label className="roll-field">Модификатор Харизмы барда
      <input type="number" step="1" value={charisma} onChange={event => setCharisma(event.target.value)} />
    </label>
    <label className="roll-field">Вкус партии
      <select value={flavour} onChange={event => setFlavour(event.target.value as keyof typeof petitFoursFlavours)}>
        {Object.entries(petitFoursFlavours).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    {quantity !== undefined && <p>Угощений в партии: {quantity}</p>}
    <p>{petitFoursFlavours[flavour][1]} {flavour !== 'sweet' && 'Эффект длится до конца следующего хода съевшего.'}</p>
    <button type="button" disabled={!selected || saving || loading || quantity === undefined || !bard.trim()}
      onClick={() => void record({ action: 'prepare', bard, charisma: modifier, flavour })}>Записать партию после приготовления</button>
    {batches.map(batch => {
      const instance = batch.instance!;
      return <div key={instance.id}>
        <p>{batch.materialName} · осталось {instance.charges}</p>
        <p>{batch.note}</p>
        <button type="button" disabled={saving || loading} onClick={() => void record({ action: 'eat', batchId: instance.id })}>Списать одно</button>
        <button type="button" disabled={saving || loading} onClick={() => void record({ action: 'expire', batchId: instance.id })}>Магия угасла после отдыха</button>
      </div>;
    })}
  </details>;
}
