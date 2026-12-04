import {itemProperties} from '../player/itemProperties';
import { helianaAlloyStock } from '../rulesets/helianaManufacturingInventory';
import { essenceTiers, helianaHarvestSkills, helianaEssenceForCr } from '../rulesets/helianaHarvesting';
import { playerText } from '../player/text';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {rankBookIngredients} from '../player/recipeReadiness';
import {MissingMaterialLinks} from '../components/RecipeReadiness';
import {kibblesReagentSources,kibblesWildSources,expeditionKinds,ubiquitousMaterials} from '../rulesets/kibblesGathering';
import {individualTreasureSources,hoardTreasureSources} from '../rulesets/kibblesTreasure';
import CreatureHarvest, {hasInlineHarvest} from '../components/CreatureHarvest';
import { groupEquivalentItems } from '../player/itemMatches';
import { basicMaterials, kibblesMeatGrades } from '../rulesets/kibblesBasic';
import { kibblesExoticSources } from '../rulesets/kibblesExotic';
import { kibblesRemainsSources, remainsBandLabels } from '../rulesets/kibblesRemains';
import HelianaAlternativeRecipes, { LinkToHelianaRecipe } from '../components/HelianaAlternativeRecipes';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { loadPlayerCatalog, playerSourceName, type PlayerRecord } from '../player/catalog';
import type { Section } from '../data/catalog';
import { dndsu2014Item, linkedRecipeItemInfo } from '../data/dndsu2014';
import { helianaItemTypeLabel, helianaRarityLabel, helianaCreatureTypeLabel } from '../data/helianaLabels';
const sizeLabels: Record<string,string> = {
  tiny:'Крошечный',small:'Маленький',medium:'Средний',large:'Большой',huge:'Огромный',gargantuan:'Громадный',
};
const sizeLabel = (size:string) => sizeLabels[size.toLowerCase()] ?? size;
const normalize = (value:string) => value.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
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
const kibblesCreatureTables: Record<string, {method: 'remains' | 'exotic'; type: string}> = {
  celestial:{method:'remains', type:'Небожитель'},
  fiend:{method:'remains', type:'Исчадие'},
  elemental:{method:'remains', type:'Элементаль'},
  dragon:{method:'exotic', type:'Дракон / Великан / Монстр'},
  giant:{method:'exotic', type:'Дракон / Великан / Монстр'},
  monstrosity:{method:'exotic', type:'Дракон / Великан / Монстр'},
  construct:{method:'exotic', type:'Конструкт'},
  aberration:{method:'exotic', type:'Аберрация'},
  plant:{method:'exotic', type:'Растение'},
};
function creatureHarvestOptions(row: PlayerRecord) {
  const fixedSource = hasInlineHarvest(row.source) ? row.source : undefined;
  const typeLabel = normalize(row.creatureType ?? '');
  const type = typeLabel && Object.keys(helianaHarvestSkills).find(key =>
    normalize(key) === typeLabel || normalize(helianaCreatureTypeLabel(key)) === typeLabel);
  const sizeLabel = normalize(row.size ?? '');
  const size = sizeLabel && Object.keys(sizeLabels).find(key =>
    normalize(key) === sizeLabel || normalize(sizeLabels[key]) === sizeLabel);
  const [numerator, denominator = '1'] = row.challenge?.split('/') ?? [];
  const rating = numerator ? Number(numerator) / Number(denominator) : NaN;
  const challenge = Number.isFinite(rating) && rating >= 0 ? rating : undefined;
  const kibblesTable = fixedSource && type && challenge !== undefined ? kibblesCreatureTables[type] : undefined;
  const essence = fixedSource && type && size && challenge !== undefined && essenceTiers.length
    ? helianaEssenceForCr(challenge) : undefined;
  return {fixedSource, type, size, challenge, kibblesTable, essence};
}
const titles={items:'Предметы',monsters:'Бестиарий',materials:'Материалы',recipes:'Рецепты'};
export default function PlayerCatalogPage({section}:{section:Section}) {
  const {selected:campaign} = useWorkspace();
  const [records,setRecords]=useState<PlayerRecord[]>([]);const [errors,setErrors]=useState<string[]>([]);const [busy,setBusy]=useState(true);
  const [recipeState,setRecipeState]=useState('');const [query,setQuery]=useState('');const [source,setSource]=useState('');const [kind,setKind]=useState('');const [rarity,setRarity]=useState('');const [challenge,setChallenge]=useState('');const [page,setPage]=useState(1);
  const [harvestSystem,setHarvestSystem]=useState('');
  const [essenceTier,setEssenceTier]=useState('');
  const [size,setSize]=useState('');
  const [material,setMaterial]=useState('');
  const [stockOnly,setStockOnly]=useState(false);
  const [params]=useSearchParams();const selected=params.get('entry');
  const listScroll = useRef(0);
  const activatedCard = useRef('');
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (selected) heading.current?.focus({preventScroll:true});
  }, [selected, busy]);
  useLayoutEffect(() => {
    window.scrollTo(0, selected ? 0 : listScroll.current);
    if (!selected && activatedCard.current) {
      const match = [...document.querySelectorAll<HTMLAnchorElement>('.catalog-card')]
        .find(link => link.hash === activatedCard.current);
      match?.focus({preventScroll:true});
    }
  }, [selected]);

  useEffect(()=>{let active=true;setBusy(true);loadPlayerCatalog().then(data=>{if(active){setRecords(data.records);setErrors(data.errors);setBusy(false);}}).catch(()=>{if(active){setErrors(['Не удалось загрузить библиотеку.']);setBusy(false);}});return()=>{active=false;};},[section]);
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
  const matched = useMemo(() => {
    const term = normalize(query);
    return all.filter(row => {
      if (source && row.source !== source || kind && row.kind !== kind) return false;
      if (rarity && !rarityValues(row.rarity).includes(rarity)) return false;
      if(section==='materials' && stockOnly && campaign && !campaign.entries.some(line=>line.materialId===row.id && line.sourceBookId===row.source && line.quantity>0)) return false;
      if (section === 'monsters') {
        if (size && (size === 'unknown' ? row.size : row.size !== size)) return false;
        if (challenge && (challenge === 'unknown' ? row.challenge : row.challenge !== challenge)) return false;
        if (harvestSystem || essenceTier) {
          const options = creatureHarvestOptions(row);
          if (essenceTier && options.essence?.tier !== essenceTier) return false;
          if (harvestSystem === 'hamund' && !options.fixedSource) return false;
          if (harvestSystem === 'kibbles' && !options.kibblesTable) return false;
          if (harvestSystem === 'heliana' && !(row.source === 'heliana-en-v2' || options.fixedSource && options.type && options.size)) return false;
        }
        if (normalize(material) && !donors.has(row.id)) return false;
      }
      if (section === 'items' && recipeState) {
        const group = groups.get(representativeById.get(row.id) ?? row.id) ?? [row];
        const hasRecipe = group.some(item => item.related?.some(id => recipeIds.has(id)));
        if ((recipeState === 'yes') !== hasRecipe) return false;
      }
      return normalize([row.name, row.aliases, row.searchAliases].filter(Boolean).join(' ')).includes(term);
    });
  }, [all, query, source, kind, rarity, challenge, recipeState, section, size, material, harvestSystem, essenceTier, donors, groups, representativeById, recipeIds,stockOnly,campaign]);
  const filtered = useMemo(() => {
    if (section !== 'items') return matched;
    const unique = new Map<string, PlayerRecord>();
    for (const item of matched) {
      const id = representativeById.get(item.id) ?? item.id;
      if (!unique.has(id)) unique.set(id, source || kind || rarity ? item : groups.get(id)?.[0] ?? item);
    }
    return [...unique.values()];
  }, [section, matched, representativeById, groups, source, kind, rarity]);
  useEffect(()=>setPage(1),[query,source,kind,rarity,challenge,section,recipeState,size,material,harvestSystem,essenceTier,stockOnly,campaign?.id]);
  const entry=all.find(r=>r.id===selected);const official=entry&&(dndsu2014Item(entry.id)??linkedRecipeItemInfo(entry.id));const options=(field:'source'|'kind'|'rarity'|'challenge'|'size')=>[...new Set(all.map(r=>r[field]).filter((s):s is string=>!!s))].sort((a,b)=>a.localeCompare(b,'ru'));
  const loot = section === 'monsters' && entry
    ? records.filter(row => row.section === 'materials' && row.related?.includes(entry.id))
    : [];
  const lootIds = new Set(loot.map(row => row.id));
  const lootRecipes = loot.length
    ? records.filter(row => row.section === 'recipes' && row.ingredients?.some(ingredient => lootIds.has(ingredient.id)))
    : [];
  const remainsSources = section === 'materials' && entry?.source === 'kibbles-ru' ? kibblesRemainsSources(entry.id) : [];
  const exoticSources = section === 'materials' && entry?.source === 'kibbles-ru' ? kibblesExoticSources(entry.id) : [];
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
      return [id, groups.get(id)?.[0] ?? row] as const;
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
    ? records.filter(row => row.section === 'recipes' && (row.ingredients?.some(i => i.id === entry.id) || row.essences?.some(e => e.id === entry.id)))
    : [];
  const {fixedSource, type: creatureType, size: creatureSize, challenge: challengeNumber, kibblesTable, essence} =
    section === 'monsters' && entry ? creatureHarvestOptions(entry) : {};
  const helianaHarvest = entry && fixedSource && creatureType && creatureSize
    ? new URLSearchParams({source:'heliana', helianaCreature:entry.name, helianaType:creatureType,
      helianaSize:creatureSize, ...(entry.challenge ? {helianaCr:entry.challenge} : {})})
    : undefined;
  const kibblesHarvest = entry && kibblesTable && challengeNumber !== undefined
    ? new URLSearchParams({source:'kibbles', ...kibblesTable, creature:entry.name,
      band:challengeNumber < 5 ? 'low' : challengeNumber < 11 ? 'mid' : challengeNumber < 17 ? 'high' : 'epic'})
    : undefined;
  const requestedEssence = section === 'materials' && entry?.source === 'heliana-en-v2'
    ? essenceTiers.find(tier=>entry.id==='heliana:essence:'+tier.tier) : undefined;
  const candidates = section === 'materials' && entry?.source === 'heliana-en-v2' && (entry.creatureType || requestedEssence)
    ? records.filter(row => {
      if (row.section !== 'monsters' || !hasInlineHarvest(row.source)) return false;
      const options = creatureHarvestOptions(row);
      return requestedEssence ? options.essence?.tier === requestedEssence.tier : options.type === entry.creatureType;
    }).sort((left,right) => left.name.localeCompare(right.name,'ru')) : [];
  const treasureSources = section === 'materials' && entry?.source === 'kibbles-ru' ? individualTreasureSources(entry.id) : [];
  const hoardSources = section === 'materials' && entry?.source === 'kibbles-ru' ? hoardTreasureSources(entry.id) : [];
  const reagentSources = section === 'materials' && entry?.source === 'kibbles-ru' ? kibblesReagentSources(entry.id) : [];
  const wildSources = section === 'materials' && entry?.source === 'kibbles-ru' ? kibblesWildSources(entry.id) : [];
  const ubiquitous = section === 'materials' && ubiquitousMaterials.some(row=>row.id===entry?.id);
  const recipeStock = useMemo(() => campaign && entry?.section === 'recipes'
    ? rankBookIngredients([entry],campaign).all[0] : undefined,[campaign,entry]);
  const conditions = entry?.note && playerText(entry.note).trim();
  const action = entry?.action?.startsWith('/' + section + '/') ? undefined : entry?.action;
  const properties=entry && ['items','recipes'].includes(section) ? itemProperties(entry.id,official?.englishName) : undefined;
  if(entry)return <div className="page"><Link className="back-link" to={`/${section}`}>← {titles[section]}</Link><ItemRecipeTabs section={section}/><p className="eyebrow gold">{playerSourceName(entry.source)}</p><h1 ref={heading} tabIndex={-1} className="page-title">{entry.name}</h1>{entry.aliases&&entry.aliases!==entry.name&&<p className="original-name">{entry.aliases}</p>}{section==='items'&&entry.source==='heliana-en-v2'&&!official&&<p className="note">Свойства авторского предмета описаны в Heliana. Здесь доступны компоненты и способ изготовления.</p>}{properties && <section className="panel item-properties"><h2>Свойства предмета</h2><p>{properties.attunement?'Требуется настройка':'Настройка не требуется'}</p>{properties.effects.map(effect=><p key={effect}>{effect}</p>)}</section>}{official&&<p><a className="text-link" href={official.url}>Открыть справочную карточку</a></p>}{entry.referenceUrl&&<a className="text-link" href={entry.referenceUrl}>Сведения о существе</a>}{conditions&&(entry.blocked?<p className="missing">{conditions}</p>:<details className="panel"><summary>Условия и особенности</summary><p>{conditions}</p></details>)}{!!entry.facts?.length&&<div className="facts-grid">{entry.facts.map(f=><div key={f.label}><small>{f.label}</small><strong>{f.value}</strong></div>)}</div>}{entry.kind&&section!=='monsters'&&<p>{helianaItemTypeLabel(helianaCreatureTypeLabel(entry.kind))}</p>}{section==='monsters'&&<div className="facts-grid">
      <div><small>Показатель опасности</small><strong>{entry.challenge??'Не указан'}</strong></div>
      <div><small>Размер</small><strong>{entry.size?sizeLabel(entry.size):'Не указан'}</strong></div>
      <div><small>Тип существа</small><strong>{entry.creatureType?helianaCreatureTypeLabel(entry.creatureType):entry.kind?helianaCreatureTypeLabel(entry.kind):'Не указан'}</strong></div>
    </div>}{section!=='monsters'&&entry.size&&<p>Размер: {sizeLabel(entry.size)}</p>}{entry.rarity&&<p className="rarity">{rarityLabel(entry.rarity)}</p>}
    {section==='materials' && campaign && <section className="panel"><h2>В общем запасе · {campaign.name}</h2>
      {campaign.entries.some(line=>line.materialId===entry.id && line.sourceBookId===entry.source)
        ? campaign.entries.filter(line=>line.materialId===entry.id && line.sourceBookId===entry.source).map((line,index)=><p key={index}>{line.quantity} {line.unit}{line.instance ? ' · отдельный экземпляр' : ''}</p>)
        : <p>Пока нет в общем запасе.</p>}
    </section>}
    {section==='materials' && <div className="action-row"><Link className="quiet-button" to={`/inventory?material=${encodeURIComponent(entry.id)}`}>Добавить в запасы</Link>{entry.unit && (entry.source === 'heliana-en-v2' || entry.source === 'kibbles-ru' || entry.source.startsWith('hamund-v')) &&
      <Link className="quiet-button" to={'/trade?material='+encodeURIComponent(entry.id)}>Купить материал</Link>}</div>}
    {(section==='recipes'||(section==='items'&&!itemGroup))&&(entry.source==='heliana-en-v2'?<HelianaAlternativeRecipes recipeId={entry.id}/>:entry.source==='kibbles-ru'||entry.source==='hamund-v2-ru'||entry.source==='hamund-v3-ru'?<LinkToHelianaRecipe system={entry.source==='kibbles-ru'?'kibbles':entry.source==='hamund-v2-ru'?'hamund2':'hamund3'} recipeId={section==='items'?entry.related?.[0]??entry.id:entry.id}/>:null)}{action&&!fixedSource&&!(section==='items'&&matchingRecipes.length)&&!entry.blocked&&<Link className="action-button" to={action}>{section==='monsters'?(action.includes('helianaHunt=')?'Открыть особую охоту':'Начать разделку'):section==='materials'?(action.startsWith('/workshop?')?'Сбор и обработка':'Добыть материал'):'Открыть изготовление'}</Link>}
    {!!entry.ingredients?.length&&<section className="panel"><h2>Компоненты и допустимые варианты</h2><p className="note">Точный состав и количество зависят от выбранного способа изготовления. Полный расчёт доступен в мастерской.</p>{entry.ingredients.map(i=><Link className="ref-link" key={i.id} to={`/materials?entry=${encodeURIComponent(i.id)}`}>{entry.source==='heliana-en-v2' ? i.name : records.find(r=>r.section==='materials'&&r.id===i.id)?.name??i.name} {i.quantity!==undefined?`· ${i.quantity} ${i.unit??''}`:''}</Link>)}</section>}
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
          <strong>{line.name}</strong>
          {' · есть '}{Number(line.held.toPrecision(8))}{' из '}{Number(line.amount.toPrecision(8))}{' '}{line.unit}
        </li>)}
      </ul>
      {recipeStock.missing.length ? recipeStock.missing.map(line => <MissingMaterialLinks key={(line.id ?? line.name) + ':' + line.unit} line={line} recipeId={entry.id}
        material={records.find(row=>row.section==='materials'&&row.id===line.id)}/>) :
        <p>Компоненты собраны. Условия изготовления проверьте в мастерской.</p>}
    </section>}
    {matchingRecipes.length > 0 && <section className="panel">
      <h2>Способы изготовления</h2>
      {matchingRecipes.map(recipe => <div className="workshop-need" key={recipe.id}>
        <strong>{recipe.name}</strong><p>{playerSourceName(recipe.source)}{recipe.blocked?' · Изготовление недоступно':''}</p>
        <details>
          <summary>Компоненты и условия</summary>
          {recipe.facts?.map(fact => <p key={fact.label}>{fact.label} · {fact.value}</p>)}
          {recipe.enchantmentMethods?.length ? <ul>{recipe.enchantmentMethods.map(method => <li key={method}>{method}</li>)}</ul> : null}
          {recipe.ingredients?.map(part => <Link key={part.id} className="ref-link" to={'/materials?entry='+encodeURIComponent(part.id)}>
            {part.name}{part.quantity === undefined ? '' : ' · '+part.quantity+' '+(part.unit ?? '')}
          </Link>)}
          {recipe.note && <p>{recipe.note}</p>}
          <Link className="ref-link" to={'/recipes?entry='+encodeURIComponent(recipe.id)}>Карточка рецепта</Link>
        </details>
        {recipe.action && !recipe.blocked &&
          <Link className="text-link" to={recipe.action}>Открыть в мастерской</Link>}
      </div>)}
    </section>}
    {!!entry.enchantmentMethods?.length && <section className="panel stack">
      <h2>Зачарование</h2>
      <ul>{entry.enchantmentMethods.map(method => <li key={method}>{method}</li>)}</ul>
      {entry.essences?.map(essence => <Link className="ref-link" key={essence.id} to={'/materials?entry='+encodeURIComponent(essence.id)}>{essence.name} · условия добычи</Link>)}
    </section>}
    {loot.length > 0 && <section className="panel stack">
      <h2>Добыча</h2>
      {loot.map(material => <div className="workshop-need" key={material.id}>
        <Link className="text-link" to={'/materials?entry=' + encodeURIComponent(material.id)}>{material.name}</Link>
        {material.harvest && <p>{[
          material.harvest.dc === null ? undefined : 'СЛ ' + material.harvest.dc,
          material.harvest.quantity === null ? undefined : material.harvest.quantity + ' ' + material.unit,
          material.harvest.price, material.harvest.weight, material.harvest.supplies,
        ].filter(Boolean).join(' · ')}</p>}
        {material.note && <p>{material.note}</p>}
      </div>)}
    </section>}
    {(helianaHarvest || kibblesHarvest) && <section className="panel stack">
      <h2>Другие способы добычи</h2>
      {helianaHarvest && <Link className="quiet-button" to={'/harvest?' + helianaHarvest}>Подготовить разделку Хелианы</Link>}
      {kibblesHarvest && <Link className="quiet-button" to={'/harvest?' + kibblesHarvest}>Подготовить добычу по Кибблзу</Link>}
      <p>Перед сбором проверьте состояние туши и применимость выбранного способа.</p>
      {essence && <Link className="ref-link" to={'/materials?entry=' + encodeURIComponent('heliana:essence:' + essence.tier)}>
        Возможная эссенция · СЛ {essence.componentDc}
      </Link>}
    </section>}
    {fixedSource && <CreatureHarvest key={entry.id} source={fixedSource} monsterId={entry.id}/>}
    {lootRecipes.length > 0 && <section className="panel">
      <h2>Что можно изготовить из добычи</h2>
      {lootRecipes.map(recipe => <Link className="ref-link" key={recipe.id} to={'/recipes?entry=' + encodeURIComponent(recipe.id)}>{recipe.name}</Link>)}
    </section>}
    {section === 'materials' ? <>
      <section className="panel">
        <h2>Где добыть</h2>
        {materialDonors.map(row =>
          <Link className="ref-link" key={row.id} to={'/monsters?entry=' + encodeURIComponent(row.id)}>{row.name}</Link>
        )}
        {entry.source === 'heliana-en-v2' && entry.kind && entry.action && <p>Подходящий тип существа: {entry.kind}. Подтвердите анатомию перед разделкой.</p>}
        {remainsSources.map(row => <Link key={row.type+row.band+row.minimum} className="ref-link"
          to={'/harvest?'+new URLSearchParams({source:'kibbles',type:row.type,band:row.band})}>
          {row.type} · ПО {remainsBandLabels[row.band]} · к100: {row.minimum}–{row.maximum}
        </Link>)}
        {exoticSources.length > 0 && <details><summary>Экзотическая разделка Кибблза</summary>
          {exoticSources.map(row => <Link className="ref-link" key={row.type+row.band+row.min}
            to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'exotic',type:row.type,band:row.band})}>
            {row.type} · ПО {remainsBandLabels[row.band]} · СЛ {row.dc} · к100: {row.min}–{row.max}
          </Link>)}
        </details>}
        {basicSource && <Link className="ref-link" to="/harvest?source=kibbles&method=basic">Базовая разделка · добыча зависит от размера и анатомии</Link>}
        {candidates.length > 0 && <details>
          <summary>{requestedEssence ? 'Существа подходящего ПО' : 'Существа подходящего типа'} · {candidates.length}</summary>
          <p>{requestedEssence ? 'Список учитывает известный ПО существа. Перед сбором подтвердите пригодность останков.' :
            'Проверьте, что у конкретного существа есть этот компонент. Сам тип существа определяет таблицу, а наличие части зависит от анатомии.'}</p>
          {candidates.map(donor => {
            const query = new URLSearchParams(entry.action?.split('?')[1] ?? '');
            query.set('helianaCreature',donor.name);
            if (requestedEssence) {
              const {type} = creatureHarvestOptions(donor);
              if (type) query.set('helianaType',type);
              query.set('helianaEssence',requestedEssence.tier);
            }
            if (donor.challenge) query.set('helianaCr',donor.challenge);
            if (donor.size) {
              const size = Object.keys(sizeLabels).find(key => normalize(sizeLabels[key]) === normalize(donor.size!)) ?? donor.size.toLowerCase();
              query.set('helianaSize',size);
            }
            return <div className="workshop-need" key={donor.id}>
              <Link className="text-link" to={'/monsters?entry='+encodeURIComponent(donor.id)}>{donor.name}</Link>
              {donor.challenge && <span> · ПО {donor.challenge}</span>}
              <Link className="ref-link" to={'/harvest?'+query}>Подготовить разделку Хелианы</Link>
            </div>;
          })}
        </details>}
        {treasureSources.length > 0 && <details>
          <summary>Добыча с гуманоидов</summary>
          {treasureSources.map(row=><Link className="ref-link" key={row.band+row.min}
            to={'/harvest?source=kibbles&method=treasure&band='+row.band}>
            ПО {remainsBandLabels[row.band]} · к100: {row.min}–{row.max}
          </Link>)}
        </details>}
        {hoardSources.length > 0 && <details>
          <summary>Сокровищницы Кибблза</summary>
          {hoardSources.map(row=><Link className="ref-link" key={row.band+row.min}
            to={'/harvest?source=kibbles&method=hoard&band='+row.band}>
            ПО {remainsBandLabels[row.band]} · к100: {row.min}–{row.max}
          </Link>)}
        </details>}
        {reagentSources.length > 0 && <details><summary>Сбор реагентов по биомам</summary>
          {reagentSources.map(row=><Link className="ref-link" key={row.biome+row.min}
            to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',biome:row.biome})}>
            {row.biome} · СЛ {row.dc} · к100: {row.min}–{row.max}
          </Link>)}
        </details>}
        {wildSources.length > 0 && <details><summary>Поиск материалов и охота</summary>
          {wildSources.map(row=><Link className="ref-link" key={row.kind+row.biome+row.min}
            to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',kind:row.kind,biome:row.biome})}>
            {expeditionKinds[row.kind]} · {row.biome} · СЛ {row.dc} · к100: {row.min}–{row.max}
          </Link>)}
        </details>}
        {ubiquitous && <Link className="ref-link" to={'/harvest?'+new URLSearchParams({source:'kibbles',method:'gather',mode:'ubiquitous',material:entry.id})}>
          Повсеместный ресурс · СЛ 8 · 1к12
        </Link>}
        {!ubiquitous && !wildSources.length && !reagentSources.length && !hoardSources.length && !treasureSources.length && !basicSource && !materialDonors.length && !action && !remainsSources.length && !exoticSources.length && <p>Подтверждённый источник добычи не указан.</p>}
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
      <MaterialUses key={entry.id} recipes={materialRecipes}/>
    </> : records.some(row => row.id !== entry.id && entry.related?.includes(row.id) && !(section === 'items' && row.section === 'recipes')) && <section className="panel">
      <h2>Связанные записи</h2>
      {records.filter(row => row.id !== entry.id && entry.related?.includes(row.id) && !(section === 'items' && row.section === 'recipes')).map(row =>
        <Link key={row.section + ':' + row.id} className="ref-link" to={'/' + row.section + '?entry=' + encodeURIComponent(row.id)}>{row.name} · {titles[row.section]} · {playerSourceName(row.source)}</Link>
      )}
    </section>}
  </div>;
  if (selected) return <div className="page">
    <Link className="back-link" to={'/' + section}>← {titles[section]}</Link>
    {busy ? <p role="status">Загрузка карточки…</p> : <>
      <h1 ref={heading} tabIndex={-1} className="page-title">Карточка недоступна</h1>
      <p>Запись отсутствует в текущей библиотеке.</p>
      <Link className="text-link" to="/library">Открыть личную библиотеку</Link>
    </>}
  </div>;
  return <div className="page"><p className="eyebrow gold">Справочник мастера</p><h1 className="page-title">{section==='items'||section==='recipes'?'Предметы и рецепты':titles[section]}</h1><ItemRecipeTabs section={section}/>{errors.map(error=><p role="alert" key={error}>{error}</p>)}
    {section==='monsters'&&<Link className="text-link" to="/harvest?source=heliana">Разделка по типу существа →</Link>}
    <div className="catalog-toolbar"><label className="roll-field">Поиск<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название на русском или английском"/></label><label className="roll-field">Книга<select value={source} onChange={e=>setSource(e.target.value)}><option value="">Все книги</option>{options('source').map(v=><option key={v} value={v}>{playerSourceName(v)}</option>)}</select></label>
    <label className="roll-field">Тип<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">Все типы</option>{options('kind').map(v=><option key={v} value={v}>{helianaItemTypeLabel(helianaCreatureTypeLabel(v))}</option>)}</select></label>
    {section==='monsters'?<label className="roll-field">Показатель опасности<select value={challenge} onChange={e=>setChallenge(e.target.value)}><option value="">Любой</option><option value="unknown">Не указан</option>{options('challenge').map(v=><option key={v} value={v}>{v}</option>)}</select></label>:<label className="roll-field">Редкость<select value={rarity} onChange={e=>setRarity(e.target.value)}><option value="">Любая</option>{[...new Set(all.flatMap(row => rarityValues(row.rarity)))].sort((a,b)=>a.localeCompare(b,'ru')).map(v=><option key={v} value={v}>{v}</option>)}</select></label>}</div>
    {section==='materials' && <label className="checkbox-label"><input type="checkbox" checked={!!campaign && stockOnly} disabled={!campaign} onChange={event=>setStockOnly(event.target.checked)}/> Есть в общем запасе активной кампании</label>}
    {section==='monsters'&&<details className="panel">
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
    {section==='items'&&<label className="roll-field">Способ изготовления<select value={recipeState} onChange={event=>setRecipeState(event.target.value)}><option value="">Все предметы</option><option value="yes">Есть рецепт</option><option value="no">Рецепт не указан</option></select></label>}<p role="status">{busy?'Загрузка библиотеки…':`Найдено: ${filtered.length}`}</p><div className="catalog-grid">{[...filtered].sort((a,b)=>Number(a.id.startsWith('demo-'))-Number(b.id.startsWith('demo-'))||a.name.localeCompare(b.name,'ru')).slice((page-1)*36,page*36).map(r=><Link key={r.id} className="catalog-card" onClick={event=>{listScroll.current=window.scrollY; activatedCard.current=event.currentTarget.hash;}} to={`/${section}?entry=${encodeURIComponent(r.id)}`}><p className="eyebrow gold">{playerSourceName(r.source)}</p><h2>{r.name}</h2>{r.rarity&&<span className="rarity">{rarityLabel(r.rarity)}</span>}{r.challenge&&<span>ПО {r.challenge}</span>}{r.blocked&&<p className="missing">Изготовление недоступно · требуется уточнение правил</p>}<span className="text-link">Открыть →</span></Link>)}</div>
    {filtered.length>36&&<div className="action-row"><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Назад</button><span>{page} / {Math.ceil(filtered.length/36)}</span><button disabled={page*36>=filtered.length} onClick={()=>setPage(p=>p+1)}>Далее</button></div>}
    {!busy&&!filtered.length&&<p>Записей нет. Измените фильтры или подключите книгу в личной библиотеке.</p>}
  </div>;
}

function MaterialUses({recipes}: {recipes:PlayerRecord[]}) {
  const [query,setQuery] = useState('');
  const [limit,setLimit] = useState(12);
  const term = normalize(query);
  const found = recipes.filter(recipe=>normalize([recipe.name,recipe.aliases,recipe.searchAliases].join(' ')).includes(term));
  return <section className="panel">
    <h2>Применение</h2>
    {recipes.length > 12 && <label className="roll-field">Поиск по связанным рецептам
      <input type="search" value={query} onChange={event=>{setQuery(event.target.value);setLimit(12);}}/>
    </label>}
    {found.slice(0,limit).map(row =>
      <Link className="ref-link" key={row.id} to={'/recipes?entry=' + encodeURIComponent(row.id)}>{row.name} · {playerSourceName(row.source)}</Link>
    )}
    {!found.length && <p>{recipes.length ? 'По этому запросу рецептов нет.' : 'Подтверждённых рецептов с этим материалом пока нет.'}</p>}
    {limit < found.length && <button className="quiet-button" type="button" onClick={()=>setLimit(value=>value+12)}>
      Показать ещё · осталось {found.length-limit}
    </button>}
  </section>;
}
