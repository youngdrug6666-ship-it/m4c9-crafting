import {availableV3Trinkets as loadV3Trinkets} from '../publicData/library';
import { useEffect, useState } from 'react';
import {importV3Trinkets} from '../private/hamundV3Catalog';
import { parseV3Trinkets, type TrinketTable } from '../private/hamundV3Trinkets';
import { saveDiskBackup } from '../private/sessionBackup';

export default function HamundV3Trinkets({manageSources = false}: {manageSources?: boolean} = {}) {
  const [tables, setTables] = useState<TrinketTable[]>([]);
  const [group, setGroup] = useState('');
  const [roll, setRoll] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadV3Trinkets().then(saved => {
      if (active && saved.length) { setTables(saved); setGroup(saved[0].group); }
    }).catch(() => { if (active) setError('Не удалось загрузить сохранённые таблицы.'); });
    return () => { active = false; };
  }, []);
  const table = tables.find(entry => entry.group === group);
  const result = table?.rows.find(row => row.roll === Number(roll));

  const importControl = <label className="roll-field">Локальный файл таблиц безделушек
      <input type="file" accept=".json,application/json" onChange={async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
          const next = await importV3Trinkets(parseV3Trinkets(await file.text()));
          setTables(next);
          setGroup(next[0].group);
          setRoll('');
          setError('');
          await saveDiskBackup();
        } catch {
          setError('Не удалось открыть сверенные таблицы безделушек тома III.');
        }
      }}/>
    </label>;
  if (manageSources) return <details><summary>Импорт таблиц безделушек</summary>{importControl}{error && <p role="alert">{error}</p>}</details>;

  return <details>
    <summary>Безделушки гуманоидов · PDF 8</summary>
    <p>Мастер решает, есть ли находка. Проверка навыка не требуется.</p>
    {manageSources && importControl}
    {error && <p role="alert">{error}</p>}
    {table && <>
      <label className="roll-field">Таблица безделушек
        <select value={group} onChange={event => { setGroup(event.target.value); setRoll(''); }}>
          {tables.map(entry => <option key={entry.group}>{entry.group}</option>)}
        </select>
      </label>
      <label className="roll-field">Результат d8
        <select value={roll} onChange={event => setRoll(event.target.value)}>
          <option value="">Выберите результат</option>
          {table.rows.map(row => <option key={row.roll}>{row.roll}</option>)}
        </select>
      </label>
      {result && <p role="status">{result.result} · Цена: {result.value ?? 'не указана'} · Вес: {result.weight ?? 'не указан'} · PDF {table.pdfPage}</p>}
    </>}
  </details>;
}
