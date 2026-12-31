import RecipeComparison from '../components/RecipeComparison';
import {collapseRecipeMethods,recipeMethodCount,recipeMethodLabel,recipeCardTitle} from '../player/recipeDistinctions';
import {compareChallenge,ranked,spellReason} from '../encyclopedia/search';
import {dishesFor,mealName} from '../player/mealFinder';
import RuleHint from '../components/RuleHint';
import HamundGuide from '../components/HamundGuide';
import {unitTrade} from '../encyclopedia/helianaComponentGuide';
import {Channel,Recommend,HelianaGuide,KibblesGuide} from '../components/FieldGuide';
import { baseName } from '../player/displayNames';
import {profiles} from '../encyclopedia/anatomyStatus';
import KibblesTreasure from '../components/KibblesTreasure';
import KibblesBasic from '../components/KibblesBasic';
import {HarvestSession,HarvestChannel} from '../components/HarvestSession';
import KibblesRemains from '../components/KibblesRemains';
import QuickHeliana from '../components/QuickHeliana';
import CreatureAnatomy from '../components/CreatureAnatomy';

import {catalogPreview} from '../encyclopedia/catalogPreview';
import {componentVariants} from '../encyclopedia/recipeDisplay';
import {heldHamundUse} from '../encyclopedia/heldHamundUse';
import {HamundStorage} from '../components/HamundStorage';
import {huntLoot,huntMaterialAction} from '../encyclopedia/huntLoot';
import HuntLootReference from '../components/HuntLootReference';
import DonorGuide from '../components/DonorGuide';
import {KibblesBaseReferences,kibblesApplications} from '../components/KibblesBaseReferences';
import {KibblesAcquisition} from '../components/KibblesAcquisition';
import {exoticChecks,expeditionChecks,requiresGiant,primalEssenceId} from '../encyclopedia/kibblesAcquisition';
import {KibblesScrollReference} from '../components/KibblesScrollReference';
import {kibblesMaterialSources} from '../encyclopedia/kibblesMaterialSources';
import {hamundV3MaterialUse} from '../encyclopedia/hamundV3MaterialUses';
import {v3DruidHeartRule} from '../rulesets/hamundV3Druid';
import {findItemDescription} from '../encyclopedia/descriptions';
import ReferenceLoot from '../components/ReferenceLoot';
import {groupLootVariants,lootPropertyCards} from '../encyclopedia/lootVariants';
import RecipeReference from '../components/RecipeReference';
import ReferenceTooltip from '../components/ReferenceTooltip';
import MaterialReference,{MaterialCookingReference,MaterialRuleNotices} from '../components/MaterialReference';
import HarvestReference from '../components/HarvestReference';
import {findMaterialProperties,harvestValueBasis,referenceMaterialPrice,materialRuleGroups} from '../encyclopedia/materials';
import {referenceAmount} from '../encyclopedia/format';
import {catalogSearchKey,createCatalogSearch} from '../encyclopedia/search';
import ItemPropertyDetails from '../components/ItemPropertyDetails';
import { helianaAlloyStock } from '../rulesets/helianaManufacturingInventory';
import {helianaEssenceLabel} from '../data/helianaLabels';
import { essenceTiers } from '../rulesets/helianaHarvesting';
import { playerText } from '../player/text';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {rankBookIngredients} from '../player/recipeReadiness';
import {MissingMaterialLinks} from '../components/RecipeReadiness';
import {expeditionKinds} from '../rulesets/kibblesGathering';
import CreatureHarvest, {hasInlineHarvest} from '../components/CreatureHarvest';
import { groupEquivalentItems } from '../player/itemMatches';
import { basicMaterials, kibblesMeatGrades } from '../rulesets/kibblesBasic';
import {remainsBandLabels} from '../rulesets/kibblesRemains';
import HelianaAlternativeRecipes, { LinkToHelianaRecipe } from '../components/HelianaAlternativeRecipes';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams, useNavigationType, useLocation } from 'react-router-dom';
import { loadUnifiedCatalogForView as loadUnifiedCatalog, playerSourceName, type PlayerRecord } from '../player/referenceCatalog';
import type { Section } from '../data/catalog';
import { dndsu2014Item, linkedRecipeItemInfo } from '../data/dndsu2014';
import { helianaItemTypeLabel, helianaRarityLabel, helianaCreatureTypeLabel } from '../data/helianaLabels';
import {harvestLimit,creatureHarvestOptions,sizeLabels} from '../player/creatureHarvestOptions';
const sizeLabel = (size:string) => sizeLabels[size.toLowerCase()] ?? size;
const normalize = (value:string) => value.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
function filterValue(row: PlayerRecord, field: 'source'|'kind'|'rarity'|'challenge'|'size') {
  if (row.section === 'monsters') {
    if (field === 'kind') {
      const type = row.creatureType || row.kind;
      return type ? normalize(helianaCreatureTypeLabel(type)) : undefined;
    }
    if (field === 'size') return row.size ? sizeLabel(row.size) : undefined;
  }
  return row[field];
}
const standardRarities: Record<string, string> = {
  common:'Обычный', uncommon:'Необычный', rare:'Редкий', 'very rare':'Очень редкий',
  legendary:'Легендарный', artifact:'Артефакт', mundane:'Немагический',
};
function rarityName(value: string) {
  const key = normalize(value.replaceAll('-', ' '));
  const standard = standardRarities[key] ?? Object.values(standardRarities).find(label =>
    normalize(label) === key || normalize(label).replace(/(?:ый|ий)$/, 'ая') === key ||
    normalize(label).replace(/(?:ый|ий)$/, 'ое') === key ||
    normalize(label).replace(/кий$/, 'кая') === key);
  return standard ?? helianaRarityLabel(key);
}
const rarityValues = (value = '') => [...new Set(value.split('/').map(part => part.trim()).filter(Boolean).map(rarityName))];
const rarityLabel = (value: string) => rarityValues(value).join(' / ');
function ItemRecipeTabs({section}: {section:Section}) {
  if (section !== 'items' && section !== 'recipes') return null;
  return <nav className="action-row encyclopedia-tabs" aria-label="Предметы и рецепты">
    <Link className={section==='items'?'action-button':'quiet-button'} to="/items" aria-current={section==='items'?'page':undefined}>Предметы</Link>
    <Link className={section==='recipes'?'action-button':'quiet-button'} to="/recipes" aria-current={section==='recipes'?'page':undefined}>Рецепты</Link>
  </nav>;
}
function cardRarity(r:PlayerRecord){
 const rarity=rarityLabel(r.rarity??'');
 if(!/эссенция/iu.test(r.name))return rarity;
 return rarity.replace(/кий(?=\s*\/|$)/g,'кая').replace(/ный(?=\s*\/|$)/g,'ная');
}
const titles={items:'Предметы',monsters:'Бестиарий',materials:'Материалы',recipes:'Рецепты'};
function RecipeFamilyReference({recipes,records,showItem,preferredRecipe,onSelect}:{recipes:PlayerRecord[];records:PlayerRecord[];showItem:boolean;preferredRecipe?:string;onSelect?:(id:string)=>void}){
 const [selected,setSelected]=useState(preferredRecipe??recipes[0]?.id);
 const materials=useMemo(()=>new Map(records.filter(row=>row.section==='materials').map(row=>[row.id,row.name])),[records]);
 const recipe=recipes.find(row=>row.id===selected)??recipes[0];if(!recipe)return null;
 const labels=componentVariants(recipes,materials);
 return <div className="reference-recipe-family">{recipes.length>1&&<label className="reference-variant">{labels?recipe.name+' · вариант':'Вариант рецепта'}<select value={recipe.id} onChange={event=>{setSelected(event.target.value);onSelect?.(event.target.value);}}>
  {recipes.map((row,i)=><option key={row.id} value={row.id}>{recipeMethodLabel(row)|| (labels?labels[i]:<>{row.name}{row.rarity?' · '+rarityLabel(row.rarity):''} · {(row.ingredients??[]).map(part=>{
   const name=materials.get(part.id)??part.name;return (name===part.id?'Компонент не уточнён':name)+(part.quantity===undefined?'':' ×'+referenceAmount(part.quantity,part.unit));
  }).join(', ')}</>)}</option>)}</select></label>}
  {recipes.length>1&&<RecipeComparison record={recipe} records={records} recipes={recipes}/>}
  <RecipeReference key={recipe.id} record={recipe} records={records} showItem={showItem}/></div>;
}
function RecipeAlternatives({recipes,records,showItem=false,preferredSource,preferredRecipe,onSelect}:{recipes:PlayerRecord[];records:PlayerRecord[];showItem?:boolean;preferredSource?:string;preferredRecipe?:string;onSelect?:(id:string)=>void}){
 const sources=[...new Set(recipes.map(row=>row.source))];
 const [selectedSource,setSelectedSource]=useState(preferredSource&&sources.includes(preferredSource)?preferredSource:sources[0]);
 const source=sources.includes(selectedSource)?selectedSource:sources[0];
 const families=new Map<string,PlayerRecord[]>();
 for(const row of recipes.filter(row=>row.source===source)){
  const key=row.familyId?'family:'+row.familyId:'recipe:'+row.id;families.set(key,[...(families.get(key)??[]),row]);
 }
 return <><div className="reference-source-tabs" aria-label="Источник рецепта">{sources.length>1&&sources.map(book=><button type="button" key={book} aria-pressed={book===source} onClick={()=>setSelectedSource(book)}>{playerSourceName(book)}</button>)}</div>
  <div className="reference-recipe-list">{[...families].map(([key,family])=>{
    const reference=<RecipeFamilyReference key={source+':'+key} recipes={family} records={records} showItem={showItem} preferredRecipe={preferredRecipe} onSelect={onSelect}/>;
    if(!showItem||families.size<=3)return reference;
    const first=family[0];
    const properties=findItemDescription(first.id,first.aliases,first.related);
    return <details key={source+':'+key} className="related-recipe">
      <summary><strong>{first.name}</strong>
        {family.length>1&&<span> · Вариантов: {family.length}</span>}
        {properties?.summary&&<span className="related-preview">{properties.summary}</span>}
      </summary>
      {reference}
    </details>;
  })}</div></>;
}
// Keep a bounded, tab-local return point for browser Back through related records.
const emptyList={recipeState:'',query:'',source:'',kind:'',rarity:'',challenge:'',page:1,harvestSystem:'',essenceTier:'',size:'',material:'',stockOnly:false,extended:false,scroll:0,card:'',filtersOpen:false};
const returnPoints=new Map<string,typeof emptyList>();
export default function PlayerCatalogPage({section}:{section:Section}) {
  const {selected:campaign} = useWorkspace();
  const [records,setRecords]=useState<PlayerRecord[]>([]);const [errors,setErrors]=useState<string[]>([]);const [busy,setBusy]=useState(true);
  const location=useLocation();
  const navigation=useNavigationType();
  const navigate=useNavigate();
  function backToList(event:React.MouseEvent<HTMLAnchorElement>){
    if(event.button||event.shiftKey||event.metaKey||event.ctrlKey||event.altKey||!returnPoints.has(location.state?.catalogReturnKey))return;
    event.preventDefault();navigate(-1);
  }
  const [initial]=useState(()=>navigation==='POP'?returnPoints.get(location.state?.catalogReturnKey??location.key)??emptyList:emptyList);
  const filters=useRef<HTMLDetailsElement>(null);
  const filtersOpen=useRef(initial.filtersOpen);
  const resultGrid=useRef<HTMLDivElement>(null);
  const paging=useRef(false);
  const [recipeState,setRecipeState]=useState(initial.recipeState);
  const [query,setQuery]=useState(initial.query);
  const [source,setSource]=useState(initial.source);
  const [kind,setKind]=useState(initial.kind);
  const [rarity,setRarity]=useState(initial.rarity);
  const [challenge,setChallenge]=useState(initial.challenge);
  const [page,setPage]=useState(initial.page);
  const [harvestSystem,setHarvestSystem]=useState(initial.harvestSystem);
  const [essenceTier,setEssenceTier]=useState(initial.essenceTier);
  const [size,setSize]=useState(initial.size);
  const [material,setMaterial]=useState(initial.material);
  const [stockOnly,setStockOnly]=useState(initial.stockOnly);
  const [params,setParams]=useSearchParams();const selected=params.get('entry');
  const quickPanel=useRef<HTMLDetailsElement>(null);
  const selectPart=useRef<((id:string)=>void)|null>(null);
  const detailRoot=useRef<HTMLDivElement>(null);
  const listScroll = useRef(initial.scroll);
  const activatedCard = useRef(initial.card);
  const heading = useRef<HTMLHeadingElement>(null);
  const variantNavigation=useRef(false);
  useLayoutEffect(() => {
    if (selected&&!variantNavigation.current) heading.current?.focus({preventScroll:true});
  }, [selected, busy]);
  useLayoutEffect(() => {
    if(busy)return;
    if(variantNavigation.current){
      variantNavigation.current=false;
      document.querySelector<HTMLSelectElement>('.reference-recipe-family select')?.focus({preventScroll:true});
      return;
    }
    window.scrollTo(0, selected ? 0 : listScroll.current);
    if (!selected && activatedCard.current) {
      const match = [...document.querySelectorAll<HTMLAnchorElement>('.catalog-card')]
        .find(link => link.hash === activatedCard.current);
      match?.focus({preventScroll:true});
    }
  }, [selected,busy]);

  useEffect(()=>{let active=true;setBusy(true);loadUnifiedCatalog().then(data=>{if(active){setRecords(data.records);setErrors(data.errors);setBusy(false);}}).catch(()=>{if(active){setErrors(['Не удалось загрузить библиотеку.']);setBusy(false);}});return()=>{active=false;};},[section]);
  const all=useMemo(()=>records.filter(r=>r.section===section),[records,section]);
  const {groups,representativeById}=useMemo(()=>groupEquivalentItems(records),[records]);
  const donors = useMemo(() => {
    const index = new Set<string>();
    const term = normalize(material);
    if (term) for (const row of records) {
      if (row.section !== 'materials' || !normalize(row.name+' '+(row.aliases ?? '')).includes(term)) continue;
      for (const donor of row.related ?? []) index.add(donor);
    }
    return index;
  },[records,material]);
  const recipeIds = useMemo(() => new Set(records.filter(row => row.section === 'recipes').map(row => row.id)), [records]);
  const search = useMemo(()=>selected?null:createCatalogSearch(records),[records,selected]);
  const [extended,expandSearch]=useState(initial.extended);
  const searchMatches = useMemo(()=>search&&query.trim()?new Map(search(query,{related:extended,descriptions:extended,section}).map((row,i)=>[catalogSearchKey(row.record),i])):null,[search,query,extended,section]);
  const matched = useMemo(() => {
    return all.filter(row => {
      if (source && row.source !== source || kind && filterValue(row,'kind') !== kind) return false;
      if (rarity && !rarityValues(row.rarity).includes(rarity)) return false;
      if(section==='materials' && stockOnly && campaign && !campaign.entries.some(line=>line.materialId===row.id && line.sourceBookId===row.source && line.quantity>0)) return false;
      if (section === 'monsters') {
        if (size && (size === 'unknown' ? row.size : filterValue(row,'size') !== size)) return false;
        if (challenge && (challenge === 'variable' ? !row.creatureContext :
          challenge === 'unknown' ? row.challenge || row.creatureContext : row.challenge !== challenge)) return false;
        if (harvestSystem || essenceTier) {
          const options = creatureHarvestOptions(row);
          if (essenceTier && options.essence?.tier !== essenceTier) return false;
          if (harvestSystem === 'hamund' && !options.fixedSource) return false;
          if (harvestSystem === 'kibbles' && !options.kibblesTable && !options.basic) return false;
          if (harvestSystem === 'heliana' && !(row.source === 'heliana-en-v2' || options.generic && options.type && options.size)) return false;
        }
        if (normalize(material) && !donors.has(row.id)) return false;
      }
      if (section === 'items' && recipeState) {
        const group = groups.get(representativeById.get(row.id) ?? row.id) ?? [row];
        const hasRecipe = group.some(item => item.related?.some(id => recipeIds.has(id)));
        if ((recipeState === 'yes') !== hasRecipe) return false;
      }
      return !searchMatches||searchMatches.has(catalogSearchKey(row));
    }).sort((a,b)=>searchMatches?searchMatches.get(catalogSearchKey(a))!-searchMatches.get(catalogSearchKey(b))!:
     Number(a.id.startsWith('demo-'))-Number(b.id.startsWith('demo-'))||a.name.localeCompare(b.name,'ru'));
  }, [all, searchMatches, source, kind, rarity, challenge, recipeState, section, size, material, harvestSystem, essenceTier, donors, groups, representativeById, recipeIds,stockOnly,campaign]);
  const filtered = useMemo(() => {
    if(section==='recipes')return collapseRecipeMethods(matched);
    if (section !== 'items') return matched;
    const unique = new Map<string, PlayerRecord>();
    for (const item of matched) {
      const id = representativeById.get(item.id) ?? item.id;
      if (!unique.has(id)) unique.set(id, source || kind || rarity || query.trim() ? item : groups.get(id)?.[0] ?? item);
    }
    return [...unique.values()];
  }, [section, matched, representativeById, groups, source, kind, rarity,query]);
  const filterKey=JSON.stringify([extended,query,source,kind,rarity,challenge,section,recipeState,size,material,harvestSystem,essenceTier,stockOnly,campaign?.id]);
  const previousFilters=useRef(filterKey);
  useLayoutEffect(()=>{
    if(previousFilters.current!==filterKey){previousFilters.current=filterKey;setPage(1);}
    else if(!busy&&page>Math.max(1,Math.ceil(filtered.length/36)))setPage(Math.max(1,Math.ceil(filtered.length/36)));
  },[filterKey,busy,filtered.length,page]);
  useLayoutEffect(()=>{
    if(!paging.current)return;
    paging.current=false;
    const first=resultGrid.current?.querySelector<HTMLAnchorElement>('.catalog-card');
    first?.focus({preventScroll:true});
    first?.scrollIntoView({block:'start'});
  },[page]);
  function rememberList(card:string){
    listScroll.current=window.scrollY;
    activatedCard.current=card;
    filtersOpen.current=!!filters.current?.open;
    const snapshot={recipeState,query,source,kind,rarity,challenge,page,harvestSystem,essenceTier,size,material,stockOnly,extended,scroll:listScroll.current,card,filtersOpen:filtersOpen.current};
    if(returnPoints.size>=40)returnPoints.delete(returnPoints.keys().next().value!);
    returnPoints.set(location.key,snapshot);

  }
  const entry=all.find(r=>r.id===selected||!!selected&&r.tracker?.aliasId===selected);const official=entry&&(dndsu2014Item(entry.id)??linkedRecipeItemInfo(entry.id));const options=(field:'source'|'kind'|'rarity'|'challenge'|'size')=>[...new Set(all.map(r=>filterValue(r,field)).filter((s):s is string=>!!s))].sort((a,b)=>field==='challenge'?compareChallenge(a,b):a.localeCompare(b,'ru'));
  const loot = section === 'monsters' && entry
    ? records.filter(row => row.section === 'materials' && row.related?.includes(entry.id))
    : [];
  const hunt=entry&&section==='monsters'?huntLoot(entry):undefined;
  const essenceDonors=requestedHuntEssence(entry,records);
  const lootIds = new Set(loot.map(row => row.id));
  const lootRecipes = loot.length
    ? records.filter(row => row.section === 'recipes' && row.ingredients?.some(ingredient => lootIds.has(ingredient.id)))
    : [];
  const {remainsSources,exoticSources,treasureSources,hoardSources,reagentSources,wildSources,ubiquitous} =
    section==='materials'&&entry?.source==='kibbles-ru'?kibblesMaterialSources(entry.id):
    {remainsSources:[],exoticSources:[],treasureSources:[],hoardSources:[],reagentSources:[],wildSources:[],ubiquitous:false};
  const basicSource = section === 'materials' && [...Object.values(basicMaterials), ...kibblesMeatGrades].some(material => material.id === entry?.id);
  const itemGroup = entry ? groups.get(representativeById.get(entry.id) ?? entry.id) : undefined;
  const linkedRecipeIds = new Set((itemGroup ?? (entry ? [entry] : [])).flatMap(item => [item.id,...(item.related ?? [])]));
  const matchingRecipes = section === 'items' && entry
    ? records.filter(row => row.section === 'recipes' && linkedRecipeIds.has(row.id))
    : [];
  const outputItems = section === 'recipes' && entry ? [...new Map(records
    .filter(row => row.section === 'items' && row.related?.includes(entry.id))
    .map(row => {
      const id = representativeById.get(row.id) ?? row.id;
      return [id, row] as const;
    })).values()] : [];
  const materialDonors = section === 'materials' && entry
    ? records.filter(row => row.section === 'monsters' && entry.related?.includes(row.id))
    : [];
  const craftingAlloy = section === 'materials' && entry?.source === 'heliana-en-v2'
    ? (['mithral','adamantine'] as const).find(alloy=>helianaAlloyStock(alloy).materialId===entry.id)
    : undefined;
  const processingMaterials = section === 'materials' && entry?.source === 'heliana-en-v2' &&
    (entry.kind === 'Сырьё' || entry.kind === 'Обработанное сырьё')
    ? records.filter(row=>row.section==='materials' && row.source===entry.source && entry.related?.includes(row.id))
    : [];
  const materialRecipes = section === 'materials' && entry
    ? records.filter(row => row.section === 'recipes' && (row.ingredients?.some(i => i.id === entry.id) || row.essences?.some(e => e.id === entry.id) || row.referenceVariants?.some(variant=>variant.ingredients.some(i=>i.id===entry.id))))
    : [];
  const {generic,basic,fixedSource, type: creatureType, size: creatureSize, challenge: challengeNumber, kibblesTable, essence} =
    section === 'monsters' && entry ? creatureHarvestOptions(entry) : {};
  const helianaHarvest = entry && generic && creatureType && creatureSize
    ? new URLSearchParams({source:'heliana', helianaCreature:entry.name, donor:entry.id, helianaType:creatureType,
      helianaSize:creatureSize, ...(entry.challenge ? {helianaCr:entry.challenge} : {})})
    : undefined;

  const kibblesHarvest = entry && kibblesTable && challengeNumber !== undefined
    ? new URLSearchParams({source:'kibbles', ...kibblesTable, creature:entry.name, donorType:creatureType??"",
      band:challengeNumber < 5 ? 'low' : challengeNumber < 11 ? 'mid' : challengeNumber < 17 ? 'high' : 'epic'})
    : undefined;
  const requestedEssence = section === 'materials' && entry?.source === 'heliana-en-v2'
    ? essenceTiers.find(tier=>entry.id==='heliana:essence:'+tier.tier) : undefined;
  const candidates = section === 'materials' && entry?.source === 'heliana-en-v2' && (entry.creatureType || requestedEssence)
    ? records.filter(row => {
      if (row.section !== 'monsters' || (!hasInlineHarvest(row.source)&&row.source!=='tracker')) return false;
      const options = creatureHarvestOptions(row);
      if(!options.generic||profiles[row.id]?.parts[entry.id.split(':')[2]]?.[0]==='excluded')return false;
      return requestedEssence ? options.essence?.tier === requestedEssence.tier : options.type === entry.creatureType;
    }).sort((left,right) => left.name.localeCompare(right.name,'ru')) : [];
  if(entry&&section==='materials'&&entry.source==='heliana-en-v2'){
    for(const donor of records){
      const special=huntLoot(donor);
      if(special&&[...special.parts,...special.essences].some(p=>p.id===entry.id))candidates.push(donor);
    }
  }
  const giantOnly=section==='materials'&&entry?.source==='kibbles-ru'&&requiresGiant(entry.id,entry.name);
  const recipeStock = useMemo(() => campaign && entry?.section === 'recipes'
    ? rankBookIngredients([entry],campaign).all[0] : undefined,[campaign,entry]);
  const specialMaterialUse=section==='materials'&&entry?.source==='hamund-v3-ru'?hamundV3MaterialUse(entry.id):undefined;
  const conditions = entry?.note && playerText(entry.note).trim();
  const donorId=params.get('donor');
  const fromHunt=entry&&donorId?huntMaterialAction(entry,records.find(r=>r.section==='monsters'&&r.id===donorId)):undefined;
  const action = fromHunt??(entry?.action?.startsWith('/' + section + '/') ? undefined : entry?.action);

  if(entry)return <div ref={detailRoot} className={"page encyclopedia-detail "+(section==="monsters"?"monster-entry":section==="recipes"?"recipe-entry":"")}><LinkedPreview key={section+entry.id} root={detailRoot} records={records}/><Link className="back-link" onClick={backToList} to={`/${section}`}>← {titles[section]}</Link><ItemRecipeTabs section={section}/><p className="eyebrow gold">{playerSourceName(entry.source)}</p><h1 ref={heading} tabIndex={-1} className="page-title">{entry.rarity&&['items','recipes'].includes(section)?(entry.displayName??entry.name).replace(/ · редкость — [^·]+(?= ·|$)/u,''):entry.displayName??entry.name}</h1>{entry.aliases&&entry.aliases!==entry.name&&<p className="original-name">{entry.aliases}</p>}{['items','recipes'].includes(section)&&<ItemPropertyDetails key={'ItemPropertyDetails:'+entry.id} id={entry.id} englishName={official?.englishName} related={entry.related}/>}{official&&<p><a className="text-link" href={official.url}>Открыть справочную карточку</a></p>}{entry.referenceUrl&&<a className="text-link" href={entry.referenceUrl}>Сведения о существе</a>}{conditions&&section!=='recipes'&&!(section==='monsters'&&fixedSource&&loot.length)&&!(section==='items'&&matchingRecipes.length)&&(entry.blocked?<p className="missing">{conditions}</p>:<details className="panel"><summary>Условия и особенности</summary><p>{conditions}</p></details>)}{!!entry.facts?.length&&section!=='recipes'&&!(section==='items'&&matchingRecipes.length)&&<div className="facts-grid">{entry.facts.map(f=><div key={f.label}><small>{f.label}{f.label.startsWith("Сложность")&&<RuleHint term="СЛ"/>}{f.label==="Показатель опасности"&&<RuleHint term="ПО"/>}</small><strong>{f.value}</strong></div>)}</div>}{entry.kind&&section!=='monsters'&&<p>{helianaItemTypeLabel(helianaCreatureTypeLabel(entry.kind))}</p>}{section==='monsters'&&<div className="creature-strip">
      <div><small>ПО <RuleHint term="ПО"/></small><strong>{entry.challenge??entry.creatureContext?.challengeLabel??'Не указан'}</strong></div>
      <div><small>Размер</small><strong>{entry.size?sizeLabel(entry.size):entry.creatureContext?'По исходному существу':'Не указан'}</strong></div>
      <div><small>Тип существа</small><strong>{entry.creatureType?helianaCreatureTypeLabel(entry.creatureType):entry.kind?helianaCreatureTypeLabel(entry.kind):entry.creatureContext?'По исходному существу':'Не указан'}</strong></div>
    </div>}{section!=='monsters'&&entry.size&&<p>Размер: {sizeLabel(entry.size)}</p>}{entry.rarity&&!findItemDescription(entry.id,official?.englishName,entry.related)?.variantIds?.length&&<p className="rarity">{cardRarity(entry)}</p>}
    {candidates.length>0&&<DonorGuide key={entry.id+donorId} entry={entry} candidates={candidates} records={records} tier={requestedEssence?.tier} initial={donorId}/>}
    {section==='materials'&&entry.source.startsWith('hamund-')&&!!materialDonors.length&&<section className="panel"><h2>Как добыть · Хамунд</h2>
      {materialDonors.map(d=><HamundGuide key={entry.id+d.id} entry={entry} donor={d}/>)}
    </section>}
    {section==='materials'&&entry.componentGuide&&<section className="panel">
      <h2>{entry.componentGuide.scroll?'Написание и применение свитка':entry.componentGuide.valuation?'Требования к стоимости':entry.componentGuide.requirement?'Требования рецепта':'Особенности добычи'}</h2>
      <p>{entry.componentGuide.summary}</p>
      {entry.componentGuide.scroll&&<KibblesScrollReference key={'KibblesScrollReference:'+entry.id}/>}
      {entry.componentGuide.terrain&&<details><summary>СЛ сбора сырья по местности</summary>
        <ul>{entry.componentGuide.terrain.map(line=><li key={line}>{line}</li>)}</ul>
      </details>}
      {entry.componentGuide.hazard&&<aside className="reference-hold"><strong>Риск при разделке</strong><p>{entry.componentGuide.hazard}</p></aside>}
    </section>}
    {section==='materials'&&(findMaterialProperties(entry.id)||materialRuleGroups([entry.id]).length>0)&&<section className="panel"><MaterialReference id={entry.id}/><MaterialRuleNotices ids={[entry.id]}/></section>}
    {section==='materials'&&<MaterialCookingReference entry={entry}/>}
    {specialMaterialUse&&<section className="panel"><h2>Особенности материала</h2><p>{playerText(specialMaterialUse)}</p></section>}
    {section==='materials'&&entry.druidHeart&&<section className="panel"><h2>Чудовищный дикий облик</h2><p>{playerText(v3DruidHeartRule())}</p></section>}
    {section==='materials'&&entry.harvest&&<section className="panel"><h2>Параметры добычи</h2><dl className="recipe-reference-facts">
      <div><dt>Сложность <RuleHint term="СЛ"/></dt><dd>{entry.harvest.dc===null?(entry.harvest.difficultyCondition??'Решение мастера'):'СЛ '+entry.harvest.dc}</dd></div>
      {entry.harvest.uses!==undefined&&<div><dt>Применений</dt><dd>{entry.harvest.uses}</dd></div>}
      {entry.harvest.supplies&&<div><dt>Что понадобится</dt><dd>{entry.harvest.supplies}</dd></div>}
      <div><dt>Количество</dt><dd>{entry.harvest.quantity===null?(entry.harvest.quantityCondition??'Не подтверждено'):entry.harvest.quantity+' '+(entry.unit??'')}</dd></div>
      <div><dt>{harvestValueBasis(entry.source,'price').status==='confirmed'?'Цена за единицу':'Цена по книге'}</dt><dd>{entry.harvest.price??referenceMaterialPrice(entry.id)??'Не указана'}</dd></div>
      <div><dt>{harvestValueBasis(entry.source,'weight').status==='confirmed'?'Вес единицы':'Вес по книге'}</dt><dd>{entry.harvest.weight??'Не указан'}</dd></div>
    </dl>{entry.source==='hamund-v3-ru'&&<HamundStorage/>}</section>}
    {section==='materials' && campaign && <section className="panel"><h2>В общем запасе · {campaign.name}</h2>
      {campaign.entries.some(line=>line.materialId===entry.id && line.sourceBookId===entry.source)
        ? campaign.entries.filter(line=>line.materialId===entry.id && line.sourceBookId===entry.source).map((line,index)=><p key={index}>{line.quantity} {line.unit}{line.instance ? ' · отдельный экземпляр' : ''}</p>)
        : <p>Пока нет в общем запасе.</p>}
    </section>}
    {section==='materials' && <div className="action-row"><Link className="quiet-button" to={`/inventory?material=${encodeURIComponent(entry.id)}`}>Добавить в запасы</Link>{entry.unit && (entry.source === 'heliana-en-v2' || entry.source === 'kibbles-ru' || entry.source.startsWith('hamund-v')) &&
      <Link className="quiet-button" to={'/trade?material='+encodeURIComponent(entry.id)}>Купить материал</Link>}</div>}
    {action&&!(section==='recipes'&&entry.action===action)&&!fixedSource&&!(section==='items'&&matchingRecipes.length)&&!entry.blocked&&<Link className="action-button" to={action}>{section==='monsters'?(action.includes('helianaHunt=')?'Открыть особую охоту':'Начать разделку'):section==='materials'?(action.startsWith('/workshop?')?'Сбор и обработка':'Добыть материал'):'Открыть изготовление'}</Link>}
    {section==='recipes'&&<RecipeComparison record={entry} records={records}/>}
    {section==='recipes'&&<RecipeReference key={'RecipeReference:'+entry.id+params.get('method')+params.get('variant')} initialVariant={params.get('variant')??undefined} makeBase={params.get('method')==='manufacture'} record={entry} records={records} standalone/>}
    {(section==='recipes'||(section==='items'&&!itemGroup))&&(entry.source==='heliana-en-v2'?<HelianaAlternativeRecipes key={entry.id} catalog={records} recipeId={entry.id}/>:entry.source==='kibbles-ru'||entry.source==='hamund-v2-ru'||entry.source==='hamund-v3-ru'?<LinkToHelianaRecipe key={entry.id} catalog={records} system={entry.source==='kibbles-ru'?'kibbles':entry.source==='hamund-v2-ru'?'hamund2':'hamund3'} recipeId={section==='items'?entry.related?.[0]??entry.id:entry.id}/>:null)}
    {outputItems.length > 0 && <section className="panel">
      <h2>Результат изготовления</h2>
      {outputItems.map(item => <Link className="ref-link" key={item.id} to={'/items?entry=' + encodeURIComponent(item.id)}>{item.name}</Link>)}
    </section>}
    {section === 'recipes' && !recipeStock && <section className="panel stack">
      <h2>Доступность изготовления</h2>
      <p>{entry.blocked ? 'Изготовление заблокировано до уточнения книжных условий.' :
        !campaign ? 'Выберите кампанию, чтобы сравнить рецепт с общим запасом.' :
        'Для этого рецепта доступность нужно проверить в мастерской.'}</p>
    </section>}
    {recipeStock && <section className="panel stack">
      <h2>Запасы кампании</h2>
      {entry.enchantmentStock && <p>Количество для одного варианта зачарования готовой основы. Другие варианты доступны в мастерской.</p>}
      <ul className="stack">
        {recipeStock.lines.map(line => <li key={(line.id ?? line.name) + ':' + line.unit}>
          <strong>{line.name==='Подходящая готовая основа'?baseName(entry):line.name}</strong>
          {' · есть '}{Number(line.held.toPrecision(8))}{' из '}{Number(line.amount.toPrecision(8))}{' '}{line.unit}
        </li>)}
      </ul>
      {recipeStock.missing.length ? recipeStock.missing.map(line => <MissingMaterialLinks key={(line.id ?? line.name) + ':' + line.unit} line={line.name==='Подходящая готовая основа'?{...line,name:baseName(entry)}:line} recipeId={entry.id}
        material={records.find(row=>row.section==='materials'&&row.id===line.id)}/>) :
        <p>Компоненты собраны. Условия изготовления проверьте в мастерской.</p>}
    </section>}
    {matchingRecipes.length > 0 && <section className="panel">
      <h2>Способы изготовления</h2>
      <RecipeAlternatives key={'RecipeAlternatives:'+entry.id} recipes={matchingRecipes} records={records} preferredSource={entry.source} preferredRecipe={entry.related?.[0]} onSelect={recipeId=>{
        const item=(itemGroup??[entry]).find(row=>row.related?.includes(recipeId));
        if(item&&item.id!==entry.id){variantNavigation.current=true;const next=new URLSearchParams(params);next.set('entry',item.id);setParams(next,{replace:true});}
      }}/>

    </section>}
    {!!entry.enchantmentMethods?.length && !entry.referenceVariants?.length && section!=='recipes' && !matchingRecipes.length && <section className="panel stack">
      <h2>Зачарование</h2>
      <ul>{entry.enchantmentMethods.map(method => <li key={method}>{method}</li>)}</ul>
      {entry.essences?.map(essence => <Link className="ref-link" key={essence.id} to={'/materials?entry='+encodeURIComponent(essence.id)+'&donor='+encodeURIComponent(entry.id)}>{essence.name} · условия добычи</Link>)}
    </section>}
    {entry.tracker&&<p className="original-name">{[entry.tracker.book,entry.tracker.edition,entry.tracker.detail].filter(Boolean).join(' · ')}</p>}

    {profiles[entry.id]?.collective&&<p className="essence-note">Рой или стая. Для обычной разделки мастер определяет, остались ли пригодные тела. Размер и ПО группы не задают число особей и порций. Индивидуальная таблица имеет приоритет.</p>}
    {profiles[entry.id]?.spellEffect&&<p className="essence-note">Магический эффект. Самостоятельная туша не подтверждена. Не используйте тип или ПО заклинателя для добычи.</p>}
    {profiles[entry.id]?.body==='disperses'&&<p className="essence-note">При гибели тело распадается. Проверьте снаряжение и возможность собрать магические следы.</p>}
    {profiles[entry.id]?.body==='volatile'&&<p className="essence-note">Предсмертный взрыв · сначала установите, какие части уцелели.</p>}
    {profiles[entry.id]?.body==='abbot'&&<p className="essence-note">Аббат — дэва. После смерти возвращается в истинную форму. Сначала определите, осталась ли туша на этом плане.</p>}
    {section==='monsters'&&entry.source==='tracker'&&(!creatureType||!helianaHarvest&&!kibblesHarvest&&!basic) ?
      <section className="panel stack harvest-guide">
        <h2>Разделка без готовой таблицы</h2>
        <p>{!creatureType||profiles[entry.id]?.body==='snow' ? harvestLimit(entry) :
          'Уточните у мастера размер и показатель опасности. Без них нельзя выбрать подходящую таблицу.'}</p>
      </section> :
    section==='monsters'&&<HarvestSession entry={entry} records={records} key={JSON.stringify([entry.id,campaign?.id])}>
    <Recommend id={entry.id} individual={!!fixedSource&&loot.length>0} hunt={!!hunt} heliana={!!helianaHarvest} essence={!!essence} kibbles={!!(basic||kibblesHarvest)} hasTable={!!fixedSource}>
    <section className="panel stack harvest-guide">
    {entry.source!=='tracker'&&<Channel name={fixedSource?'Хамунд':'Хелиана'}>
     <h2 className={fixedSource?'individual-label':undefined}>{fixedSource?playerSourceName(fixedSource)+' · индивидуальная добыча · '+loot.length:'Хелиана · особая охота'}</h2>
    {section==='monsters'&&entry.source!=='tracker'&&<HarvestReference bookId={entry.source} creatureType={entry.creatureType??(entry.source==='heliana-en-v2'?entry.kind:undefined)} size={creatureSize??entry.size}/>}
    {fixedSource && <HarvestChannel system="hamund"><CreatureHarvest key={'CreatureHarvest:'+entry.id} source={fixedSource} monsterId={entry.id}/></HarvestChannel>}
    {(hunt||loot.length > 0) && <section className="panel reference-loot">

      {hunt?<HuntLootReference loot={hunt} records={records} mealsFor={part=>dishesFor(part).map(mealName)}/>:<ReferenceLoot key={entry.id} donor={entry} all={records} records={loot} source={entry.source}/>}
    </section>}
    {hunt&&(loot.some(material=>findMaterialProperties(material.id))||materialRuleGroups(loot.map(row=>row.id)).length>0)&&<section className="panel reference-applications"><h2>Применение и особые условия добычи</h2>
      {groupLootVariants(loot).flatMap(lootPropertyCards).map(variant=><MaterialReference key={variant.id} id={variant.id} name={variant.name}/>)}
      <MaterialRuleNotices ids={loot.map(row=>row.id)}/>
    </section>}
    {lootRecipes.length > 0 && <details className="reference-applications"><summary>Все рецепты из добычи · {lootRecipes.length}</summary>

      <RecipeAlternatives key={'RecipeAlternatives:'+entry.id} recipes={lootRecipes} records={records} showItem/>
    </details>}
    </Channel>}

      {helianaHarvest&&<Channel name="Хелиана">
        <h2 className="individual-label">Хелиана · оценка и извлечение</h2>
      {creatureType&&creatureSize&&<details className="loot-rules">
        <summary>Оценка + извлечение · как сложить итоги</summary>
        <HelianaGuide type={creatureType} size={creatureSize} dc={essence?.componentDc}/>
      </details>}
      {essence&&<div className="essence-note"><Link className="ref-link"  to={'/materials?entry=' + encodeURIComponent('heliana:essence:' + essence.tier)+'&donor='+encodeURIComponent(entry.id)}>
        {helianaEssenceLabel(essence.tier)} · {helianaRarityLabel(essence.rarity)} · СЛ {essence.componentDc} · 1 шт.
      </Link> Продажа без расходников / с ними · {unitTrade(essence.componentDc,essence.tier)?.ordinary.sell} / {unitTrade(essence.componentDc,essence.tier)?.supplied.sell} зм<p>Эссенция нужна для зачарования обычной основы. Выберите её в очереди один раз, если состояние тела позволяет сбор. СЛ прибавится к предыдущим частям.</p>
      <details><summary>Уровни эссенций и зачарование</summary>
      {essenceTiers.map(t=><p key={t.tier}>ПО от {t.minimumCr} · {helianaEssenceLabel(t.tier)} · {helianaRarityLabel(t.rarity)} · СЛ {t.componentDc}</p>)}
      <p>Подготовьте основу, компоненты по рецепту и эссенцию нужного уровня. Время, инструменты и проверку определяет выбранный вариант зачарования.</p></details></div>}
        <p className="loot-lead">Сложить итоги оценки и извлечения. Начните с главного трофея, СЛ частей складывается по порядку.</p>
        <CreatureAnatomy key={entry.id} donor={entry} records={records} onChoose={id=>{
         if(!quickPanel.current)return;
         quickPanel.current.open=true;
         selectPart.current?.(id);
         quickPanel.current.scrollIntoView({block:'center'});
        }}/>
        {creatureType&&creatureSize&&<details ref={quickPanel}><summary>Выбрать части и рассчитать добычу</summary>
         <HarvestChannel system="heliana"><QuickHeliana selectPart={selectPart} key={entry.id} donor={entry} records={records} type={creatureType} size={creatureSize} challenge={challengeNumber}/></HarvestChannel>
        </details>}
      {helianaHarvest && <Link className="text-link" to={'/harvest?' + helianaHarvest}>Дополнительные условия и расходники</Link>}
      </Channel>}
      {basic&&creatureSize&&creatureType&&<Channel name="Кибблз"><h2>Кибблз · базовая разделка</h2><KibblesGuide/><HarvestChannel system="kibbles"><KibblesBasic records={records} preset={{name:entry.name,type:creatureType,size:sizeLabels[creatureSize],challenge:challengeNumber}}/></HarvestChannel></Channel>}
      {kibblesHarvest && <Channel name="Кибблз"><h2>Кибблз · {kibblesTable?.method==='individual'?'обыск гуманоида · к100':kibblesTable?.method==='remains'?'магические останки · к100':'экзотическая разделка · проверка и к100'}</h2><KibblesGuide/><HarvestChannel system="kibbles">{kibblesTable?.method==='individual'?<KibblesTreasure records={records} preset={kibblesHarvest}/>:<KibblesRemains records={records} preset={kibblesHarvest}/>}</HarvestChannel></Channel>}


    {!helianaHarvest&&entry.source!=='heliana-en-v2'&&<small>Хелиана · для таблицы компонентов нужны подтверждённые тип и размер.</small>}
    {!basic&&!kibblesHarvest&&<small>Кибблз · {profiles[entry.id]?.body==='incorporeal'?'бестелесная форма не оставляет обычной туши':!creatureType?'тип существа не установлен':challengeNumber===undefined?'для выбора таблицы не хватает ПО':creatureSize==='tiny'?'для крошечной туши нет базовой добычи':'для этого типа и состояния тела нет сопоставленной таблицы'}.</small>}
    </section>
    </Recommend>
    </HarvestSession>}
    {section === 'materials' ? <>
      <section className="panel">
        <h2>Где добыть</h2>
        {entry.source==='kibbles-ru'&&<p>Используйте один подходящий источник. <ReferenceTooltip titleButton label="Проверка и к100">Когда нужна проверка, сначала бросьте к20 с указанными модификаторами. Только при успехе переходите к случайной добыче. К100 выбирает строку, отдельные кубики в ней задают количество. Для индивидуальных сокровищ и магических останков проверка разделки не нужна.</ReferenceTooltip></p>}
        {basicSource&&<p>Базовая разделка · Мудрость (Выживание), обычно 10 минут. СЛ и количество зависят от размера, вида и состояния покрова. При неудаче добычи нет.</p>}
        {!entry.componentGuide?.sourceFormula&&(entry.marketSource||entry.magicSource)&&<KibblesAcquisition market={entry.marketSource} magic={entry.magicSource}/>}
        {entry.componentGuide?.sourceFormula&&<details key={entry.id} open>
          <summary>{entry.componentGuide.sourceFormula.method??'Зачарование'} · {entry.componentGuide.sourceFormula.name} · {entry.componentGuide.sourceFormula.rarity??'необычный предмет'}</summary>
          <ul className="formula-parts">{entry.componentGuide.sourceFormula.ingredients.map(part=><li key={part}>{part}</li>)}</ul>
          <p>{entry.componentGuide.sourceFormula.check??'Интеллект (Магия)'} · СЛ {entry.componentGuide.sourceFormula.dc} · успешных проверок — {entry.componentGuide.sourceFormula.checks} · {entry.componentGuide.sourceFormula.hours} ч.</p>
          <p>Цена по таблице — {entry.componentGuide.sourceFormula.price}. {entry.componentGuide.sourceFormula.note}</p>
          {entry.componentGuide.sourceFormula.use&&<p>{entry.componentGuide.sourceFormula.use}</p>}
        </details>}
        {entry.componentGuide?.productionId&&<Link className="ref-link" to={'/recipes?entry='+encodeURIComponent(entry.componentGuide.productionId)}>Изготовить по рецепту Кибблза →</Link>}
        {entry.source==='kibbles-ru'&&<KibblesBaseReferences showFormula={params.get('method')==='manufacture'} entry={entry} records={records}/>}
        {giantOnly&&<div className="stack">
          <p>Нужен именно великан. Навык для него в правилах разделки отдельно не назван. Согласуйте его с мастером и запишите происхождение добычи. Обычная первобытная эссенция автоматически не засчитывается.</p>
          {kibblesMaterialSources(primalEssenceId).exoticSources.filter(row=>row.type==='Дракон / Великан / Монстр').map(row=>
            <Link key={row.band+row.min} className="ref-link" to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'exotic',type:row.type,band:row.band,creature:'Великан'})}>
              Великан · ПО {remainsBandLabels[row.band]} · СЛ {row.dc} · к100 {row.min}–{row.max} · {row.amount} шт.
            </Link>)}
        </div>}
        {!!essenceDonors.length&&<details><summary>Особые охоты · {essenceDonors.length}</summary>
          {essenceDonors.map(({donor,part})=><Link className="ref-link" key={donor.id+part.note} to={'/monsters?entry='+encodeURIComponent(donor.id)}>
           {donor.name}{part.note?' · '+part.note:''}
          </Link>)}
        </details>}
        {materialDonors.map(row =>
          <div className="donor-actions" key={row.id}>
            <Link className="ref-link" to={'/monsters?entry=' + encodeURIComponent(row.id)}>{row.name}</Link>
            {entry.source===row.source&&row.source.startsWith('hamund-v')&&row.action?.startsWith('/harvest?')&&
              <Link className="quiet-button" aria-label={'Разделка · '+row.name} to={row.action}>Разделка</Link>}
          </div>
        )}
        {entry.source === 'heliana-en-v2' && entry.creatureType && !requestedEssence && entry.action && <p>Перед разделкой подтвердите, что у существа есть нужная часть тела.</p>}
        {!!remainsSources.length&&<p>Экзотические останки · 1 минута без проверки навыка.</p>}
        {remainsSources.map(row => <Link key={row.type+row.band+row.minimum} className="ref-link"
          to={'/harvest?'+new URLSearchParams({source:'kibbles',type:row.type,band:row.band})}>
          {row.type} · ПО {remainsBandLabels[row.band]} · к100: {row.minimum}–{row.maximum} {row.amount&&<strong> · {row.amount} шт.</strong>}
        </Link>)}
        {exoticSources.length > 0 && <details><summary>Экзотическая разделка Кибблза</summary>
          <p>Обычно 10 минут. Мастер может увеличить время для крупных существ. Если проводите и базовую, и экзотическую разделку, вторую проверку совершайте с помехой.</p>
          {exoticSources.map(row => <Link className="ref-link" key={row.type+row.band+row.min}
            to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'exotic',type:row.type,band:row.band})}>
            {row.type} · ПО {remainsBandLabels[row.band]} · {exoticChecks[row.type]} · СЛ {row.dc} · к100: {row.min}–{row.max} {row.amount&&<strong> · {row.amount} шт.</strong>}
          </Link>)}
        </details>}
        {basicSource && <Link className="ref-link" to="/harvest?source=kibbles&method=basic">Базовая разделка · добыча зависит от размера и анатомии</Link>}

        {treasureSources.length > 0 && <details>
          <summary>Добыча с гуманоидов</summary>
          {treasureSources.map(row=><Link className="ref-link" key={row.band+row.min}
            to={'/harvest?source=kibbles&method=treasure&band='+row.band}>
            ПО {remainsBandLabels[row.band]} · к100: {row.min}–{row.max} {row.amount&&<strong> · {row.amount} шт.</strong>} {row.issue&&<span> · Решение мастера требуется для неоднозначной строки</span>}
          </Link>)}
        </details>}
        {hoardSources.length > 0 && <details>
          <summary>Сокровищницы Кибблза</summary>
          {hoardSources.map(row=><Link className="ref-link" key={row.band+row.min}
            to={'/harvest?source=kibbles&method=hoard&band='+row.band}>
            ПО {remainsBandLabels[row.band]} · к100: {row.min}–{row.max} {row.amount&&<strong> · {row.amount} шт.</strong>} {row.replacement!=null&&<> · взамен {row.replacement} зм</>} {row.issue&&<span> · Решение мастера требуется для неоднозначной строки</span>}
          </Link>)}
        </details>}
        {(reagentSources.length>0||wildSources.length>0||ubiquitous)&&<details>
          <summary>Как провести вылазку</summary>
          <p><RuleHint term="Сбор" inline/> · в дикой местности за 8 часов медленного пути доступна одна проверка с помехой. Город и сельскохозяйственные земли не подходят.</p>
          <p>За 8 часов сбора на месте выберите две проверки без помехи, поиск одного конкретного ресурса данной местности по его СЛ или сбор повсеместного ресурса. Для эссенций целевой поиск недоступен.</p>
        </details>}
        {reagentSources.length > 0 && <details><summary>Сбор реагентов по биомам</summary><p>{expeditionChecks.reagents}</p>
          {reagentSources.map(row=><Link className="ref-link" key={row.biome+row.min}
            to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',biome:row.biome})}>
            {row.biome} · СЛ {row.dc} · к100: {row.min}–{row.max} {row.amount&&<strong> · {row.amount} шт.</strong>}
          </Link>)}
        </details>}
        {wildSources.length > 0 && <details><summary>Поиск материалов и охота</summary>
          {[...new Set(wildSources.map(row=>row.kind))].map(kind=><p key={kind}>{expeditionKinds[kind]} · {expeditionChecks[kind]}</p>)}
          {wildSources.map(row=><Link className="ref-link" key={row.kind+row.biome+row.min}
            to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',kind:row.kind,biome:row.biome})}>
            {expeditionKinds[row.kind]} · {row.biome} · СЛ {row.dc} · к100: {row.min}–{row.max} {row.amount&&<strong> · {row.amount} шт.</strong>}
          </Link>)}
        </details>}
        {ubiquitous && <Link className="ref-link" to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',mode:'ubiquitous',material:entry.id})}>
          Повсеместный ресурс · СЛ 8 · 1к12
        </Link>}
        {!entry.baseFormulas?.length && !entry.gemCutting && !giantOnly && !entry.magicSource?.inkOptions?.length && !entry.marketSource?.sufficient && entry.magicSource?.kind!=='essence' && !entry.componentGuide?.productionId && !entry.componentGuide?.sourceFormula && !ubiquitous && !wildSources.length && !reagentSources.length && !hoardSources.length && !treasureSources.length && !basicSource && !materialDonors.length && !action && !remainsSources.length && !exoticSources.length && <p>{entry.componentGuide?.scroll?'Самостоятельное написание по магической формуле.':
          entry.source!=='kibbles-ru'?'Подтверждённый источник добычи не указан.':
          entry.marketSource?'Согласуйте с мастером, где найти подходящий вариант.':
          entry.componentGuide?.valuation?'Указанная стоимость не гарантирует наличие в продаже. Где найти такую основу, уточните у мастера.':
          'Способ получения не подтверждён. Уточните доступность компонента у мастера.'}</p>}
      </section>
      {processingMaterials.length > 0 && <section className="panel stack">
        <h2>{entry.kind === 'Сырьё' ? 'Что получится после обработки' : 'Из какого сырья изготовить'}</h2>
        {processingMaterials.map(row=><Link className="ref-link" key={row.id}
          to={'/materials?entry='+encodeURIComponent(row.id)}>{row.name}</Link>)}
      </section>}
      {craftingAlloy && <Link className="action-button" to={'/workshop?' +
        new URLSearchParams({activity:'processing',helianaAlloy:craftingAlloy})}>Изготовить изделие из слитков</Link>}
      {entry.source === 'kibbles-ru' && entry.kind === 'Особый покров' && <p className="note">
        Свойства покрова относятся к изготовлению доспеха по Кибблзу. Для применения в рецептах Хамунда или Хелианы требуется отдельное решение мастера.
      </p>}
      <MaterialUses key={'MaterialUses:'+entry.id} entry={entry} recipes={materialRecipes} records={records}/>
      {records.some(row=>row.section==='items'&&row.id.startsWith('reference-')&&entry.related?.includes(row.id))&&<section className="panel"><h2>Применение в справочных предметах</h2>{records.filter(row=>row.section==='items'&&row.id.startsWith('reference-')&&entry.related?.includes(row.id)).map(row=><Link className="ref-link" key={row.id} to={'/items?entry='+encodeURIComponent(row.id)}>{row.name}</Link>)}</section>}
    </> : records.some(row => row.id !== entry.id && entry.related?.includes(row.id) && !(section === 'items' && row.section === 'recipes')) && <section className="panel">
      <h2>Связанные записи</h2>
      {records.filter(row => row.id !== entry.id && entry.related?.includes(row.id) && !(section === 'items' && row.section === 'recipes')).map(row =>
        <Link key={row.section + ':' + row.id} className="ref-link" to={'/' + row.section + '?entry=' + encodeURIComponent(row.id)}>{row.name} · {titles[row.section]} · {playerSourceName(row.source)}</Link>
      )}
    </section>}
  </div>;
  if (selected) return <div className="page">
    <Link className="back-link" onClick={backToList} to={'/' + section}>← {titles[section]}</Link>
    {busy ? <p role="status">Загрузка карточки…</p> : <>
      <h1 ref={heading} tabIndex={-1} className="page-title">Карточка недоступна</h1>
      <p>Запись отсутствует в текущей библиотеке.</p>
      <Link className="text-link" to="/library">Открыть личную библиотеку</Link>
    </>}
  </div>;
  return <div className="page"><p className="eyebrow gold">Справочник мастера</p><h1 className="page-title">{section==='items'||section==='recipes'?'Предметы и рецепты':titles[section]}</h1><ItemRecipeTabs section={section}/>{errors.map(error=><p role="alert" key={error}>{error}</p>)}
    {section==='monsters'&&<Link className="text-link" to="/harvest?source=heliana">Разделка по типу существа →</Link>}
    <div key="filters" className="catalog-toolbar"><label className="roll-field">Поиск<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название на русском или английском"/></label><label className="roll-field">Книга<select value={source} onChange={e=>setSource(e.target.value)}><option value="">Все книги</option>{options('source').map(v=><option key={v} value={v}>{playerSourceName(v)}</option>)}</select></label>
    <label className="roll-field">Тип<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">Все типы</option>{options('kind').map(v=><option key={v} value={v}>{helianaItemTypeLabel(helianaCreatureTypeLabel(v))}</option>)}</select></label>
    {section==='monsters'?<label className="roll-field">Показатель опасности<select value={challenge} onChange={e=>setChallenge(e.target.value)}><option value="">Любой</option><option value="variable">Зависит от разновидности</option><option value="unknown">Не указан</option>{options('challenge').map(v=><option key={v} value={v}>{v}</option>)}</select></label>:<label className="roll-field">Редкость<select value={rarity} onChange={e=>setRarity(e.target.value)}><option value="">Любая</option>{[...new Set(all.flatMap(row => rarityValues(row.rarity)))].sort((a,b)=>a.localeCompare(b,'ru')).map(v=><option key={v} value={v}>{v}</option>)}</select></label>}</div>
    <label className="checkbox-label"><input type="checkbox" checked={extended} onChange={e=>expandSearch(e.target.checked)}/> Искать также по применению и связям</label>
    {section==='materials' && <label className="checkbox-label"><input type="checkbox" checked={!!campaign && stockOnly} disabled={!campaign} onChange={event=>setStockOnly(event.target.checked)}/> Есть в общем запасе активной кампании</label>}
    {section==='monsters'&&<details className="panel" ref={filters} open={filtersOpen.current} onToggle={e=>{filtersOpen.current=e.currentTarget.open}}>
      <summary>Поиск по размеру и добыче</summary>
      <label className="roll-field">Правила добычи<select value={harvestSystem} onChange={event=>setHarvestSystem(event.target.value)}>
        <option value="">Любые</option><option value="hamund">Хамунд</option><option value="heliana">Хелиана</option><option value="kibbles">Кибблз</option>
      </select></label>
      <label className="roll-field">Эссенция Хелианы<select value={essenceTier} onChange={event=>setEssenceTier(event.target.value)}>
        <option value="">Любая или не указана</option>
        {essenceTiers.map(tier=><option key={tier.tier} value={tier.tier}>{rarityLabel(tier.rarity)}</option>)}
      </select></label>
      <label className="roll-field">Размер<select value={size} onChange={event=>setSize(event.target.value)}>
        <option value="">Любой</option><option value="unknown">Не указан</option>
        {options('size').map(value=><option key={value} value={value}>{sizeLabel(value)}</option>)}
      </select></label>
      <label className="roll-field">Название добываемого материала<input value={material} onChange={event=>setMaterial(event.target.value)} placeholder="Например, оковы мирмидона"/></label>
    </details>}
    {section==='items'&&<label className="roll-field">Способ изготовления<select value={recipeState} onChange={event=>setRecipeState(event.target.value)}><option value="">Все предметы</option><option value="yes">Есть рецепт</option><option value="no">Рецепт не указан</option></select></label>}<p role="status">{busy?'Загрузка библиотеки…':section==='recipes'&&matched.length!==filtered.length?('Найдено: '+matched.length+' рецептов · карточек: '+filtered.length):'Найдено: '+filtered.length}</p><div className="catalog-grid" ref={resultGrid}>{filtered.slice((page-1)*36,page*36).map(r=><div key={r.id} className="catalog-preview"><Link className="catalog-card" state={{catalogReturnKey:location.key}} onClick={event=>{rememberList(event.currentTarget.hash)}} to={`/${section}?entry=${encodeURIComponent(r.id)}`}><p className="eyebrow gold">{playerSourceName(r.source)}</p><h2>{section==='recipes'?recipeCardTitle(r):r.displayName??r.name}</h2>{spellReason(r,query)&&<small>{spellReason(r,query)}</small>}{section==='recipes'&&recipeMethodCount(r)>1&&<span>Способов изготовления · {recipeMethodCount(r)}</span>}{r.rarity&&<span className="rarity">{cardRarity(r)}</span>}{r.challenge&&<span>ПО {r.challenge}</span>}{r.blocked&&<p className="missing">Изготовление недоступно · требуется уточнение правил</p>}<span className="text-link">Открыть →</span></Link><ReferenceTooltip card label={r.name}>{()=>catalogPreview(r,records,sizeLabel)}</ReferenceTooltip></div>)}</div>
    {filtered.length>36&&<div className="action-row"><button disabled={page===1} className="quiet-button" onClick={()=>{paging.current=true;setPage(p=>p-1)}}>Назад</button><span>{page} / {Math.ceil(filtered.length/36)}</span><button disabled={page*36>=filtered.length} className="quiet-button" onClick={()=>{paging.current=true;setPage(p=>p+1)}}>Далее</button></div>}
    {!busy&&!filtered.length&&<p>Записей нет. Измените фильтры или подключите книгу в личной библиотеке.</p>}
  </div>;
}

