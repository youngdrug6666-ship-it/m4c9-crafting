import {availableHamundRecipes as listHamundRecipes} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {type HamundRecipe} from '../private/hamundRecipes';

const hideVariants = ['hamund-v1-craft-frost-bag-ghast-hide','hamund-v1-craft-frost-bag-ghoul-hide'];

export default function HamundFrostBagAlternatives() {
  const [variants,setVariants]=useState<HamundRecipe[]>();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    listHamundRecipes().then(recipes=>{
      if(active)setVariants(recipes.filter(r=>hideVariants.includes(r.id)&&!r.blockedReason));
    }).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[]);
  return <section className="panel">
    <h2>Варианты из шкур · Хамунд, том 1</h2>
    <p>{privateTable<string>("src/components/HamundFrostBagAlternatives.tsx#text@4f9a3bb457479641")}</p>
    {failed?<p role="alert">Не удалось загрузить рецепты первого тома.</p>:!variants?<p role="status">Загрузка вариантов…</p>:variants.length===0?
      <p>Для этих ветвей нужен проверенный пакет крафта первого тома.</p>:
      variants.map(recipe=><Link className="ref-link" key={recipe.id} to={`/recipes/${recipe.id}`}>
        {recipe.ingredients[0].name} · открыть рецепт тома 1 →
      </Link>)}
  </section>;
}
