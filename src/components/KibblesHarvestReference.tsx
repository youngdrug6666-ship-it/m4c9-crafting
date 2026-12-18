import {useState} from 'react';
import {Link} from 'react-router-dom';
import {basicCovers,basicSizes,kibblesBasicPlan,kibblesCoverModifiers,kibblesMeatGrades} from '../rulesets/kibblesBasic';

export default function KibblesHarvestReference(){
 const [cover,setCover]=useState<(typeof basicCovers)[number]>('Без покрова');
 const [plant,setPlant]=useState(false);
 return <section className="panel reference-rule-page"><h2>Добыча по Kibbles’ Crafting</h2>
  <h3>Обычная разделка</h3>
  <p>Проверка Мудрости (Выживание) обычно занимает 10 минут. При повторной разделке той же туши учитывайте помеху. Состав добычи зависит от размера и анатомии.</p>
  <label className="checkbox-label"><input type="checkbox" checked={plant} onChange={event=>setPlant(event.target.checked)}/>Сбор пищи с растения</label>
  {!plant&&<label className="reference-variant">Покров<select value={cover} onChange={event=>setCover(basicCovers.find(value=>value===event.target.value)??'Без покрова')}>
   {basicCovers.map(value=><option key={value}>{value}</option>)}
  </select></label>}
  <div className="reference-ingredients"><table>
   <thead><tr><th>Размер</th><th>Базовая СЛ</th><th>Добыча</th></tr></thead>
   <tbody>{basicSizes.map(size=>{
    const {dc,yields}=kibblesBasicPlan(size,cover,plant);
    return <tr key={size}><td data-label="Размер">{size}</td><td data-label="Базовая СЛ">{dc??'—'}</td>
     <td data-label="Добыча">{yields.length?<ul className="reference-conditions">{yields.map(row=><li key={row.id}>
      <Link to={'/materials?entry='+encodeURIComponent(row.id)}>{row.name}</Link> · {row.dice?row.dice+'к'+row.sides:row.fixed}
     </li>)}</ul>:'—'}</td></tr>;
   })}</tbody>
  </table></div>
  <details><summary>Особое мясо и покровы</summary>
   <p>Особой добычей можно заменить до половины обычной. Если повышенная СЛ не достигнута, сохраняется обычная добыча.</p>
   <ul className="reference-conditions">
    {kibblesMeatGrades.map(grade=><li key={grade.id}><Link to={'/materials?entry='+encodeURIComponent(grade.id)}>{grade.name}</Link> · ПО от {grade.minCr}, СЛ +{grade.extraDc}.</li>)}
    <li>Прочная шкура или чешуя · ПО от {kibblesCoverModifiers.sturdy.minCr}, КД от 16, СЛ +{kibblesCoverModifiers.sturdy.extraDc}.</li>
    <li>Стойкая шкура или чешуя · ПО от {kibblesCoverModifiers.resistant.minCr}, подтверждённое сопротивление стихии, СЛ +{kibblesCoverModifiers.resistant.extraDc}.</li>
    <li>Драконья чешуя · дракон с ПО от {kibblesCoverModifiers.dragon.minCr}, подтверждённое соответствующее сопротивление, СЛ +{kibblesCoverModifiers.dragon.extraDc}.</li>
   </ul>
  </details>
  <h3>Сбор в дикой местности</h3>
  <p>Восемь часов целенаправленного сбора дают два броска по таблице. При медленном переходе доступна одна попытка с помехой.</p>
  <ul className="reference-conditions">
   <li>Реагенты: Мудрость. Для бонуса мастерства требуется набор травника и владение им.</li>
   <li>Материалы: Сила, Ловкость или Мудрость. Бонус мастерства применяется при владении Выживанием.</li>
   <li>Охота: Ловкость или Мудрость. Бонус мастерства применяется при владении Выживанием.</li>
  </ul>
 </section>;
}
