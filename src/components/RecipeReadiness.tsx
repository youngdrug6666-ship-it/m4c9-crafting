import { baseName } from '../player/displayNames';
import {helianaDishes,helianaDishKey,helianaCookingTiers} from '../rulesets/helianaCooking';
import {dishLabels} from './HelianaCooking';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CampaignInventory } from '../types/catalog';
import { playerSourceName, type PlayerRecord } from '../player/catalog';
import { rankBookIngredients, type MissingIngredient } from '../player/recipeReadiness';

export function MissingMaterialLinks({line,material,recipeId}: {line:MissingIngredient;material?:PlayerRecord;recipeId?:string}) {
  const amount = Number(line.quantity.toPrecision(8));
  return <div className="action-row">
    <span>Не хватает: {line.name} · {amount} {line.unit}</span>
    {material && <Link className="text-link" to={'/materials?entry='+encodeURIComponent(material.id)}>Где получить</Link>}
    {material?.unit === line.unit && <Link className="text-link" to={'/trade?'+new URLSearchParams({
      material:material.id,quantity:String(line.quantity), ...(recipeId ? {recipe:recipeId} : {}),
    })}>Купить</Link>}
  </div>;
}

export default function RecipeReadiness({records, campaign}: { records: PlayerRecord[]; campaign: CampaignInventory }) {
  const [query,setQuery] = useState('');
  const [limit,setLimit] = useState(12);
  const term=query.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  const results = useMemo(() => rankBookIngredients(records, campaign), [records, campaign]);
  const materials = useMemo(()=>new Map(records.filter(row=>row.section==='materials').map(row=>[row.id,row])),[records]);
  const cookingStock=campaign.entries.filter(line=>line.ruleSetId==='heliana' && line.sourceBookId==='heliana-en-v2' && !line.instance && line.unit==='шт.' && line.quantity>=1);
  const cookingReady=helianaCookingTiers.some(tier=>cookingStock.some(line=>line.materialId===`heliana:essence:${tier}`))
    ? helianaDishes.filter(dish=>!dish.boss || cookingStock.some(line=>line.materialId===dish.boss)) : [];
  return <section className="panel stack">
    <h2>Рецепты по запасам</h2>
    <p>Проверяются компоненты выбранных запасов. Для Хелианы здесь учитывается зачарование готовой основы, зарегистрированной для рецепта. Инструменты, время, другие основы и особые условия проверяются в мастерской.</p>
    <label className="roll-field">Найти среди рецептов по запасам<input type="search" value={query} onChange={event=>{setQuery(event.target.value);setLimit(12);}}/></label>
    {([
      ['Компоненты собраны', results.ready.filter(row=>[row.recipe.name,row.recipe.aliases,row.recipe.searchAliases].join(' ').toLocaleLowerCase('ru').replaceAll('ё','е').includes(term))],
      ['Не хватает одного вида материала', results.almost.filter(row=>[row.recipe.name,row.recipe.aliases,row.recipe.searchAliases].join(' ').toLocaleLowerCase('ru').replaceAll('ё','е').includes(term))],
    ] as const).map(([label, rows]) => <details key={label} open={rows.length > 0 && rows.length <= 5}>
      <summary>{label} · {rows.length}</summary>
      {!rows.length && <p>Подходящих рецептов пока нет.</p>}
      {rows.slice(0,limit).map(({recipe, missing}) => <div className="workshop-need" key={recipe.id}>
        <Link className="text-link" to={'/recipes?entry='+encodeURIComponent(recipe.id)}>{recipe.name} · {playerSourceName(recipe.source)}</Link>
        {missing.map(line => <MissingMaterialLinks key={line.id ?? line.name} line={line.name==='Подходящая готовая основа'?{...line,name:baseName(recipe)}:line} recipeId={recipe.id} material={line.id ? materials.get(line.id) : undefined}/>)}
      </div>)}
      {rows.length>limit && <button className="quiet-button" type="button" onClick={()=>setLimit(value=>value+12)}>Показать ещё · осталось {rows.length-limit}</button>}
    </details>)}
    <details><summary>Блюда: есть эссенция и обязательный трофей · {cookingReady.length}</summary>
      <p>Обычные ингредиенты можно заменить немагическими без эффекта. Инструменты и условия приготовления проверяются на кухне.</p>
      {!cookingReady.length && <p>Сначала получите кулинарную эссенцию. Для особых блюд нужен также трофей соответствующей охоты.</p>}
      {cookingReady.map(dish=><Link className="ref-link" key={dish.name} to={'/kitchen?dish='+helianaDishKey(dish)}>{dishLabels[dish.name] ?? dish.name}</Link>)}
    </details>
    <Link className="ref-link" to="/workshop?activity=heliana">Проверить варианты зачарования Хелианы</Link>
  </section>;
}

