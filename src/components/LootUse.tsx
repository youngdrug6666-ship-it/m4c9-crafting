import {kUses} from '../player/kibblesMeals';
import {dishesFor} from '../player/mealFinder';
import {anatomyLabels,type anatomyStatus} from '../encyclopedia/anatomyStatus';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Link} from 'react-router-dom';
import type {PlayerRecord} from '../player/catalog';
import {catalogPreview} from '../encyclopedia/catalogPreview';
import {findMaterialProperties,referenceMaterialPrice} from '../encyclopedia/materials';
import {playerText} from '../player/text';
import ReferenceTooltip from './ReferenceTooltip';
import MaterialReference,{MaterialRuleNotices,MaterialCookingReference} from './MaterialReference';
import RecipeReference from './RecipeReference';

const cache=new WeakMap<readonly PlayerRecord[],Map<string,PlayerRecord[]>>();
function recipesFor(rows:readonly PlayerRecord[],id:string){
 let index=cache.get(rows);
 if(!index){
  index=new Map();
  for(const r of rows){
   if(r.section!=='recipes')continue;
   const ids=new Set([...(r.ingredients??[]),...(r.essences??[]),...(r.referenceVariants??[]).flatMap(v=>v.ingredients)].map(i=>i.id));
   for(const part of ids){
    const key=r.source+'|'+part;
    if(!index.has(key))index.set(key,[]);
    index.get(key)!.push(r);
   }
  }
  cache.set(rows,index);
 }
 return index.get(id)??[];
}
export default function LootUse({m,rows,donor,only='both',anatomy}:{donor?:string;anatomy?:ReturnType<typeof anatomyStatus>;m:PlayerRecord;rows:readonly PlayerRecord[];only?:'label'|'uses'|'both'}){
 const [active,show]=useState<PlayerRecord>();
 const [expanded,expand]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(active){dialog.current?.showModal();dialog.current?.scrollTo(0,0)}},[active]);
 const dishes=m.source==='kibbles-ru'?kUses(m):dishesFor(m);
 const recipes=recipesFor(rows,m.source+'|'+m.id);
 const props=findMaterialProperties(m.id);
 const guide=m.componentGuide;
 const use=props?.independentUses[0]??props?.summary??(guide?.trade?guide.purpose:guide?.summary);
 const price=guide?.trade;
 const quote=price&&`За единицу без расходников: продать за ${price.ordinary.sell} зм, купить за ${price.ordinary.buy} зм. С расходниками: продать за ${price.supplied.sell} зм, купить за ${price.supplied.buy} зм. На начатую единицу нужно расходников на ${price.supplies} зм. Цены до поправок спроса и торга.`;
 const value=quote??[m.harvest?.price??referenceMaterialPrice(m.id)??m.marketSource?.price,m.harvest?.weight].filter(Boolean).join(' · ');
 const explanation=anatomy?anatomyLabels[anatomy.status]+'. '+anatomy.reason:undefined;
 function preview(r:PlayerRecord){
  if(r!==m||!anatomy||!price)return [catalogPreview(r,rows,x=>x),r===m?value:null].filter(Boolean).join('\n');
  return [
   [r.name,r.facts?.[0]?.value].filter(Boolean).join(' · '),
   explanation,guide?.hazard,use&&playerText(use),
   `Без расходников · продажа ${price.ordinary.sell} зм, покупка ${price.ordinary.buy} зм.`,
   `С расходниками · продажа ${price.supplied.sell} зм, покупка ${price.supplied.buy} зм.`,
   `Затраты на начатую единицу · ${price.supplies} зм. Цены до поправок спроса и торга.`,
   recipes.length?'Для изготовления: '+recipes.slice(0,3).map(x=>x.name).join(', ')+(recipes.length>3?' и ещё '+(recipes.length-3):''):null
  ].filter(Boolean).join('\n');
 }
 function link(r:PlayerRecord){
  return <ReferenceTooltip key={r.id} titleButton label={r.name} onActivate={()=>show(r)}>{()=>preview(r)}</ReferenceTooltip>
 }
 return <>{only!=='uses'&&<span className="loot-name">{link(m)}</span>}
 {only!=='label'&&<div className="loot-use">
 {use&&<span>{playerText(use).split(/(?<=[.!?])\s/)[0]}</span>}
 {recipes.length>0&&<div className="recipe-names">{(expanded?recipes:recipes.slice(0,2)).map(link)}
 {recipes.length>2&&<button type="button" className="use-count" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Свернуть рецепты':'Ещё рецептов · '+(recipes.length-2)}</button>}</div>}
 {!!dishes.length&&(m.source==='kibbles-ru'?<div className="meal-uses"><strong>Блюда</strong>{kUses(m).map(d=><Link key={d.id} to={'/cooking?kmeal='+d.id}>{d.name} · СЛ {d.dc}</Link>)}</div>:<button className="text-link" type="button" onClick={()=>show(m)}>Кулинария · {dishes.length}</button>)}
 {!use&&!recipes.length&&!dishes.length&&<small>Отдельное применение не указано</small>}
 </div>}
 {active&&createPortal(<dialog ref={dialog} className="loot-sheet" aria-label={active.name} onClose={()=>show(undefined)} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
 <div><header><strong>{active===m?active.name:'Свойства и рецепт'}</strong><button className="quiet-button" onClick={()=>dialog.current?.close()}>Закрыть</button></header>
  {active===m?<>{explanation&&<p>{explanation} {anatomy?.evidence&&<Link className="text-link" to={'/materials?entry='+encodeURIComponent(anatomy.evidence)}>Таблица Хамунда</Link>}</p>}<p>{value}</p><MaterialReference id={m.id} name={m.name}/><MaterialRuleNotices ids={[m.id]}/>{!!dishes.length&&<MaterialCookingReference entry={m}/>}
 {m.componentGuide?.summary&&<p>{m.componentGuide.summary}</p>}
 {m.componentGuide?.hazard&&<p>{m.componentGuide.hazard}</p>}
 <div className="recipe-names">{recipes.map(r=><button key={r.id} className="text-link" onClick={()=>show(r)}>{r.name}</button>)}</div>
 <Link className="text-link" to={'/materials?entry='+encodeURIComponent(m.id)+(donor?"&donor="+encodeURIComponent(donor):"")}>Карточка материала</Link></>:<RecipeReference record={active} records={rows} showItem/>}
 </div></dialog>,document.body)}
 </>
}
