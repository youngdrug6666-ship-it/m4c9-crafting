import {availableV3Quests as loadV3Quests} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { useEffect, useState } from 'react';
import {importV3Quests} from '../private/hamundV3Catalog';
import { parseV3Quests, questKey, v3QuestRewardTotal, type Quest } from '../private/hamundV3Quests';
import { saveDiskBackup } from '../private/sessionBackup';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';

export default function HamundV3Quests({ rows, onMonster, onImport, manageSources = false }: {
  manageSources?: boolean;
  rows: readonly VerifiedV3Row[];
  onMonster: (id: string) => void;
  onImport: (quests: Quest[]) => void;
}) {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [requestCount, setRequestCount] = useState('');
  useEffect(() => {
    let active = true;
    loadV3Quests().then(saved => {
      if (active && saved.length) {
        setQuests(saved);
        setSelected(questKey(saved[0]));
      }
    }).catch(() => { if (active) setError('Не удалось загрузить сохранённые задания.'); });
    return () => { active = false; };
  }, []);
  const quest = quests.find(entry => questKey(entry) === selected);
  const total = quest && requestCount.trim() ? v3QuestRewardTotal(quest.reward, Number(requestCount)) : undefined;
  const source = quest && rows.find(row => row.id === quest.candidateHarvestIds[0] &&
    row.source.pdfPage === quest.harvestPdfPage && row.unit === quest.harvestUnit);

  const importControl = <label className="roll-field">Локальный файл заданий
      <input type="file" accept=".json,application/json" onChange={async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
          const next = await importV3Quests(parseV3Quests(await file.text()));
          setQuests(next);
          onImport(next);
          setSelected(questKey(next[0]));
          setRequestCount('');
          setError('');
          await saveDiskBackup();
        } catch { setError('Не удалось открыть сверенный пакет заданий тома III.'); }
      }}/>
    </label>;
  if (manageSources) return <details><summary>Импорт заданий</summary>{importControl}{error && <p role="alert">{error}</p>}</details>;

  return <details>
    <summary>Задания на добычу · PDF 146–163</summary>
    {manageSources && importControl}
    {error && <p role="alert">{error}</p>}
    {quest && <>
      <label className="roll-field">Цель задания
        <select value={selected} onChange={event => { setSelected(event.target.value); setRequestCount(''); }}>
          {quests.map(entry => <option key={questKey(entry)} value={questKey(entry)}>{entry.target}</option>)}
        </select>
      </label>
      <p>{quest.request} · награда за весь запрос {quest.reward} · PDF {quest.pdfPage}</p>
      <details>
        <summary>Повторная сдача заказа · EN PDF 120</summary>
        <p>{privateTable<string>("src/components/HamundV3Quests.tsx#text@4f65b554fe94d86f")}</p>
        <label className="roll-field">Принято полных заказов<input type="number" min="1" step="1" value={requestCount} onChange={event => setRequestCount(event.target.value)}/></label>
        {total && <p role="status">Итого {total.amount.toLocaleString('ru-RU')} {total.currency}</p>}
      </details>
      {source
        ? <button type="button" className="quiet-button" onClick={() => onMonster(source.monsterId)}>
            Выбрать для разделки: {source.monsterName} · PDF {source.source.pdfPage}
          </button>
        : <p>Связанная строка добычи пока не загружена в личный каталог.</p>}
    </>}
  </details>;
}
