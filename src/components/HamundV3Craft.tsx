import {ranked} from '../encyclopedia/search';
import {availableV3HarvestRows as loadV3HarvestRows,availableV3Recipes as loadV3Recipes} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { linkedRecipeDisplayName } from '../data/dndsu2014';
import { LinkToHelianaRecipe } from './HelianaAlternativeRecipes';
import { isV3ChargeRoll, v3InitialChargeDie } from '../rulesets/hamundV3ItemCharges';
import { v3ConsumablePage } from '../rulesets/hamundV3Consumables';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {importV3Recipes,type VerifiedV3Row} from '../private/hamundV3Catalog';
import { philterOfLoveRecipeId, philterOfLoveSourceNote, type VerifiedV3Recipe } from '../private/hamundV3Recipes';
import { HamundVol3CraftingRuleSet } from '../rulesets/hamundCrafting';
import { confirmV3Craft, v3SoulMongerHeartId, v3VoidTalismanRecipeId } from '../rulesets/hamundV3CraftInventory';
import { saveDiskBackup } from '../private/sessionBackup';
import { useWorkspace } from '../storage/WorkspaceProvider';
import { hamundProfessionNames, hamundRarityNames } from './HamundCraft';
import HamundV3CurseCheck from './HamundV3CurseCheck';
import { basicCrafting2014Source, v3MundaneArmorTerms } from '../rulesets/hamundV3Mundane';

export default function HamundV3Craft({manageSources = false}: {manageSources?: boolean} = {}) {
  const { selected, saving } = useWorkspace();
  const [params,setParams]=useSearchParams();
  const showBlocked = params.get('hamundV3Status') === 'blocked';
  const [recipes, setRecipes] = useState<VerifiedV3Recipe[]>([]);
  const [harvest, setHarvest] = useState<VerifiedV3Row[]>([]);
  const requestedRecipeId = params.get('hamundV3Recipe');
  const [query,filter]=useState('');
  const [recipeId, setRecipeId] = useState(requestedRecipeId ?? '');
  useEffect(() => {
    if (requestedRecipeId) setRecipeId(requestedRecipeId);
  }, [requestedRecipeId]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    Promise.all([loadV3Recipes(), loadV3HarvestRows()]).then(([loaded, rows]) => {
      if (!active) return;
      setRecipes(loaded);
      setHarvest(rows);
      setRecipeId(current => loaded.some(recipe => recipe.id === current) ? current : loaded[0]?.id ?? '');
    }).catch(reason => { if (active) setError(String(reason)); });
    return () => { active = false; };
  }, []);

  async function importRecipeFile(file: File) {
    setBusy(true);
    setError('');
    try {
      const loaded = await importV3Recipes(await file.text());
      setRecipes(loaded);
      setHarvest(await loadV3HarvestRows());
      setRecipeId(current => current || loaded[0].id);
      await saveDiskBackup();
    } catch (reason) { setError(String(reason)); }
    finally { setBusy(false); }
  }

  const recipe = recipes.find(row => row.id === recipeId);
  const names=new Map(harvest.map(x=>[x.id,x.name]));
  const matches=ranked(recipes,query,r=>[linkedRecipeDisplayName(r.id,r.name),r.name,r.ingredients.map(i=>names.get(i.materialId)).join(' ')]);
  if(recipe&&!matches.includes(recipe))matches.push(recipe);
  if (manageSources) return <><section className="panel stack">
    <h2>Импорт таблиц</h2>
