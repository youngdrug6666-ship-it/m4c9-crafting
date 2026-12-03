import {availableHamundRecipes as listHamundRecipes,availableHarvestCatalog as loadHarvestCatalog} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import {type HamundRecipe} from '../private/hamundRecipes';
import {hamundConditionText,hamundSourceNote} from '../rulesets/sourceCorrections';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';

import {listAvailableRecipes as listPersonalRecipes} from '../private/recipeBatch';
import {personalMaterialRecord} from '../private/materialRecord';

export default function PersonalMaterialDetail({id}:{id:string}){
 const [material,setMaterial]=useState<ReturnType<typeof personalMaterialRecord>>();
 const [hamundRecipes,setHamundRecipes]=useState<HamundRecipe[]>([]);
 const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{let active=true;setLoading(true);setError('');setMaterial(undefined);
  Promise.all([loadHarvestCatalog(),listPersonalRecipes(),listHamundRecipes()]).then(([harvest,recipes,hamund])=>{if(active){setMaterial(personalMaterialRecord(id,harvest,recipes));setHamundRecipes(hamund.filter(r=>r.ingredients.some(i=>i.materialId===id)));}}).catch(e=>{if(active)setError(String(e));}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[id]);
 return <div className="page"><Link className="back-link" to="/inventory">← Инвентарь</Link>{loading?<p role="status">Загрузка личного материала…</p>:error?<p role="alert">Не удалось прочитать личную базу: {error}</p>:!material?<><h1 className="page-title">Запись не найдена</h1><p>{privateTable<string>("src/components/PersonalMaterialDetail.tsx#text@b332cac9effabb84")}</p><Link to="/library">Личная библиотека →</Link></>:<>
  <p className="eyebrow gold">Личная проверенная база · {material.row||material.tool?'Хамунд · том 1':'Кибблз'}</p><h1 className="page-title">{material.name}</h1>
  <div className="detail-grid"><section className="panel"><h2>Материал и источник</h2><p>Единица: {material.unit}</p>{material.row&&<><p>PDF с. {material.row.source.pdfPage} · печатная с. {material.row.source.printedPage}</p><p>СЛ разделки: {material.row.dc} · количество: {material.row.quantity} {material.row.unit}</p><p>Стоимость по таблице: {material.row.price?`${material.row.price.amount} ${material.row.price.currency}`:'Не указана'} · вес: {material.row.weight?`${material.row.weight.amount} ${material.row.weight.unit}`:'Не указан'}</p>{material.row.conditions&&<p className="condition">{hamundConditionText(material.row.conditions)}</p>}{material.row.sourceNote&&<p className="missing">{hamundSourceNote(material.row.sourceNote,hamundRecipes.some(r=>r.status==='available'))}</p>}</>}{material.tool&&<p>{privateTable<string>("src/components/PersonalMaterialDetail.tsx#text@2b789425b1336f92")}</p>}{!material.row&&!material.tool&&<p>{privateTable<string>("src/components/PersonalMaterialDetail.tsx#text@473dcdcd9f9e0bcb")}</p>}</section>
  <section className="panel"><h2>Источники добычи</h2>{material.monster?<Link className="ref-link" to={`/harvest?personalMonster=${encodeURIComponent(material.monster.id)}`}><span><strong>{material.monster.name.ru}</strong><small>Открыть проверенную разделку</small></span>→</Link>:<p className="missing">Подтверждённый источник добычи не найден.</p>}</section>
  <section className="panel"><h2>Проверенные рецепты</h2>{hamundRecipes.map(recipe=><Link className="ref-link" key={recipe.id} to={`/recipes/${recipe.id}`}><span><strong>{recipe.name}{recipe.variant?' · '+recipe.variant:''}</strong><small>Хамунд · PDF{recipe.pdfPage} · нужно {recipe.ingredients.find(i=>i.materialId===id)?.quantity} {material.unit} · {recipe.status==='available'?'Доступен крафт':'Заблокирован'}</small></span>→</Link>)}{material.recipes.length?material.recipes.map(recipe=><Link className="ref-link" key={recipe.id} to={`/workshop?personalRecipe=${encodeURIComponent(recipe.id)}`}><span><strong>{recipe.name}</strong><small>Кибблз · PDF с. {recipe.page} · нужно {recipe.ingredients.find(i=>i.materialId===id)?.quantity} {material.unit}</small></span>→</Link>):!hamundRecipes.length&&<p className="missing">{privateTable<string>("src/components/PersonalMaterialDetail.tsx#text@bae272b29c895258")}</p>}</section></div>
 </>}</div>;
}
