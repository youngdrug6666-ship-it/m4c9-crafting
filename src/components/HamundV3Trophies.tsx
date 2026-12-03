import { useState } from 'react';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';
import { designateV3Trophy, v3TrophyCandidates, v3TrophyStock } from '../rulesets/hamundV3Trophies';
import { useWorkspace } from '../storage/WorkspaceProvider';

export default function HamundV3Trophies({ rows }: { rows: readonly VerifiedV3Row[] }) {
  const { selected, commit, saving } = useWorkspace();
  const [character, setCharacter] = useState('');
  const [charisma, setCharisma] = useState('');
  const [selectedLoot, setSelectedLoot] = useState('');
  const [helpedKill, setHelpedKill] = useState(false);
  const [oneHand, setOneHand] = useState(false);
  const [replacement, setReplacement] = useState('');
  if (!selected) return null;
  const key = (item: { harvestId: string; materialId: string }) => JSON.stringify([item.harvestId, item.materialId]);
  const candidates = v3TrophyCandidates(selected, rows);
  const trophy = candidates.find(item => key(item) === selectedLoot);
  const name = (id: string) => rows.find(row => row.id === id)?.name ?? id;
  const trophies = selected.hamundV3Trophies ?? [];
  const assigned = new Map<string, number>();
  for (const trophy of trophies) assigned.set(trophy.materialId, (assigned.get(trophy.materialId) ?? 0) + 1);
  const shortages = rows.flatMap(row => {
    const count = assigned.get(row.id);
    if (count === undefined) return [];
    const held = v3TrophyStock(selected,row);
    return held < count ? [{row,held,count}] : [];
  });
  return <details>
    <summary>Трофеи барда · EN PDF 111</summary>
    <p>Запишите подходящую добычу. Тип существа нужен при применении трофея за игровым столом.</p>
    <ul>{trophies.map(t => <li key={JSON.stringify([t.character, key(t)])}>{t.character} · {name(t.materialId)} · {t.creatureType} · {t.weightLb} фнт</li>)}</ul>
    {shortages.map(({row,held,count}) =>
      <p key={row.id}>{row.name} · в инвентаре {held}, назначено трофеев {count}. Уточните у мастера, какие трофеи сохранились.</p>)}
    {candidates.length ? <>
      <label className="roll-field">Персонаж<input value={character} onChange={e => { setCharacter(e.target.value); setReplacement(''); }}/></label>
      <label className="roll-field">Модификатор Харизмы<input type="number" step="1" value={charisma} onChange={e => setCharisma(e.target.value)}/></label>
      <label className="roll-field">Добытый компонент<select value={selectedLoot} onChange={e => setSelectedLoot(e.target.value)}>
        <option value="">Выберите компонент</option>
        {candidates.map(item => <option key={key(item)} value={key(item)}>{item.name} · {item.creatureType} · {item.weightLb} фнт · {item.harvestId}</option>)}
      </select></label>
      <label className="checkbox-label"><input type="checkbox" checked={helpedKill} onChange={e => setHelpedKill(e.target.checked)}/>Персонаж участвовал в гибели существа</label>
      <label className="checkbox-label"><input type="checkbox" checked={oneHand} onChange={e => setOneHand(e.target.checked)}/>Трофей можно поднять одной рукой</label>
      <label className="roll-field">Заменяемый трофей<select value={replacement} onChange={e => setReplacement(e.target.value)}>
        <option value="">Добавить трофей</option>
        {trophies.map((t, index) => t.character === character.trim() && <option key={key(t)} value={index}>{name(t.materialId)}</option>)}
      </select></label>
      <button type="button" disabled={saving || !trophy || !character.trim() || !charisma.trim() || !Number.isSafeInteger(Number(charisma)) || !helpedKill || !oneHand}
        onClick={async () => {
          if (!trophy) return;
          if (await commit(state => designateV3Trophy(state, selected.id, rows, { character, charismaModifier: Number(charisma),
            harvestId: trophy.harvestId, materialId: trophy.materialId, helpedKill, oneHand,
            replacementIndex: replacement === '' ? undefined : Number(replacement) }))) {
            setSelectedLoot(''); setHelpedKill(false); setOneHand(false); setReplacement('');
          }
        }}>Записать трофей</button>
    </> : <p>Для записи нужна добыча этого тома с подтверждённым типом существа и весом менее 10 фнт.</p>}
  </details>;
}
