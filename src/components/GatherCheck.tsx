import {type Ability,useTrades,checkBonus} from '../player/artisans';
import type {ExpeditionKind} from '../rulesets/kibblesGathering';
import {expeditionChecks} from '../encyclopedia/kibblesAcquisition';
import {useLocation} from 'react-router-dom';
import {useState} from 'react';
export type SearchMode='travel'|'stationary'|'ubiquitous'|'target';
export const methods:Record<SearchMode,string>={
 travel:'В пути · от 8 ч',
 stationary:'Весь день · 8 ч',
 target:'Ищу один ресурс · 8 ч',
 ubiquitous:'Повсеместный ресурс · 8 ч'
};
export const asMode=(s:string|null):SearchMode=>s&&Object.hasOwn(methods,s)?s as SearchMode:'stationary'
export function useGatherCheck(kind:ExpeditionKind,mode:SearchMode){
 const {prefs:p}=useTrades()
 const incoming=useLocation().state?.gather;
 const key=[p.id,mode,kind].join('/'),free=mode==='ubiquitous'
 const options:Ability[]=kind==='reagents'?['Мудрость']:kind==='hunting'?['Мудрость','Ловкость']:['Мудрость','Ловкость','Сила']
 const valid=incoming?.profile===p.id&&incoming?.kind===kind&&options.includes(incoming.ability)
 const [choices,set]=useState<Record<string,Ability>>(()=>valid?{[key]:incoming.ability}:{}),
       [manual,override]=useState<Record<string,string>>(()=>valid&&incoming.value!==''&&Number.isSafeInteger(Number(incoming.value))?{[key+incoming.ability]:incoming.value}:{})
 const ability=choices[key]??options[0],value=manual[key+ability]??''
 const check=kind==='reagents'?checkBonus(p,ability,undefined,'herbalist'):checkBonus(p,ability,'Выживание')
 const bonus=value!==''?Number(value):free?undefined:check.bonus
 return {carry:{gather:{profile:p.id,kind,ability,value}},bonus:bonus!==undefined&&Number.isSafeInteger(bonus)?bonus:undefined,fields:<div>
 <strong>{mode==='stationary'?'Две попытки по таблице':mode==='target'?'Одна единица при успехе · кроме эссенций':free?'СЛ 8 · 1к12 единиц':'Одна попытка в пути'}</strong>
 <p>{free?'Характеристику и применимое владение уточните у мастера.':expeditionChecks[kind]} {mode==='travel'?'Медленный переход по дикой местности вне поселений и сельхозугодий. Одна попытка с помехой, берите меньший итог двух к20.':''}</p>
 <div className="action-row">{!free&&options.length>1&&<label className="roll-field">Характеристика<select value={ability} onChange={e=>set({...choices,[key]:e.target.value as Ability})}>{options.map(a=><option key={a}>{a}</option>)}</select></label>}
 <label className="roll-field">Весь бонус к к20<input type="number" step={1} placeholder={free||check.bonus===undefined?'Введите с учётом владений':String(check.bonus)} value={value} onChange={e=>override({...manual,[key+ability]:e.target.value})}/></label>
 {!free&&<small>{p.name} · {ability}{check.multiplier===2?' + двойное мастерство':check.multiplier?' + мастерство':' без мастерства'}{check.bonus===undefined?' · профиль заполнен частично':''}</small>}</div></div>}
}