function MaterialUses({entry,recipes,records}: {entry:PlayerRecord;recipes:PlayerRecord[];records:PlayerRecord[]}) {
  const materialId=entry.id;
  const applications=kibblesApplications(entry,records);
  const [query,setQuery] = useState('');
  const [limit,setLimit] = useState(6);
  const term = normalize(query);
  const found = ranked(recipes,term,r=>[r.name,[r.aliases,r.searchAliases].join(';')]);
  const visibleRecipes=found.slice(0,limit).map(recipe=>{
    const matchingVariants=recipe.referenceVariants?.filter(variant=>variant.ingredients.some(ingredient=>ingredient.id===materialId));
    return matchingVariants?.length?{...recipe,referenceVariants:matchingVariants}:recipe;
  });
  return <section className="panel">
    <h2>Применение</h2>
    {applications}
    {recipes.length > 6 && <label className="roll-field">Поиск по связанным рецептам
      <input type="search" value={query} onChange={event=>{setQuery(event.target.value);setLimit(6);}}/>
    </label>}
    {!!visibleRecipes.length&&<RecipeAlternatives recipes={visibleRecipes} records={records} showItem/>}
    {!found.length && (recipes.length>0||(!applications&&!heldHamundUse(materialId))) && <p>{recipes.length ? 'По этому запросу рецептов нет.' : 'Подтверждённых рецептов с этим материалом пока нет.'}</p>}
    {limit < found.length && <button className="quiet-button" type="button" onClick={()=>setLimit(value=>value+12)}>
      Показать ещё · осталось {found.length-limit}
    </button>}
  </section>;
}

