import { useState, type FormEvent } from 'react';
import { helianaCraftWorkHour, helianaHiredShift, helianaHourlyRates, helianaTeamCheck } from '../rulesets/helianaCraftLabor';

export default function HelianaLabor() {
  const [result, setResult] = useState('');
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setResult('');
    try {
      if (data.has('hour')) {
        const result = helianaCraftWorkHour(Number(data.get('hour')), Number(data.get('constitution')), Number(data.get('exhaustion')));
        setResult(!result.allowed ? 'При пяти уровнях истощения ремесленник не может работать.'
          : result.saveDc === null ? 'Спасбросок за этот час не нужен.' : `Спасбросок Телосложения в конце часа · СЛ ${result.saveDc}.`);
      } else if (data.has('shifts')) {
        const shifts = String(data.get('shifts')).trim().split(/\r?\n/).map(line => {
          const fields = line.trim().split(/\s+/);
          if (fields.length !== 2) throw new Error('Укажите часы и итог проверки каждого ремесленника');
          return { hours: Number(fields[0]), checkTotal: Number(fields[1]) };
        });
        setResult(`Итог командной проверки · ${helianaTeamCheck(shifts)}.`);
      } else {
        const shift = helianaHiredShift(data.get('kind') as Parameters<typeof helianaHiredShift>[0],
          data.get('rank') as Parameters<typeof helianaHiredShift>[1], Number(data.get('hours')));
        setResult(`Стоимость смены ${shift.costGp} зм · эффективные часы ${shift.effectiveHours} · модификатор проверки +${shift.checkModifier}.`);
      }
    } catch (error) {
      setResult(error instanceof Error ? error.message : String(error));
    }
  }
  return <details className="panel">
    <summary>Ремесленная работа Heliana · PDF 115</summary>
    <form onSubmit={calculate}>
      <label className="roll-field">Час работы в этот день<input name="hour" type="number" min="1" max="24" required/></label>
      <label className="roll-field">Модификатор Телосложения<input name="constitution" type="number" defaultValue="0" required/></label>
      <label className="roll-field">Текущий уровень истощения<input name="exhaustion" type="number" min="0" max="6" defaultValue="0" required/></label>
      <button>Проверить рабочий час</button>
    </form>
    <form onSubmit={calculate}>
      <label className="roll-field">Вид работы<select name="kind">
        {Object.keys(helianaHourlyRates).map((key, index) =>
          <option key={key} value={key}>{['Изготовление', 'Зачарование', 'Ковка'][index]}</option>)}
      </select></label>
      <label className="roll-field">Квалификация<select name="rank">
        <option value="journeyman">Подмастерье</option><option value="expert">Эксперт</option><option value="master">Мастер</option>
      </select></label>
      <label className="roll-field">Часы смены<input name="hours" type="number" min="0.25" max="12" step="0.25" required/></label>
      <button>Рассчитать наём</button>
    </form>
    <form onSubmit={calculate}>
      <label className="roll-field">Фактические часы и итог проверки каждого ремесленника, по одному на строку
        <textarea name="shifts" placeholder="8 17" required/>
      </label>
      <button>Рассчитать командную проверку</button>
    </form>
    {result && <p role="status">{result}</p>}
  </details>;
}
