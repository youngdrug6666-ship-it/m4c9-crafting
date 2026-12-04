import { useState } from 'react';
import { createCampaign } from '../features/engine';
import { useWorkspace } from '../storage/WorkspaceProvider';

export default function CampaignPicker({ compact = false }: { compact?: boolean } = {}) {
  const { state, selected, commit, loading, saving } = useWorkspace();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  async function add() {
    if (!name.trim()) return;
    const ok = await commit(current => createCampaign(current, crypto.randomUUID(), name));
    if (ok) { setName(''); setCreating(false); }
  }
  return <div className="campaign-picker">
    <label><span>КАМПАНИЯ</span><select aria-label="Выбрать кампанию" value={selected?.id ?? ''} onChange={e => { const selectedCampaignId=e.currentTarget.value || undefined; void commit(current => ({ ...current, selectedCampaignId })); }} disabled={loading || saving}><option value="">Выберите кампанию</option>{state.campaigns.filter(campaign=>!campaign.archived).map(x => <option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
    {compact ? null : creating ? <div className="campaign-create"><input aria-label="Название новой кампании" autoFocus placeholder="Название кампании" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void add(); }}/><button className="action-button" onClick={() => void add()} disabled={!name.trim() || saving}>Создать</button><button className="quiet-button" onClick={() => setCreating(false)}>Отмена</button></div> : <button className="secondary-button" onClick={() => setCreating(true)}>+ Кампания</button>}
  </div>;
}
