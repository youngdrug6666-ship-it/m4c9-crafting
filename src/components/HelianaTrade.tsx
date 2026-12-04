import { helianaEssenceLabel, helianaCreatureTypeLabel } from '../data/helianaLabels';
import { useState, type FormEvent } from 'react';
import { helianaTraderOffer, helianaTradeValue, helianaEssenceTrade, helianaTradeDemand, helianaQuirkValue } from '../rulesets/helianaTrade';

export interface ComponentOffer { component: string; demand?: string; sell: number; buy: number }

export default function HelianaTrade({onOffer, expanded=false}: {onOffer?:(offer?:ComponentOffer)=>void; expanded?:boolean} = {}) {
  const [result, setResult] = useState('');
  const [quirkResult, setQuirkResult] = useState('');
  function calculateQuirkValue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = helianaQuirkValue(Number(data.get('price')), Number(data.get('boons')), Number(data.get('flaws')), data.has('commissioned'));
    setQuirkResult(`Цена: ${value.gp.toLocaleString('ru-RU', { maximumFractionDigits: 3 })} зм · поправка ${value.percent > 0 ? '+' : ''}${value.percent}%`);
  }
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const population = data.get('population');
    const { total, offer, modifier, reset } = helianaTraderOffer(
      Number(data.get('investigation')), Number(data.get('persuasion')), population ? Number(population) : undefined,
    );
    const component = String(data.get('component') ?? '');
    const essence = Object.keys(helianaEssenceTrade).find(key => key === component) as keyof typeof helianaEssenceTrade | undefined;
    const demand = Object.keys(helianaTradeDemand).find(key => key === data.get('demand')) as keyof typeof helianaTradeDemand | undefined;
    const value = component ? helianaTradeValue(essence ?? Number(component), data.has('supplies'), demand) : undefined;
    onOffer?.(value && offer ? { component,demand,sell:value.sell*offer.buyer/100,buy:value.buy*offer.seller/100 } : undefined);
    setResult([
      `Итог ${total}`,
      offer ? `Покупатель предлагает ${offer.buyer}%, продавец просит ${offer.seller}% от базовой цены` : 'Торговец не найден',
      value && `Базовая цена: продажа ${value.sell} зм, покупка ${value.buy} зм`,
      value && offer && `По предложению: получите ${value.sell * offer.buyer / 100} зм, заплатите ${value.buy * offer.seller / 100} зм`,
      reset && `Модификатор поселения ${modifier}. Новое предложение через ${reset}`,
    ].filter(Boolean).join(' · '));
  }
  return <details className="panel" open={expanded || undefined}>
    <summary>Поиск торговца компонентами Хелианы</summary>
    <p>Поиск занимает день и стоит 25 зм. Калькулятор показывает предложение торговца.</p>
    <form onSubmit={calculate} onChange={() => {setResult('');onOffer?.();}}>
      <label className="roll-field">Интеллект (Расследование)<input name="investigation" type="number" required/></label>
      <label className="roll-field">Харизма (Убеждение)<input name="persuasion" type="number" required/></label>
      <label className="roll-field">Население поселения для необязательного правила<input name="population" type="number" min="1"/></label>
      <label className="roll-field">Компонент для расчёта цены
        <select name="component">
          <option value="">Только предложение в процентах</option>
          {[5, 10, 15, 20, 25].map(dc => <option key={dc} value={dc}>Компонент СЛ {dc}</option>)}
          {Object.keys(helianaEssenceTrade).map(tier => <option key={tier} value={tier}>{helianaEssenceLabel(tier)}</option>)}
        </select>
      </label>
      <label><input name="supplies" type="checkbox"/> Используются расходники разделки</label>
      <label className="roll-field">Необязательная поправка спроса для обычного компонента
        <select name="demand">
          <option value="">Без поправки</option>
          {Object.entries(helianaTradeDemand).map(([type, multiplier]) =>
            <option key={type} value={type}>{helianaCreatureTypeLabel(type)} · ×{multiplier}</option>)}
        </select>
      </label>
      <button>Рассчитать предложение</button>
    </form>
    {result && <p role="status">{result}</p>}
    <details>
      <summary>Цена изделия с особенностями</summary>
      <form onSubmit={calculateQuirkValue} onChange={() => setQuirkResult('')}>
        <label className="roll-field">Базовая цена (зм)<input name="price" type="number" min="0" step="0.01" required/></label>
        <label className="roll-field">Преимущества изготовления и зачарования<input name="boons" type="number" min="0" max="6" defaultValue="0" required/></label>
        <label className="roll-field">Изъяны изготовления и зачарования<input name="flaws" type="number" min="0" max="6" defaultValue="0" required/></label>
        <label><input name="commissioned" type="checkbox"/> Изготовлено на заказ по согласованной цене</label>
        <button>Рассчитать цену изделия</button>
      </form>
      {quirkResult && <p role="status">{quirkResult}</p>}
    </details>
  </details>;
}
