import {useState} from 'react';
import {Link} from 'react-router-dom';
import type {PlayerRecord} from '../player/catalog';
import MaterialReference from './MaterialReference';
import RecipeReference from './RecipeReference';

type Drop={id:string;name:string;die?:number};
export function rollRanges(at:(roll:number)=>Drop|null|undefined){
 const ranges:{from:number;to:number;drop?:Drop|null}[]=[];
 for(let n=1;n<=100;n++){
  const drop=at(n),last=ranges.at(-1);
  if(last&&last.drop?.id===drop?.id&&last.drop?.die===drop?.die)last.to=n;
  else ranges.push({from:n,to:n,drop});
 }
 return ranges;
}
export default function HarvestYields({records,id,name,label}:{records:PlayerRecord[];id:string;name:string;label:string}){
 const [open,toggle]=useState(false);
 const recipes=open?records.filter(r=>r.section==='recipes'&&r.source==='kibbles-ru'&&r.ingredients?.some(i=>i.id===id)):[];
 return <details onToggle={e=>toggle(e.currentTarget.open)}>
  <summary>{label} · {name}</summary>
  {open&&<>
   <Link className="text-link" to={'/materials?entry='+encodeURIComponent(id)}>Карточка материала</Link>
   <MaterialReference id={id} name={name}/>
   {recipes.length?<p>Рецепты · {recipes.length}</p>:<p>В этой системе нет прямой связи с рецептом.</p>}
   {recipes.map(r=><YieldRecipe key={r.id} recipe={r} records={records}/>)}
  </>}
 </details>;
}
function YieldRecipe({recipe,records}:{recipe:PlayerRecord;records:PlayerRecord[]}){
 const [open,toggle]=useState(false);
 return <details onToggle={e=>toggle(e.currentTarget.open)}><summary>{recipe.name}</summary>
  {open&&<RecipeReference record={recipe} records={records} showItem/>}
 </details>;
}
