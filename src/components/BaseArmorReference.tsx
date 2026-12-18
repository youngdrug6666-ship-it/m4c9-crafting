import {useState} from 'react';
import {findBaseArmorProfiles} from '../encyclopedia/baseArmor';
const categoryNames={light:'Лёгкий',medium:'Средний',heavy:'Тяжёлый',shield:'Щит'};
export default function BaseArmorReference({ids}:{ids:readonly string[]}){
 const profiles=findBaseArmorProfiles(ids);
 const [selection,setSelection]=useState('');
 const active=profiles.length===1?profiles[0]:profiles.find(profile=>profile.id===selection);
 if(!profiles.length)return null;
 return <section className="base-armor-reference">
  <h3>Базовый доспех</h3>
  {profiles.length>1&&<label className="reference-variant">Обычная разновидность<select value={active?.id??''} onChange={event=>setSelection(event.target.value)}><option value="">Выберите доспех</option>{profiles.map(profile=><option key={profile.id} value={profile.id}>{profile.name}</option>)}</select></label>}
  <small>Обычный образец · SRD 5.1 · D&D 2014</small>
  <p>Особые свойства предмета выше изменяют эти базовые правила.{profiles.length>1&&' Выбор разновидности здесь не подтверждает возможность её изготовления выбранным рецептом.'}</p>
  {active&&<>
   <p><strong>{active.name} · {categoryNames[active.category]}</strong><br/>КД обычного образца: {active.armorClass}</p>
   {active.category==='heavy'&&<p>У обычного образца модификатор Ловкости не добавляется к КД и не уменьшает её, если отрицателен.</p>}
   {active.strengthForFullSpeed!==null&&<p>У обычного образца при Силе ниже {active.strengthForFullSpeed} скорость уменьшается на 10 футов.</p>}
   <p>{active.stealthDisadvantage?'У обычного образца — помеха на проверки Ловкости (Скрытность).':'Обычный образец не накладывает помеху на проверки Ловкости (Скрытность).'}</p>
   <details><summary>Ношение, цена и вес обычного образца</summary>
    <p>Для обычного образца без соответствующего владения: помеха на проверки характеристик, спасброски и броски атаки, использующие Силу или Ловкость; нельзя творить заклинания.</p>
    <p>Надеть: {active.don}. Снять: {active.doff}.{active.category!=='shield'&&' Помощь другого существа сокращает время снятия вдвое. КД доспеха действует после полного надевания.'}</p>
    {active.category==='shield'&&<p>Щит занимает одну руку. Одновременно можно получать преимущество только от одного щита.</p>}
    <p>Обычный образец: {active.purchasePriceGp} зм, {active.weightLb} фунтов. Это не цена изготовления и не подтверждённые цена или вес магического предмета.</p>
   </details>
  </>}
 </section>;
}
