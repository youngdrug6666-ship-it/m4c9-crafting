import { useState } from 'react';
import { byId, harvestForMonster } from '../data/catalog';
import { materials } from '../data/demo';
import { applyHarvest, harvestingRules, type HarvestInput, type HarvestResult } from '../features/engine';
import { useWorkspace } from '../storage/WorkspaceProvider';
import type { Monster } from '../types/catalog';
import CampaignPicker from './CampaignPicker';

export default function HarvestPanel({ monster }: { monster: Monster }) {
  const { selected, state, commit, saving } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [inputs, setInputs] = useState<Record<string, HarvestInput>>({});
  const [result, setResult] = useState<HarvestResult>();
  const entries = harvestForMonster(monster.id);
  const saved = state.campaigns.some(x => x.history.some(h => h.id === sessionId));
  function setInput(entryId: string, patch: Partial<HarvestInput>) { setInputs(current => ({ ...current, [entryId]: { entryId, roll: current[entryId]?.roll, conditionMet: current[entryId]?.conditionMet ?? false, ...patch } })); setResult(undefined); }
  function calculate() {
    const adapter = harvestingRules.demo;
    setResult(adapter.evaluate(monster, entries, entries.map(x => inputs[x.id] ?? { entryId: x.id, conditionMet: false })));
  }
  function reset() { setSessionId(crypto.randomUUID()); setInputs({}); setResult(undefined); }
  async function addToInventory() { if (!selected || !result || !result.lines.length || saved) return; await commit(current => applyHarvest(current, selected.id, sessionId, result, { materials }, new Date().toISOString())); }
  return <section className="panel detail-panel action-panel"><div className="action-panel-head"><div><span className="eyebrow gold">ИНТЕРАКТИВНО · DEMO</span><h2>Разделка монстра</h2></div><button className="action-button" onClick={() => setOpen(x => !x)}>{open ? 'Скрыть' : 'Начать разделку'}</button></div>
    {open && <div className="action-body"><p className="rule-note">DEMO-правило: каждый компонент добывается отдельно, если выполнено его условие и итог проверки не ниже СЛ. При провале компонент не получен. Это не правила опубликованных книг.</p><CampaignPicker/>
      {entries.map(entry => <div className="check-card" key={entry.id}><div className="check-card-title"><strong>{byId.material(entry.materialId)?.name.ru ?? 'Материал не найден'}</strong><span>{entry.quantity === undefined ? 'Количество неизвестно' : `${entry.quantity} ${entry.unit ?? ''}`}</span></div><p>{entry.conditions}</p><div className="check-controls"><label><span>Итог броска · СЛ {entry.check?.dc ?? '?'}</span><input type="number" aria-label={`Итог броска: ${entry.name.ru}`} value={inputs[entry.id]?.roll ?? ''} onChange={e => setInput(entry.id, { roll: e.target.value === '' ? undefined : Number(e.target.value) })}/></label><label className="checkbox-label"><input type="checkbox" checked={inputs[entry.id]?.conditionMet ?? false} onChange={e => setInput(entry.id, { conditionMet: e.target.checked })}/><span>Условие выполнено</span></label></div></div>)}
      <div className="action-row"><button className="action-button" onClick={calculate} disabled={entries.length === 0 || entries.some(x => inputs[x.id]?.roll === undefined)}>Рассчитать добычу</button><button className="quiet-button" onClick={reset}>Новая разделка</button></div>
      {result && <div className="result-box"><strong>{result.outcome === 'success' ? 'Все компоненты получены' : result.outcome === 'partial' ? 'Часть компонентов получена' : 'Компоненты не получены'}</strong>{result.details.map(detail => { const entry = entries.find(x => x.id === detail.entryId); return <div className="result-line" key={detail.entryId}><span>{entry ? byId.material(entry.materialId)?.name.ru ?? entry.materialId : detail.entryId}</span><span className={detail.success ? 'success-text' : 'muted'}>{detail.success ? `+${entry?.quantity ?? '?'} ${entry?.unit ?? ''}` : detail.reason}</span></div>; })}{result.lines.length > 0 && <button className="action-button" disabled={!selected || saving || saved} onClick={() => void addToInventory()}>{saved ? 'Добыча уже добавлена' : selected ? `Добавить в «${selected.name}»` : 'Выберите кампанию'}</button>}{!selected && <p className="missing">Создайте или выберите кампанию, чтобы сохранить добычу.</p>}</div>}
    </div>}
  </section>;
}
