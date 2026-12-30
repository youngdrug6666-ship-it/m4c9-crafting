import {useState} from 'react';
import {Link} from 'react-router-dom';
import {playerSourceName,type PlayerRecord} from '../player/catalog';
import {referenceRarity} from '../encyclopedia/format';
import {
  recipeComparisonParts,recipeComparisonReason,recipeComparisonTerms,
  recipeMethodLabel,recipeResultLabel,relatedRecipeMethods,
} from '../player/recipeDistinctions';

interface Props {
  record:PlayerRecord;
  records:readonly PlayerRecord[];
  recipes?:readonly PlayerRecord[];
}

export default function RecipeComparison({record,records,recipes}:Props) {
  const [all,setAll]=useState(false);
  if(!record.source.startsWith('hamund-v'))return null;
  const rows=recipes??relatedRecipeMethods(record,records);
  if(rows.length<2)return null;
  const other=rows.filter(row=>row.id!==record.id);
  if(!other.length)return null;
  const terms=recipeComparisonTerms(record);
  const shared=terms && other.every(row=>recipeComparisonTerms(row)===terms);
  const reason=recipeComparisonReason(record);
  const differentTiers=rows.some(row=>row.rarity!==record.rarity);
  const visible=[record,...(all?other:other.slice(0,4))];
  return <details className="related-recipe">
    <summary>Сравнить {reason?'варианты':'способы'} · {rows.length}</summary>
    {reason&&<p>{reason}</p>}
    <p>{playerSourceName(record.source)}{shared?' · '+terms:''}</p>
    <ul className="stack">{visible.map(row=>{
      const label=recipeMethodLabel(row)||row.name;
      const result=recipeResultLabel(row);
      const title=[label,result&&!label.includes(result)?result:undefined,
        differentTiers&&row.rarity?referenceRarity(row.rarity):undefined].filter(Boolean).join(' · ');
      const parts=recipeComparisonParts(row);
      return <li key={row.id}>
        {row.id===record.id?<strong aria-current="true">{title} · выбран</strong>
          :<Link className="text-link" to={'/recipes?entry='+encodeURIComponent(row.id)}>{title} →</Link>}
        {parts&&<div>{parts}</div>}
        {!shared&&<div>{recipeComparisonTerms(row)}</div>}
        {row.blocked&&<div>Только справка</div>}
      </li>;
    })}</ul>
    {rows.length>5&&<button type="button" className="text-link" aria-expanded={all} onClick={()=>setAll(!all)}>
      {all?'Свернуть список':'Ещё '+(rows.length-5)}
    </button>}
  </details>;
}
