import {CheckHelp} from './FieldGuide';
import {helianaCheckLabel,helianaCreatureTypeLabel,helianaSizeLabel} from '../data/helianaLabels';
import {helianaAllowsSpellcastingHarvest,helianaHarvestTiming,helianaHarvestSkills} from '../rulesets/helianaHarvesting';
import {findHarvestRule,harvestSkill} from '../encyclopedia/harvestReferences';
import ReferenceTooltip from './ReferenceTooltip';
export default function HarvestReference({bookId,creatureType,size}:{bookId:string;creatureType?:string;size?:string}){
 if(bookId==='heliana-en-v2')return <HelianaHarvestReference creatureType={creatureType} size={size}/>;
 const rule=findHarvestRule(bookId);if(!rule)return null;
 const duration=size==='huge'?'СЛ мин':size==='gargantuan'?'2 × СЛ мин':size&&['tiny','small','medium','large'].includes(size)?'СЛ ÷ 5 мин':rule.durationSummary??rule.duration;
 const skill=harvestSkill(bookId,creatureType);
 return <section className="harvest-reference concise-harvest">
  <div className="loot-lead">{skill?<CheckHelp ability="Ловкость" skill={skill}/>:rule.summary}
   <span className="part-duration"> · {duration} на часть
   <ReferenceTooltip label="Время, результат и неудача">{rule.duration+' '+rule.outcome+' '+rule.failure}</ReferenceTooltip></span>
  </div>
  <details className="loot-rules"><summary>Как проверить · инструменты и условия</summary>
   {skill&&<p>к20 + модификатор Ловкости + бонус мастерства при владении. Один итог для всех частей. Сравните его со СЛ каждой части. При равенстве проверка успешна.</p>}
   <p>{rule.checks[2]+' '+rule.proficiency[0]}</p>
   <ul className="reference-conditions">{[...rule.checks.slice(0,2),...rule.proficiency.slice(1),...rule.tools,...rule.restrictions,...rule.supplies].map(text=><li key={text}>{text}</li>)}</ul>
  </details>
 </section>;
}

const helianaSizes = ['tiny','small','medium','large','huge','gargantuan'] as const;

export function HelianaHarvestTimingTable() {
 return <div className="reference-ingredients"><table>
  <thead><tr><th>Размер</th><th>Время</th><th>Максимум помощников</th></tr></thead>
  <tbody>{helianaSizes.map(size=>{
   const {minutes,helpers}=helianaHarvestTiming(size);
   return <tr key={size}><td data-label="Размер">{helianaSizeLabel(size)}</td><td data-label="Время">{minutes} мин.</td><td data-label="Максимум помощников">{helpers}</td></tr>;
  })}</tbody>
 </table></div>;
}

export function HelianaHarvestSkillTable() {
 return <details><summary>Навыки по типам существ</summary><div className="reference-ingredients"><table>
  <thead><tr><th>Тип существа</th><th>Навык</th><th>Альтернатива при разделке</th></tr></thead>
  <tbody>{(Object.keys(helianaHarvestSkills) as (keyof typeof helianaHarvestSkills)[]).map(type=>
   <tr key={type}><td data-label="Тип существа">{helianaCreatureTypeLabel(type)}</td>
    <td data-label="Навык">{helianaCheckLabel(helianaHarvestSkills[type])}</td>
    <td data-label="Альтернатива при разделке">{helianaAllowsSpellcastingHarvest(type)?'Заклинательная характеристика':'—'}</td></tr>
  )}</tbody>
 </table></div></details>;
}

function HelianaHarvestReference({creatureType,size}:{creatureType?:string;size?:string}) {
 const label=creatureType?.trim().toLowerCase();
 const type=Object.keys(helianaHarvestSkills).find(key=>key===label || helianaCreatureTypeLabel(key).toLowerCase()===label) as keyof typeof helianaHarvestSkills|undefined;
 const knownSize=helianaSizes.find(value=>value===size?.toLowerCase());
 const skill=type?helianaCheckLabel(helianaHarvestSkills[type]):undefined;
 const timing=knownSize?helianaHarvestTiming(knownSize):undefined;
 return <section className="harvest-reference">{skill&&<CheckHelp ability="Ловкость" skill={skill}/>}
  <p>Сложите итоги оценки (Интеллект) и разделки (Ловкость), затем прибавьте вклад помощников. Навык определяется типом существа. При работе в одиночку обе проверки идут с помехой.</p>
  {type&&<p>Навык: {helianaCheckLabel(helianaHarvestSkills[type])}.{helianaAllowsSpellcastingHarvest(type)&&' Для проверки разделки можно использовать заклинательную характеристику вместо Ловкости.'}</p>}
  {timing&&<p>Время: {timing.minutes} мин. Максимум помощников: {timing.helpers}.</p>}
  <details><summary>Порядок сбора и ограничения</summary><ul className="reference-conditions">
   <li>Расположите компоненты в порядке сбора. СЛ каждой строки равна сумме её СЛ и СЛ всех предыдущих строк, включая каждую отдельную единицу.</li>
   <li>Помощник добавляет свой бонус мастерства, если владеет нужным навыком или имеет черту «Знаток разделки», или половину бонуса с округлением вниз в противном случае.</li>
   <li>Начните в течение минуты после гибели. Если существо погибло под действием связи с душой, срок увеличивается до суток. При опоздании или прерывании сбора добыча портится.</li>
   <li>Особые охоты могут добавлять условия для конкретных трофеев.</li>
  </ul></details>
 </section>;
}