<details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет рецептов тома III
      <input type="file" accept=".json,application/json" disabled={busy || saving} onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) void importRecipeFile(file);
      }}/>
    </label></details>
    <p>После импорта откройте бестиарий или мастерскую.</p>
  </section>{error && <p role="alert">{error}</p>}</>;
  return <section className="panel">
    <h2>Изготовление · Хамунд, том III</h2>
    {manageSources && <details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет рецептов тома III
      <input type="file" accept=".json,application/json" disabled={busy || saving} onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) void importRecipeFile(file);
      }}/>
    </label></details>}
    {error && <p role="alert">{error}</p>}
    <label className="roll-field">Поиск рецептов тома III<input type="search" value={query} onChange={e=>filter(e.target.value)}/></label>
    <label className="roll-field">Рецепт тома III
      <select value={recipeId} disabled={busy || saving} onChange={event => {
      const next = event.target.value;
      if (!next) return;
      setRecipeId(next);
      if (!manageSources && next !== params.get('hamundV3Recipe')) {
        setParams(current => {
          const updated = new URLSearchParams(current);
          updated.set('craftSystem','hamund3');
          updated.set('hamundV3Recipe',next);
          return updated;
        });
      }
    }}>
        <option value="">Выберите рецепт</option>
        {matches.map(row => <option key={row.id} value={row.id}>{row.itemId==='hamund-v3-item-greater-healing'?row.name:linkedRecipeDisplayName(row.id, row.name)}</option>)}
      </select>
    </label>
    {recipe && <CraftAttempt key={recipe.id + '/' + selected?.id} recipe={recipe} harvest={harvest}/>}
    <details open={showBlocked || undefined}>
      <summary>Книжные позиции с открытыми требованиями · PDF 103</summary>
      <h3>Таран +3</h3>
      <p>{privateTable<string>("src/components/HamundV3Craft.tsx#text@999f44544b424255")}</p>
      {harvest.some(row => row.id === 'hamund-v3-astral-dreadnought-claw') &&
        <Link to="/materials/hamund-v3-astral-dreadnought-claw">Клешня Астрального Дредноута</Link>}
      <h3>Яд дроу</h3>
      <p>{privateTable<string>("src/components/HamundV3Craft.tsx#text@861ce0713208b4a9")}</p>
      {harvest.filter(row => row.monsterId.startsWith('hamund-v3-drow-') && row.id === `${row.monsterId}-blood`).map(row =>
        <Link className="ref-link" key={row.id} to={`/materials/${row.id}`}>{row.name} · {row.monsterName} · PDF {row.source.pdfPage}</Link>)}
    </details>
  </section>;
}

