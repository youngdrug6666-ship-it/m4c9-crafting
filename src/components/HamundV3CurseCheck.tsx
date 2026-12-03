import { privateTable } from "../privateRuntime/tables";
import { useState } from 'react';

export default function HamundV3CurseCheck({ pages }: { pages: readonly number[] }) {
  const [roll, setRoll] = useState('');
  const [effectRoll, setEffectRoll] = useState('');
  const [sourcePage, setSourcePage] = useState(pages[0]);
  const total = Number(roll);
  const valid = Number.isInteger(total) && total >= 1 && total <= 20;
  const effects = [
    privateTable<string>("src/components/HamundV3CurseCheck.tsx#text@1b7675a143438d7f"),
    'Нечестивая аура. Помеха к Уходу за животными и к Убеждению незлых существ.',
    privateTable<string>("src/components/HamundV3CurseCheck.tsx#text@618a9a0b654c70ce"),
    'Шёпот. Помеха ко всем спасброскам Мудрости.',
    'Слабость против ' + (sourcePage === 16 ? 'демонов' : 'дьяволов') + '. Помеха к атакам против них и к спасброскам от их заклинаний и особых атак.',
    privateTable<string>("src/components/HamundV3CurseCheck.tsx#text@8c4f9ac12f4af210"),
  ];
  const effect = effects[Number(effectRoll) - 1];
  return <details>
    <summary>Риск проклятия при использовании предмета · PDF {pages.join(', ')}</summary>
    <p>{privateTable<string>("src/components/HamundV3CurseCheck.tsx#text@726140b8b2419e95")}</p>
    <label className="roll-field">Результат d20 на проклятие
      <input type="number" min={1} max={20} step={1} value={roll} onChange={event => setRoll(event.target.value)}/>
    </label>
    {valid && <p role="status">{total <= 10 ? 'Возникает проклятие.' : 'Проклятие не возникает.'}</p>}
    {valid && total <= 10 && <>
      <p>{privateTable<string>("src/components/HamundV3CurseCheck.tsx#text@4a0bc15d74b5d254")}</p>
      {pages.length > 1 && <label className="roll-field">Таблица проклятия
        <select value={sourcePage} onChange={event => setSourcePage(Number(event.target.value))}>
          {pages.map(page => <option key={page} value={page}>PDF {page}</option>)}
        </select>
      </label>}
      <label className="roll-field">Исход d6 или выбор мастера
        <select value={effectRoll} onChange={event => setEffectRoll(event.target.value)}>
          <option value="">Выберите исход</option>
          {effects.map((_, index) => <option key={index + 1}>{index + 1}</option>)}
        </select>
      </label>
      {effect && <p>{effect} · PDF {sourcePage}</p>}
    </>}
  </details>;
}
