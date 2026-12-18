import {useState} from 'react';
import {scrollLevels,scrollTerms} from '../encyclopedia/kibblesScroll';

export function KibblesScrollReference(){
 const [choice,setChoice]=useState('');
 const terms=choice===''?undefined:scrollTerms(Number(choice));
 return <div className="stack">
  <label className="reference-variant">Уровень заклинания
   <select value={choice} onChange={event=>setChoice(event.target.value)}>
    <option value="">Выберите по описанию заклинания</option>
    {scrollLevels.map((_,level)=><option key={level} value={level}>{level?level+'-й уровень':'Заговор'}</option>)}
   </select>
  </label>
  {terms&&<div aria-live="polite">
   <strong>{terms.rarity} · {terms.price.toLocaleString('ru-RU')} зм · {terms.hours} ч · СЛ {terms.dc} · проверок {terms.checks}</strong>
   <p>Редкость компонентов — {terms.componentRarity.toLowerCase()}.</p>
   <ul>
    <li>Магические чернила × {terms.ink} · по {terms.inkGp} зм</li>
    <li>Пергамент × 1 · {terms.parchmentGp===0.1?'1 см':terms.parchmentGp+' зм'}</li>
    <li>{terms.essence?'Эссенция × 1. Тип зависит от списка, из которого доступно заклинание.':'Для заговора эссенция не нужна.'}</li>
   </ul>
  </div>}
  <details><summary>Как написать свиток</summary>
   <p>Если вы умеете накладывать заклинание, вы знаете его формулу. Можно воспользоваться свитком того же заклинания с повышением СЛ на 2. Для самостоятельного изучения нужны владение Магией, наставник или книга и по 8 часов на уровень заклинания.</p>
   <p>Каждые 2 часа бросайте к20 и прибавляйте модификатор Интеллекта. Бонус мастерства за инструменты каллиграфа учитывается при владении Магией. Успех даёт 2 часа прогресса. Провал не даёт прогресса, а три провала подряд уничтожают прогресс и материалы.</p>
   <p>С разрешения мастера жрец может использовать Мудрость и Религию. Получившееся священное писание доступно только последователям той же веры.</p>
   {terms?.essence!==0&&<p>Если требуется эссенция, вместо неё создатель может накладывать это заклинание при каждой проверке написания. Каждая такая проверка даёт одну степень истощения.</p>}
  </details>
  <details><summary>Как заменить свиток при зачаровании</summary>
   <p>Зачарователь может заменить один свиток, если сам накладывает нужное заклинание при каждой проверке зачарования. За каждую проверку он получает одну степень истощения. Второй свиток может заменить другой заклинатель на тех же условиях.</p>
   <p>Этот вариант учитывается за игровым столом. Мастерская автоматически не заменяет свитки.</p>
  </details>
 </div>;
}