function CraftAttempt({ recipe, harvest }: { recipe: VerifiedV3Recipe; harvest: VerifiedV3Row[] }) {
  const { selected, commit, saving } = useWorkspace();
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const [qualified, setQualified] = useState(false);
  const [slot, setSlot] = useState(false);
  const [classQualification, setClassQualification] = useState(false);
  const [patron, setPatron] = useState(false);
  const [equipment, setEquipment] = useState(false);
  const [special, setSpecial] = useState(false);
  const [paid, setPaid] = useState(false);
  const [storyCraftConfirmed, setStoryCraftConfirmed] = useState(false);
  const storyCraft = recipe.rarity === 'artifact';
  const mundane = v3MundaneArmorTerms(recipe.id);
  const [mundaneApproved, setMundaneApproved] = useState(false);
  const chargeDie = v3InitialChargeDie(recipe.itemId, recipe.pdfPage);
  const [chargeRoll, setChargeRoll] = useState('');
  const [weeks, setWeeks] = useState('');
  const [itemChoice, setItemChoice] = useState('');
  const [ingredientInstanceId, setIngredientInstanceId] = useState('');
  const requiresHeart = recipe.id === v3VoidTalismanRecipeId;
  const hearts = selected?.entries.filter(entry => entry.materialId === v3SoulMongerHeartId &&
    entry.ruleSetId === 'hamund-v3' && entry.sourceBookId === recipe.bookId && entry.unit === 'шт' && entry.instance) ?? [];
  const saved = selected?.history.find(operation => operation.id === operationId);
  const caster = recipe.profession === 'artificer' || recipe.profession === 'wonderworker';
  const ingredients = recipe.ingredients.map(ingredient => ({
    ...ingredient,
    source: harvest.find(row => row.id === ingredient.materialId),
    held: requiresHeart && ingredient.materialId === v3SoulMongerHeartId
      ? hearts.find(entry => entry.instance?.id === ingredientInstanceId)?.quantity ?? 0
      : selected?.entries.find(entry => entry.materialId === ingredient.materialId &&
      entry.ruleSetId === 'hamund-v3' && entry.sourceBookId === recipe.bookId &&
      entry.unit === ingredient.unit && !entry.instance)?.quantity ?? 0,
  }));
  const cursePages = [
    ...(ingredients.some(row => row.source?.collectionPlane === 'abyss' && row.source.dc !== null) ? [16] : []),
    ...(ingredients.some(row => row.source?.collectionPlane === 'nine-hells') ? [40] : []),
  ];
  const attempt = {
    artisan: {
      toolProficiencies: qualified && !caster && recipe.profession ? [recipe.profession] : [],
      skillProficiencies: qualified && caster ? [recipe.profession === 'artificer' ? 'arcana' : 'religion'] : [],
      hasSpellSlot: slot, deityOrPatronFollower: patron,
      hamundV3ArtificerClass: classQualification
        ? recipe.profession === 'alchemist' ? 'alchemist' as const : 'artificer' as const
        : undefined,
    },
    workshopConfirmed: equipment, specialConditionsConfirmed: special,
    completedWorkweeks: !mundane && weeks.trim() ? Number(weeks) : undefined,
    completedWorkdays: mundane && weeks.trim() ? Number(weeks) : undefined, mundaneApproved,
    initialChargeRoll: chargeDie && chargeRoll.trim() ? Number(chargeRoll) : undefined,
    itemChoice, ingredientInstanceId, expensesPaidConfirmed: paid, storyCraftConfirmed,
  };
  const consumablePage = v3ConsumablePage(recipe.id);
  const calculation = recipe.rarity === 'artifact' || recipe.rarity === 'nonmagical' ? undefined : new HamundVol3CraftingRuleSet().calculate({
    ...recipe,
    rarity: recipe.rarity,
    hamundV3Consumable: consumablePage === undefined ? undefined : true,
    baseMaterialsConfirmed: !!selected && ingredients.every(row => row.held >= row.quantity),
    workshopAndEquipmentConfirmed: equipment, specialConditionsConfirmed: special,
  }, attempt.artisan);
  const ready = !!selected && (!chargeDie || isV3ChargeRoll(attempt.initialChargeRoll, chargeDie)) && (!recipe.itemChoices || recipe.itemChoices.includes(itemChoice)) && (storyCraft
    ? storyCraftConfirmed && ingredients.every(row => row.held >= row.quantity)
    : mundane ? mundaneApproved && qualified && equipment && special && paid &&
      ingredients.every(row => row.held >= row.quantity) &&
      Number.isFinite(attempt.completedWorkdays) && attempt.completedWorkdays! >= mundane.workdays
    : calculation?.status === 'requirements-met' && paid &&
      Number.isFinite(attempt.completedWorkweeks) && attempt.completedWorkweeks! >= calculation.workweeks!);
  function reset() {
    setOperationId(crypto.randomUUID());
    setQualified(false);
    setSlot(false);
    setClassQualification(false);
    setPatron(false);
    setEquipment(false);
    setSpecial(false);
    setPaid(false);
    setStoryCraftConfirmed(false);
    setMundaneApproved(false);
    setWeeks('');
    setChargeRoll('');
    setItemChoice('');
    setIngredientInstanceId('');
  }

  return <>
    <h3>{recipe.itemId==='hamund-v3-item-greater-healing'?recipe.name:linkedRecipeDisplayName(recipe.id, recipe.name)}</h3><LinkToHelianaRecipe system="hamund3" recipeId={recipe.id}/>
    <p>{recipe.rarity === 'artifact' ? 'Артефакт' : recipe.rarity === 'nonmagical' ? 'Немагический доспех' : hamundRarityNames[recipe.rarity]}{recipe.profession && ' · ' + hamundProfessionNames[recipe.profession]} · {recipe.sourceEdition === 'en' ? 'EN PDF' : 'PDF'} {recipe.pdfPage}</p>
    <ul>{ingredients.map(row => <li key={row.materialId}>
      {row.source ? <Link to={`/materials/${encodeURIComponent(row.materialId)}`}>{row.source.name}</Link> : row.materialId}
      {' · нужно '}{formatV3Quantity(row.quantity)} {row.unit} · в запасах {formatV3Quantity(row.held)}
      {row.source && <> · <Link to={'/harvest?hamundVolume=3&hamundV3Monster='+encodeURIComponent(row.source.monsterId)}>{row.source.monsterName}, PDF {row.sourcePdfPage}</Link></>}
    </li>)}</ul>
    {mundane ? <p><strong>{mundane.workdays} дн. работы одного мастера · сырьё на {mundane.rawMaterialsGp} зм</strong> ·
      <a href={basicCrafting2014Source} target="_blank" rel="noreferrer"> D&D 2014</a>{privateTable<string>("src/components/HamundV3Craft.tsx#text@5dcc82d5fcb60a65")}</p>
      : calculation ? <p><strong>{calculation.workweeks} раб. нед. · {calculation.craftingCostGp} зм</strong> · PDF 100–102{consumablePage !== undefined && ` · Расходник, EN PDF 77 и ${consumablePage}`}</p>
      : <p>Изготовление по решению мастера · PDF 126. Профессия, срок и затраты определяются в кампании.</p>}
    {recipe.notes.map((note, index) => <p key={index}>{note}</p>)}
    {recipe.id === 'hamund-v3-craft-frost-bag-maurezhi' && <p>{privateTable<string>("src/components/HamundV3Craft.tsx#text@812c2c9c3ead2419")}</p>}
    {recipe.id === 'hamund-v3-craft-antimagic-crystal-dreadnought' &&
      <p>{privateTable<string>("src/components/HamundV3Craft.tsx#text@81ff43015adb2cba")}</p>}
    {recipe.id===philterOfLoveRecipeId&&<p>{philterOfLoveSourceNote}</p>}
    {cursePages.length > 0 && <HamundV3CurseCheck key={recipe.id} pages={cursePages}/>}
    <fieldset disabled={!!saved || saving} style={{ minWidth: 0 }}>
      <legend>Требования изготовления</legend>
      {requiresHeart && <label className="roll-field">Экземпляр сердца
        <select value={ingredientInstanceId} onChange={event => setIngredientInstanceId(event.target.value)}>
          <option value="">Выберите сердце</option>
          {hearts.map((entry, index) => <option key={entry.instance!.id} value={entry.instance!.id}>
            Сердце {index + 1} · осталось применений {entry.instance!.charges}
          </option>)}
        </select>
      </label>}
      {recipe.itemChoices && <label className="roll-field">Базовый предмет
        <select value={itemChoice} onChange={event => setItemChoice(event.target.value)}>
          <option value="">Выберите базовый предмет</option>
          {recipe.itemChoices.map(choice => <option key={choice}>{choice}</option>)}
        </select>
      </label>}
      {storyCraft ? <label className="checkbox-label"><input type="checkbox" checked={storyCraftConfirmed} onChange={e => setStoryCraftConfirmed(e.target.checked)}/>Мастер подтвердил завершение сюжетного изготовления</label> : <>
      {mundane && <label className="checkbox-label"><input type="checkbox" checked={mundaneApproved} onChange={e => setMundaneApproved(e.target.checked)}/>Мастер разрешил сочетать рецепт Хамунда и обычный крафт D&D 2014</label>}
      <label className="checkbox-label"><input type="checkbox" checked={qualified} onChange={e => setQualified(e.target.checked)}/>
        {recipe.profession === 'artificer' ? 'Владение Магией' : recipe.profession === 'wonderworker' ? 'Владение Религией' : 'Владение инструментами профессии'}</label>
      {(recipe.profession === 'artificer' || recipe.profession === 'alchemist') &&
        <label className="checkbox-label"><input type="checkbox" checked={classQualification} onChange={e => setClassQualification(e.target.checked)}/>
          В кампании действует правило PDF 134: {recipe.profession === 'alchemist' ? 'изобретатель с подклассом Алхимик' : 'персонаж — изобретатель'}
        </label>}
      {caster && <label className="checkbox-label"><input type="checkbox" checked={slot} onChange={e => setSlot(e.target.checked)}/>Есть ячейка заклинания</label>}
      {recipe.profession === 'wonderworker' && <label className="checkbox-label"><input type="checkbox" checked={patron} onChange={e => setPatron(e.target.checked)}/>Последователь божества или покровителя</label>}
      <label className="checkbox-label"><input type="checkbox" checked={equipment} onChange={e => setEquipment(e.target.checked)}/>Помещение и оборудование подтверждены</label>
      <label className="checkbox-label"><input type="checkbox" checked={special} onChange={e => setSpecial(e.target.checked)}/>Ингредиенты и условия проверены</label>
      <label className="checkbox-label"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)}/>{mundane ? 'Расход сырья по D&D 2014 подтверждён' : 'Оплата затрат подтверждена'}</label>
      {chargeDie && <label className="roll-field">Начальные заряды · бросок 1к{chargeDie} · PDF{recipe.pdfPage}<input type="number" min="1" max={chargeDie} step="1" value={chargeRoll} onChange={e => setChargeRoll(e.target.value)}/></label>}
      <label className="roll-field">{mundane ? 'Завершено дней работы' : 'Завершено рабочих недель'}<input type="number" step="any" min="0" value={weeks} onChange={e => setWeeks(e.target.value)}/></label>
      </>}
    </fieldset>
    {saved ? <p role="status">Изготовлено: {saved.summary}. <Link to="/inventory">Инвентарь и история</Link></p>
      : <>{!selected && <p>Выберите кампанию.</p>}{calculation?.issues.map(issue => <p className="missing" key={issue}>{issue}</p>)}</>}
    <button className="action-button" disabled={!ready || saving || !!saved} onClick={() => {
      if (selected) void commit(state => confirmV3Craft(state, selected.id, operationId, recipe, harvest, attempt, new Date().toISOString()));
    }}>Подтвердить изготовление тома III</button>
    <button className="quiet-button" disabled={saving} onClick={reset}>{saved ? 'Новое изготовление' : 'Отмена'}</button>
  </>;
}

function formatV3Quantity(quantity: number): string {
  const thirds = Math.round(quantity * 3);
  if (Math.abs(quantity - thirds / 3) <= Number.EPSILON * Math.max(1, quantity)) {
    const fraction = ['', '⅓', '⅔'][thirds % 3];
    if (fraction) return (thirds >= 3 ? String(Math.floor(thirds / 3)) : '') + fraction;
  }
  return String(quantity);
}
