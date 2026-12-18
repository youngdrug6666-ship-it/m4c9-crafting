import {useState} from 'react';
import {findBaseWeaponProfiles,specialWeaponRules,weaponPropertyNames,weaponPropertyRules} from '../encyclopedia/baseWeapon';
const categoryNames={'simple-melee':'Простое рукопашное','simple-ranged':'Простое дальнобойное','martial-melee':'Воинское рукопашное','martial-ranged':'Воинское дальнобойное'};
const damageNames={bludgeoning:'дробящий',piercing:'колющий',slashing:'рубящий'};
const currencies={gp:'зм',sp:'см',cp:'мм'};
export default function BaseWeaponReference({ids}:{ids:readonly string[]}){
 const profiles=findBaseWeaponProfiles(ids);const [selection,setSelection]=useState('');
 const active=profiles.length===1?profiles[0]:profiles.find(p=>p.id===selection);
 if(!profiles.length)return null;
 return <section className="base-weapon-reference">
  <h3>Базовое оружие</h3>
  {profiles.length>1&&<label className="reference-variant">Обычная разновидность<select value={active?.id??''} onChange={event=>setSelection(event.target.value)}><option value="">Выберите оружие</option>{profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
  <small>Обычный образец · SRD 5.1 · D&D 2014</small>
  <p>Особые свойства предмета выше изменяют эти базовые правила.{profiles.length>1&&' Разновидность должна соответствовать рецепту.'}</p>
  {active&&<>
   <p><strong>{active.name} · {categoryNames[active.category]}</strong><br/>{active.damage!==null?<>Базовый урон: {active.damage} {active.damageType&&damageNames[active.damageType]}</>:<>Урон в таблице не указан; см. особое свойство сети.</>}</p>
   {!!active.versatileDamage&&<p>Универсальный хват двумя руками: {active.versatileDamage}.</p>}
   {active.normalRangeFt!==null&&<p>Дальность обычного образца: {active.normalRangeFt}/{active.longRangeFt} футов. За пределами нормальной дальности атаки совершаются с помехой; за пределами дальней — невозможны.</p>}
   {!!active.properties.length&&<p>{active.properties.map(p=>weaponPropertyNames[p]??'Свойство требует уточнения').join(' · ')}</p>}
   <details><summary>Свойства, цена и вес обычного образца</summary>
    <p>Владение оружием позволяет добавлять бонус мастерства к броску атаки им. Без владения этот бонус к атаке не добавляется.</p>
    {active.properties.filter(p=>p!=='special').map(p=><p key={p}><strong>{weaponPropertyNames[p]??'Свойство требует уточнения'}.</strong> {weaponPropertyRules[p]??'Правило свойства не подтверждено.'}</p>)}
    {specialWeaponRules(active).map(rule=><p key={rule}>{rule}</p>)}
    <p>Цена обычного образца: {active.purchasePrice.amount} {currencies[active.purchasePrice.currency]}. {active.weightLb!==null?<>Вес: {active.weightLb} фунтов.</>:<>Вес в таблице не указан.</>} Это не цена изготовления и не подтверждённые цена или вес магического предмета.</p>
   </details>
  </>}
 </section>;
}