function requestedHuntEssence(entry:PlayerRecord|undefined|null,records:readonly PlayerRecord[]){
 if(entry?.section!=='materials'||entry.source!=='heliana-en-v2'||!entry.id.startsWith('heliana:essence:'))return [];
 return records.flatMap(donor=>huntLoot(donor)?.essences.filter(part=>part.id===entry.id).map(part=>({donor,part}))??[]);
}


// Delegate only within the detail view. Touch taps continue to navigate directly.
function LinkedPreview({root,records}:{root:{readonly current:HTMLDivElement|null};records:PlayerRecord[]}){
 const [active,setActive]=useState<{link:HTMLAnchorElement;row:PlayerRecord;serial:number}>();
 useEffect(()=>{
  const container=root.current;
  if(!container)return;
  let timer:number|undefined,serial=0;
  const find=(target:EventTarget|null)=>target instanceof Element?target.closest<HTMLAnchorElement>('a[href]'):null;
  const clear=()=>{window.clearTimeout(timer);setActive(undefined);};
  const enter=(event:PointerEvent|FocusEvent)=>{
   if('pointerType' in event&&event.pointerType!=='mouse')return;
   const link=find(event.target);
   if(!link||link===find(event.relatedTarget)||link.origin!==location.origin)return;
   const [path,query]=link.hash.slice(1).split('?');
   const id=new URLSearchParams(query).get('entry');
   if(!id)return;
   const show=()=>{
    if(!container.contains(link))return;
    const row=records.find(r=>r.id===id&&'/'+r.section===path);
    if(row)setActive({link,row,serial:++serial});
   };
   window.clearTimeout(timer);
   if(event.type==='focusin')show();else timer=window.setTimeout(show,200);
  };
  const leave=(event:PointerEvent|FocusEvent)=>{
   const link=find(event.target);
   if(link&&link!==find(event.relatedTarget))clear();
  };
  container.addEventListener('pointerover',enter);
  container.addEventListener('pointerout',leave);
  container.addEventListener('focusin',enter);
  container.addEventListener('focusout',leave);
  container.addEventListener('click',clear);
  return()=>{
   window.clearTimeout(timer);
   container.removeEventListener('pointerover',enter);
   container.removeEventListener('pointerout',leave);
   container.removeEventListener('focusin',enter);
   container.removeEventListener('focusout',leave);
   container.removeEventListener('click',clear);
  };
 },[root,records]);
 return active?<ReferenceTooltip key={active.serial} linkAnchor={active.link} label={active.row.name}>{()=>catalogPreview(active.row,records,sizeLabel)}</ReferenceTooltip>:null;
}
