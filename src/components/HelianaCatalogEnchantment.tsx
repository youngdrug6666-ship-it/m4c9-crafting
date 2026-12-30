import {example} from '../player/exampleMode';
import {useTrades} from '../player/artisans';
import {approval,potionPrice,potionTool,eligible,takeDiscount} from '../player/perks';
import {benefitSummary} from '../player/trades';
import {workshopSelection} from '../player/helianaChoice';
import {helianaDisplayName} from '../data/dndsu2014';
import {availableHelianaWeaponText as loadHelianaWeaponText} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { helianaRawMaterialLabel, helianaAbilityLabel, helianaCheckLabel, helianaComponentLabel, helianaEssenceLabel, helianaMetatagLabel, helianaSchoolLabel, helianaCreatureTypeLabel, helianaRarityLabel, helianaToolLabel } from '../data/helianaLabels';
import {helianaWeaponsChangedEvent} from '../private/helianaWeaponCatalog';
import { parseHelianaWeaponTable, type HelianaWeaponRow, helianaToolAbilities } from '../rulesets/helianaManufacturing';
import { confirmHelianaItemUpgrade } from '../rulesets/helianaItemUpgrade';
import { useEffect, useState, useRef, type FormEvent } from 'react';
import { dndsu2014Spell } from '../data/dndsu2014';
import { Link,useLocation } from 'react-router-dom';
import { updateLine } from '../features/engine';
import { helianaScrollSchools, helianaSlayingArrowSources, type HelianaRecipeRecord } from '../private/helianaRecipeCatalog';
import { helianaCatalogBaseIds, helianaCatalogCustomForgeBase, helianaCatalogFixedForgingBases, helianaCatalogForgingBase, helianaManufacturedBaseMatcher, confirmHelianaCatalogEnchantment, helianaCandleAlignments } from '../rulesets/helianaCatalogInventory';
import { helianaHigherEssences, helianaIsPlusAmmunition, planHelianaCatalogEnchantment, planHelianaPrayerBeads } from '../rulesets/helianaCrafting';
import { useWorkspace } from '../storage/WorkspaceProvider';

const upgradePropertiesByVariant = privateTable<Map<string, { text: string; page: number; }>>("src/components/HelianaCatalogEnchantment.tsx#upgradePropertiesByVariant@1fef2ad424e7");

export default function HelianaCatalogEnchantment({ recipe, materials, initialScrollMaterial, prayerRecipes, initialBeads, initialPlan }: {
  initialPlan?:string|null;
  initialBeads?:string|null;
  recipe: HelianaRecipeRecord;
  materials: Parameters<typeof planHelianaCatalogEnchantment>[2];
  initialScrollMaterial?: Parameters<typeof planHelianaCatalogEnchantment>[2][number];
  prayerRecipes?: readonly HelianaRecipeRecord[];
}) {
  const { selected, commit, loading, saving } = useWorkspace();
  const panel=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    if(!initialPlan)return;
    const frame=requestAnimationFrame(()=>panel.current?.scrollIntoView({block:'start'}));
    return ()=>cancelAnimationFrame(frame);
  },[initialPlan]);
  const [linked]=useState(()=>workshopSelection(recipe,materials,initialPlan));
  const [variantIndex, setVariant] = useState(() => linked?.index??Math.max(0, recipe.variants.findIndex((_, index) =>
    planHelianaCatalogEnchantment(recipe, index, materials, undefined, 'attunement'))));
  const [target, setTarget] = useState<keyof typeof helianaSlayingArrowSources | undefined>(linked?.target);
  const [spellTerm, setSpellTerm] = useState('');
  const [optionalTime, setOptionalTime] = useState<'attunement' | 'non-attunement' | undefined>(linked?.time);
  const [forgeWeapons, setForgeWeapons] = useState<HelianaWeaponRow[]>([]);
  const [forgeTool, setForgeTool] = useState('');
  const [difficultMaterial, setDifficultMaterial] = useState(false);
  useEffect(() => {
    let active = true;
    const load = () => { void loadHelianaWeaponText().then(text => {
      if (active) setForgeWeapons(text ? parseHelianaWeaponTable(text) : []);
    }).catch(() => { if (active) setMessage('Таблица изготовления оружия недоступна. Импортируйте её в разделе ремесла.'); }); };
    load();
    window.addEventListener(helianaWeaponsChangedEvent, load);
    return () => { active = false; window.removeEventListener(helianaWeaponsChangedEvent, load); };
  }, []);
  const [forgeCost, setForgeCost] = useState('');
  const [forgeBaseId, setForgeBaseId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [beadQuantities, setBeadQuantities] = useState<Record<string, number>>(()=>
    prayerRecipes&&initialBeads&&/^[3-6]$/.test(initialBeads)?{[recipe.id]:Number(initialBeads)}:{});
  const prayerBeads = prayerRecipes?.flatMap(bead => beadQuantities[bead.id] > 0
    ? [{ recipe: bead, quantity: beadQuantities[bead.id] }] : []);
  const prayer = prayerBeads && planHelianaPrayerBeads(prayerBeads);
  const prayerPicker = prayerRecipes && <fieldset>
    <legend>Состав ожерелья молитвенных бус</legend>
    <p>{privateTable<string>("src/components/HelianaCatalogEnchantment.tsx#text@5da4a9045c8bb981")}</p>
    {prayerRecipes.map(bead => <label className="roll-field" key={bead.id}>{helianaDisplayName(bead)}
      <input type="number" min="0" max="6" step="1" value={beadQuantities[bead.id] ?? 0}
        onChange={event => {
          const quantity = Number(event.target.value);
          setBeadQuantities(previous => ({ ...previous, [bead.id]: quantity }));
        }}/>
    </label>)}
    {prayer && <p>Бусин: {prayer.beadCount} · розничная цена {prayer.retailGp} зм.</p>}
  </fieldset>;
  const [school, setSchool] = useState(() => linked?.scroll?.school??(Object.keys(helianaScrollSchools) as (keyof typeof helianaScrollSchools)[])
    .find(key => helianaScrollSchools[key] === initialScrollMaterial?.creatureType));
  const [materialId, setMaterialId] = useState(linked?.scroll?.materialId??initialScrollMaterial?.materialId ?? '');
  const [donorType, setDonorType] = useState<'celestial' | 'fiend' | 'humanoid' | undefined>(linked?.donor);
  const isRobe = recipe.id === 'robe-of-the-archmagi';
  const isCandle = recipe.id === 'candle-of-invocation';
  const scroll = school ? { school, materialId } : undefined;
  const [higherEssence, setHigherEssence] = useState<Parameters<typeof planHelianaCatalogEnchantment>[7]>();
  const {prefs:artisan,revision,current}=useTrades();
  const request=useLocation().state?.potionDiscount;
  const sending=useRef(false);
  const [approved,discount]=useState(''),[price,quote]=useState('');
  const [forgePotion, setForgePotion] = useState(!!linked?.forge);
  const scope=JSON.stringify([revision,recipe.id,variantIndex,higherEssence,selected?.id]);
  useEffect(()=>{
    if(!loading&&linked?.forge&&takeDiscount(request,artisan,recipe.id,revision,initialPlan))discount(scope);
    else discount(previous=>previous===scope?previous:'');
  },[loading,linked,request,artisan,recipe.id,revision,initialPlan,scope]);
  const [confirmOptionalMetatag, setConfirmOptionalMetatag] = useState(false);
  const basePlan = planHelianaCatalogEnchantment(recipe, variantIndex, materials, target, optionalTime, scroll, donorType);
  const higherOptions = !prayer && basePlan ? helianaHigherEssences(basePlan.essence) : [];
  const higherTier = higherOptions.find(tier => tier.essence === higherEssence);
  const plan: ReturnType<typeof planHelianaCatalogEnchantment> = prayer ?? (higherTier
    ? planHelianaCatalogEnchantment(recipe, variantIndex, materials, target, optionalTime, scroll, donorType, higherTier.essence)
    : basePlan);
  const donorPicker = (isRobe || isCandle) && <label className="roll-field">{isRobe ? 'Источник кожи' : 'Источник жира'}
    <select value={donorType ?? ''} onChange={event => {
      const value = event.target.value;
      setDonorType(value === 'celestial' || value === 'fiend' || (isRobe && value === 'humanoid') ? value : undefined);
    }}>
      <option value="">Выберите тип существа</option>
      <option value="celestial">Небожитель</option><option value="fiend">Исчадие</option>
      {isRobe && <option value="humanoid">Гуманоид</option>}
    </select>
  </label>;
  const scrollPicker = recipe.itemType === 'scroll' && <>
    <label className="roll-field">Школа заклинания
      <select name="scrollSchool" value={school ?? ''} onChange={event => {
        const value = event.target.value;
        setSchool(Object.hasOwn(helianaScrollSchools, value) ? value as keyof typeof helianaScrollSchools : undefined);
        setMaterialId('');
      }}>
        <option value="">Выберите школу</option>
        {Object.keys(helianaScrollSchools).map(name => <option key={name} value={name}>{helianaSchoolLabel(name)}</option>)}
      </select>
    </label>
    {school && <label className="roll-field">Компонент · {helianaCreatureTypeLabel(helianaScrollSchools[school])}
      <select name="scrollMaterial" value={materialId} onChange={event => setMaterialId(event.target.value)}>
        <option value="">Выберите компонент</option>
        {materials.filter(row => row.creatureType === helianaScrollSchools[school]).map(row =>
          <option key={row.materialId} value={row.materialId}>{helianaComponentLabel(row.name)}</option>)}
      </select>
    </label>}
  </>;
  const targetPicker = recipe.id === 'arrow-of-slaying' && <label className="roll-field">Тип цели
    <select value={target ?? ''} onChange={event => setTarget(
      event.target.value ? event.target.value as keyof typeof helianaSlayingArrowSources : undefined)}>
      <option value="">Выберите тип цели</option>
      {Object.keys(helianaSlayingArrowSources).map(type => <option key={type} value={type}>{helianaCreatureTypeLabel(type)}</option>)}
    </select>
  </label>;
  const timePicker = recipe.attunement === 'optional' && <label className="roll-field">Категория времени для необязательной настройки
    <select value={optionalTime ?? ''} onChange={event => {
      const value = event.target.value;
      setOptionalTime(value === 'attunement' || value === 'non-attunement' ? value : undefined);
    }}>
      <option value="">Решение мастера</option><option value="non-attunement">Без настройки</option>
      <option value="attunement">С настройкой</option>
    </select>
  </label>;
  if (!plan) return targetPicker ? <>{targetPicker}<p>{target ? 'Загрузите таблицу разделки с нужным компонентом.' :
    'Тип цели определяет компонент стрелы.'}</p></> : prayerPicker || donorPicker || scrollPicker || timePicker || null;
  const stock = selected?.entries.filter(line => line.ruleSetId === 'heliana' &&
    line.sourceBookId === 'heliana-en-v2' && line.unit === 'шт.' && line.quantity > 0) ?? [];
  const eligibleBaseIds = helianaCatalogBaseIds(recipe);
  const [baseId] = eligibleBaseIds;
  const matchesManufactured = helianaManufacturedBaseMatcher(recipe, selected?.history ?? []);
  const bases = stock.filter(line => (eligibleBaseIds.includes(line.materialId) || matchesManufactured(line)) && line.instance);
  const breathProtection = recipe.id === 'frost-brand' ? 'coldProtection' :
    recipe.id === 'necklace-of-fireballs' ? 'fireProtection' : undefined;
  const breathSacs = breathProtection ? stock.filter(line => line.materialId === 'heliana:dragon:breath-sac') : [];
  const ingredients = plan.ingredients.map(ingredient => ({
    ...ingredient,
    available: breathProtection && ingredient.materialId === 'heliana:dragon:breath-sac'
      ? breathSacs.reduce((sum, line) => sum + line.quantity, 0)
      : stock.find(line => line.materialId === ingredient.materialId && !line.instance)?.quantity ?? 0,
  }));
  const essence = stock.find(line => line.materialId === `heliana:essence:${plan.essence}` && !line.instance);
  const isPair = recipe.id === 'jaw-breakers';
  const fixedForgeOptions = helianaCatalogFixedForgingBases(recipe, forgeWeapons);
  const selectedForgeBase = fixedForgeOptions.find(row => row.materialId === forgeBaseId) ?? fixedForgeOptions[0];
  const customForgeBase = helianaCatalogCustomForgeBase(recipe, forgeBaseId || undefined, forgeWeapons);
  const forgingAmmunition = customForgeBase && 'batchQuantity' in customForgeBase && customForgeBase.batchQuantity === 20;
  const forgingBase = helianaCatalogForgingBase(recipe, selectedForgeBase?.materialId ?? customForgeBase?.materialId, forgeCost === '' ? undefined : Number(forgeCost), forgeWeapons);
  const permission=approval(artisan);
  const trained=recipe.itemType==='potion'&&forgePotion&&eligible(permission,1);
  const carried=trained?forgingBase?.tools.find(tool=>eligible(permission,1,potionTool(tool))):undefined;
  const chosenForgeTool=forgingBase?.tools.find(tool => tool === forgeTool)??carried??forgingBase?.tools[0];
  const kit=potionTool(chosenForgeTool??'');
  const canSave=trained&&!!kit&&artisan.held.includes(kit);
  const applying=canSave&&approved===scope;
  const gp=forgingBase?potionPrice(forgingBase.materialsGp,recipe.itemType,applying?permission:undefined,chosenForgeTool):undefined;
  const rawStock = forgePotion ? stock.filter(line => !line.instance && line.quantity > 0 &&
    /^heliana:refined:[a-z-]+-(cloth|ingots|timber)$/.test(line.materialId) && !/^heliana:refined:(mithral|adamantine)-/.test(line.materialId)) : [];
  const ready = (forgePotion ? !!forgingBase && rawStock.length > 0 : bases.length >= (isPair ? 2 : 1)) && ingredients.every(ingredient => ingredient.available >= ingredient.quantity) &&
    (plan.essence === 'none' || essence);
  const disabled = !selected || loading || saving || busy;
  const isBatch = helianaIsPlusAmmunition(recipe.id);

  const upgradeCharges = (['eye-of-the-tiger', 'claws-of-corruption', 'felinobelix'].includes(recipe.id)) ? plan?.fixedCharges : undefined;
  const upgradeWater = recipe.id === 'decanter-of-endless-water' ? plan?.dailyGallons : undefined;
  const upgradeRarity = recipe.variants[variantIndex]?.rarity;
  const upgradeArmour = recipe.id === 'breastplank' && (upgradeRarity === 'rare' || upgradeRarity === 'very rare')
    ? (upgradeRarity === 'rare' ? '1d12 кислоты, Quick Grip' : '1d12 кислоты, Quick Grip, Tongue Lash')
    : undefined;
  const upgradeProperties = upgradeArmour ? { text: upgradeArmour, page: 454 }
    : upgradePropertiesByVariant.get(`${recipe.id}:${upgradeRarity}`);
  const upgradeBases = !higherTier && (upgradeWater !== undefined || upgradeCharges !== undefined || upgradeProperties !== undefined)
    ? stock.filter(line => line.materialId === `heliana:enchanted:${recipe.id}` && line.instance &&
      !line.note?.includes(' · высшая эссенция, книжный вариант: ') &&
      recipe.variants.slice(0, variantIndex).some(variant => line.note?.startsWith(variant.rarity + ' · '))) : [];

  async function upgradeItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || disabled || !plan || (upgradeWater === undefined && upgradeCharges === undefined && upgradeProperties === undefined) || plan.essence === 'none') return;
    const data = new FormData(event.currentTarget);
    const operation = crypto.randomUUID();
    setBusy(true);
    setMessage('');
    try {
      if (await commit(state => confirmHelianaItemUpgrade(state, selected.id, operation, {
        recipeId: recipe.id, baseInstanceId: String(data.get('upgradeBase')),
        checkTotal: Number(data.get('upgradeCheck')), hoursWorked: Number(data.get('upgradeHours')),
      }, {
        dc: plan.dc, hours: plan.hours, rarity: recipe.variants[variantIndex].rarity,
        essenceId: `heliana:essence:${plan.essence}`, dailyGallons: upgradeWater, variantNote: upgradeProperties,
        ...(upgradeCharges !== undefined ? { charges: { maximum: upgradeCharges, remaining: Number(data.get('upgradeCharges')) } } : {}),
      }, new Date().toISOString()))) setMessage('Попытка повышения редкости записана в историю.');
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>, registerBase: boolean) {
    event.preventDefault();
    if (disabled || !selected || sending.current) return;
    sending.current=true;
    const form = event.currentTarget;
    const data = new FormData(form);
    const operation = crypto.randomUUID();
    const campaignId = selected.id;
    setBusy(true);
    setMessage('');
    try {
      const name = String(data.get('baseName') ?? '').trim();
      if (registerBase && (!name || !data.has('approved'))) return;
      const potionTool = forgingBase?.tools.find(tool => tool === data.get('potionTool'));
      if (!registerBase && (!ready || (forgePotion ? !potionTool || !data.has('approvedPotionStock') : !data.has('spellcaster')))) return;
      const chosen = data.getAll('base').map(String);
      const secondBase = String(data.get('secondBase') ?? '');
      if (!registerBase && isPair && secondBase === chosen[0]) {
        setMessage('Выберите два разных экземпляра оружия.');
        return;
      }
      const saved = await commit(state => registerBase
        ? updateLine(state, campaignId, {
          materialId: baseId, materialName: name, ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
          unit: 'шт.', quantity: 1, instance: { id: operation, charges: 0 },
        })
        : confirmHelianaCatalogEnchantment(state, campaignId, operation, recipe, materials, {
          confirmManufacturedBase: data.has('confirmManufacturedBase'),
          variantIndex, target, optionalAttunementTime: optionalTime, higherEssence: higherTier?.essence,
          baseInstanceId: chosen[0] ?? '', hoursWorked: Number(data.get('hours')),
          ...(forgePotion && potionTool ? { consumableForging: { artisan:applying?approval(current()):undefined,tool: potionTool, manufacturingTotal: Number(data.get('manufacturingTotal')),
            materialId: String(data.get('potionStock')), cpPerUnit: Number(data.get('stockPrice')), units: Number(data.get('stockUnits')),
            knowsSpell: data.has('forgeKnownSpell'),
            ...(forgingAmmunition ? { ammunitionName: String(data.get('ammunitionName') ?? ''), ammunitionQuantity: isBatch ? Number(data.get('ammunitionQuantity')) : 1 } : {}), useDifficultMaterialsRule: difficultMaterial, baseMaterialId: selectedForgeBase?.materialId ?? customForgeBase?.materialId, baseCostGp: customForgeBase ? Number(forgeCost) : undefined, gmApprovedBase: data.has('gmForgeBase'), hasForgeAndAnvil: data.has('forgeAndAnvil') } } : {}),
          ...(isPair ? { secondBaseInstanceId: secondBase } : {}),
          ...(isBatch ? { ammunition: { d4Roll: Number(data.get('d4')), extraBaseInstanceIds: chosen.slice(1) } } : {}),
          checkTotal: Number(data.get('check')),
          omitOptionalMetatag: data.has('omitMetatag'),
          confirmOptionalMetatag: data.has('confirmOptionalMetatag'),
          ...(breathProtection ? { breathSacInstanceId: String(data.get('breathSac') ?? '') || undefined } : {}),
          ...(plan?.maxBeads !== undefined ? { necklaceBeads: Number(data.get('necklaceBeads')) } : {}),
          ...(prayerBeads ? { prayerBeads } : {}),
          ...(prayer ? { confirmPrayerReagentPerBead: data.has('prayerReagentPerBead') } : {}),
          confirmedRecommendedMetatag: data.has('confirmMetatag'),
          ...(data.get('chargeRoll') ? { initialChargeRoll: Number(data.get('chargeRoll')) } : {}),
          ...(recipe.id === 'felines-fury' ? { felineGemRolls: data.getAll('felineGem').map(value => Number(value)) } : {}),
          ...(scroll ? { scroll: { ...scroll, spellName: String(data.get('spellName') ?? '') } } : {}),
          ...(isCandle && (donorType === 'celestial' || donorType === 'fiend') ? { candle: { type: donorType, alignment: String(data.get('candleAlignment') ?? ''),
            donor: String(data.get('candleDonor') ?? '') } } : {}),
          ...(isRobe ? { robeDonorType: donorType } : {}),
        }, new Date().toISOString(), forgeWeapons));
      if (saved) {
        form.reset();
        if (!registerBase) {setConfirmOptionalMetatag(false);discount('');quote('')}
        setMessage(registerBase ? 'Основа записана в запасах.' : 'Результат записан в историю.');
      }
    } finally { sending.current=false;setBusy(false); }
  }

  return <details ref={panel} style={{scrollMarginTop:'5rem'}} open={initialPlan||initialBeads&&prayerRecipes||example==='potion'&&recipe.id==='potion-of-healing'?true:undefined}>
    <summary>{forgePotion?'Изготовление основы и зачарование':'Зачаровать имеющуюся основу'}</summary>
    {(plan.huntPdfPage || plan.baseHint || plan.baseSource2014) && <p>
      {plan.huntPdfPage && `Особый компонент охоты. `}
      {plan.baseHint && `Допустимая основа: ${plan.baseHint}.`}
      {plan.baseSource2014 && <> <a href="https://www.dndbeyond.com/sources/dnd/basic-rules-2014/magic-items">Карточки предметов D&D 2014</a></>}
    </p>}
    {targetPicker}
    {timePicker}
    {scrollPicker}
    {prayerPicker}
    {donorPicker}
    {plan.robeAlignment && <p>Мировоззрение владельца · {plan.robeAlignment}</p>}
    {scroll && <Link to={`/harvest?${new URLSearchParams({
      helianaType: helianaScrollSchools[scroll.school], helianaComponent: plan.ingredients[0].name,
    })}`}>Таблица разделки выбранного компонента</Link>}
    {initialPlan&&!linked&&<p role="alert">Вариант из ссылки не найден. Проверьте выбор вручную.</p>}
    {!selected && <p>Для списания материалов и записи результата выберите кампанию.</p>}
    {!prayer && <label className="roll-field">Вариант<select value={variantIndex} onChange={event => { setVariant(Number(event.target.value)); setHigherEssence(undefined); }}>
      {recipe.variants.map((variant, index) => <option key={index} value={index}
        disabled={!planHelianaCatalogEnchantment(recipe, index, materials, target, optionalTime, scroll, donorType)}>{helianaRarityLabel(variant.rarity)}</option>)}
    </select></label>}
    {!!higherOptions.length && <label className="roll-field">Более редкая эссенция
      <select name="higherEssence" value={higherTier?.essence ?? ''} onChange={event => setHigherEssence(higherOptions.find(tier => tier.essence === event.target.value)?.essence)}>
        <option value="">Эссенция книжного варианта</option>
        {higherOptions.map(tier => <option key={tier.essence} value={tier.essence}>{helianaEssenceLabel(tier.essence)} · {helianaRarityLabel(tier.rarity)}</option>)}
      </select>
    </label>}
    {higherTier && <p>Редкость результата: {helianaRarityLabel(higherTier.rarity)}. Изменения свойств определяет мастер.</p>}
    <p>Зачарование · СЛ {plan.dc} ({helianaCheckLabel(plan.skill)}) · {plan.hours.toLocaleString('ru-RU')} ч</p>
    {forgePotion&&forgingBase&&<p>Изготовление основы · СЛ {forgingBase.dc+(difficultMaterial?5:0)} · {forgingBase.hours.toLocaleString('ru-RU')} ч. <strong>Всего {Math.max(plan.hours,forgingBase.hours).toLocaleString('ru-RU')} ч</strong> при одновременной работе.</p>}
    <p>{ingredients.map(ingredient =>
      `${helianaComponentLabel(ingredient.name)}: ${ingredient.available} / ${ingredient.quantity}`).join(' · ')}
      {plan.essence !== 'none' ? ` · ${helianaEssenceLabel(plan.essence)}: ${essence?.quantity ?? 0} / 1` : ''}.</p>
    {plan.fixedCharges !== undefined && <p>Начальные заряды готового предмета: {plan.fixedCharges}</p>}
    {recipe.attunement === 'required-spellcaster' && <p>Готовый предмет требует настройки заклинателем.</p>}
    {recipe.attunement === 'required+' && <p>У готового предмета есть особые требования к настройке. См. карточку предмета.</p>}
    {!!upgradeBases.length && <form onSubmit={upgradeItem}>
      {upgradeProperties && <p>{upgradeProperties.text}</p>}
      <label className="roll-field">Готовый предмет для повышения редкости
        <select name="upgradeBase" required>{upgradeBases.map(base =>
          <option key={base.instance!.id} value={base.instance!.id}>{base.materialName} · {base.note}</option>)}</select>
      </label>
      <label className="roll-field">Отработано часов<input name="upgradeHours" type="number" min={plan.hours} required/></label>
      <label className="roll-field">Итог проверки ({helianaCheckLabel(plan.skill)})<input name="upgradeCheck" type="number" required/></label>
      <label><input type="checkbox" required/> Использована заклинательная характеристика</label>
      {upgradeCharges !== undefined && <label className="roll-field">Остаток зарядов после успеха по решению мастера
        <input name="upgradeCharges" type="number" min="0" max={upgradeCharges} required/>
      </label>}
      <button disabled={disabled || !essence}>Повысить редкость</button>
    </form>}
    {!forgePotion&&<details><summary>Записать имеющуюся основу в запасы</summary><form onSubmit={event => void submit(event, true)}>
      <label className="roll-field">Название имеющейся основы<input name="baseName" required/></label>
      <label><input type="checkbox" name="approved" required/> Мастер подтвердил основу для этого рецепта</label>
      <button disabled={disabled}>Записать основу</button>
    </form></details>}
    <form key={scope} onSubmit={event => void submit(event, false)}>
      {(forgingBase || customForgeBase) && <label><input type="checkbox" checked={forgePotion} onChange={event => {discount('');setForgePotion(event.target.checked)}}/> Изготовить и зачаровать одновременно</label>}
      {recipe.id === 'jaw-breakers' && <p>{privateTable<string>("src/components/HelianaCatalogEnchantment.tsx#text@85dcbf5ebccab0c3")}</p>}
      {forgePotion && recipe.itemType === 'weapon (any polearm)' && <p>{privateTable<string>("src/components/HelianaCatalogEnchantment.tsx#text@4eb78b20198c1aa2")}</p>}
      {recipe.itemType.startsWith('weapon (') && !forgeWeapons.length && <p>{privateTable<string>("src/components/HelianaCatalogEnchantment.tsx#text@d3a57fff7b6c6c85")}</p>}
      {forgePotion && recipe.id === 'breastplank' && <label className="roll-field">Форма деревянной основы<select value={customForgeBase?.materialId} onChange={event => setForgeBaseId(event.target.value)}>
        <option value="heliana:base:mundane-breastplank-breastplate">Кираса</option><option value="heliana:base:mundane-breastplank-half-plate">Полулаты</option><option value="heliana:base:mundane-breastplank-plate">Латы</option>
      </select></label>}
      {forgePotion && recipe.itemType === 'weapon (any tommybow)' && <label className="roll-field">Модель и ёмкость томми-арбалета<select value={customForgeBase?.materialId} onChange={event => setForgeBaseId(event.target.value)}>
        {(['light', 'hand', 'heavy'] as const).flatMap(model => Array.from({ length: 6 }, (_, index) => <option key={`${model}-${index}`} value={`heliana:base:mundane-tommybow-${model}-reload-${index + 1}`}>{({ light: 'Лёгкий', hand: 'Ручной', heavy: 'Тяжёлый' })[model]} · ёмкость {index + 1}</option>))}
      </select></label>}
      {forgePotion && recipe.itemType === 'rod, staff, or wand' && <label className="roll-field">Вид основы<select value={customForgeBase?.materialId} onChange={event => setForgeBaseId(event.target.value)}>
        <option value="heliana:base:mundane-rod">Жезл</option><option value="heliana:base:mundane-staff">Посох</option><option value="heliana:base:mundane-wand">Палочка</option>
      </select></label>}
      {forgePotion && forgingAmmunition && <>
        <p>{privateTable<string>("src/components/HelianaCatalogEnchantment.tsx#text@b092c6dfaa597069")}</p>
        <label className="roll-field">Вид боеприпаса (например, стрела или болт)<input name="ammunitionName" required/></label>
        {isBatch ? <label className="roll-field">Сколько зачаровать из 20 (не больше результата d4 + 2)<input name="ammunitionQuantity" type="number" min="1" max="6" step="1" defaultValue="1" required/></label> : <p>Этот рецепт зачаровывает одну стрелу; 19 обычных заготовок останутся.</p>}
      </>}
      {forgePotion && customForgeBase && <>
        <p>{customForgeBase.name} · СЛ {customForgeBase.dc} · {customForgeBase.hours} ч</p>
        <label className="roll-field">Стоимость сырья основы по решению мастера (зм)<input type="number" min="0.01" step="0.01" required value={forgeCost} onChange={event => setForgeCost(event.target.value)}/></label>
        <label><input type="checkbox" name="gmForgeBase" required/> Мастер подтвердил стоимость, подходящий инструмент и необходимое оборудование</label>
      </>}
      {forgePotion && !forgingBase && <p>Укажите подтверждённую мастером стоимость основы.</p>}
      {forgePotion && forgingBase ? <>
        {selectedForgeBase && <>
          <label className="roll-field">Основа<select value={selectedForgeBase.materialId} onChange={event => setForgeBaseId(event.target.value)}>
            {fixedForgeOptions.map(row => <option key={row.materialId} value={row.materialId}>{row.name} · {row.materialsGp} зм · СЛ {row.dc} · {row.hours} ч</option>)}
          </select></label>
          {chosenForgeTool === 'smith' && <label><input type="checkbox" name="forgeAndAnvil" required/> Есть кузница и наковальня</label>}
        </>}
        <label className="roll-field">Инструмент<select name="potionTool" required value={chosenForgeTool} onChange={event => {discount('');setForgeTool(event.target.value)}}>
          {forgingBase.tools.map(tool => <option key={tool} value={tool}>{helianaToolLabel(tool)} · {helianaToolAbilities[tool].map(helianaAbilityLabel).join(', ')}</option>)}
        </select></label>
        <label className="roll-field">Сырьё основы<select name="potionStock" required onChange={()=>quote('')}>
          {rawStock.map(line => <option key={line.materialId} value={line.materialId}>{helianaRawMaterialLabel(line.materialId, line.materialName)} · {line.quantity} шт.</option>)}
        </select></label>
        <label className="roll-field">Цена единицы (мм)<input name="stockPrice" type="number" min="1" required value={price} onChange={e=>quote(e.target.value)}/></label>
        {trained&&!canSave&&<Link className="text-link" to="/profile">Для скидки отметьте выбранный инструмент при себе</Link>}
        {canSave&&<div className="trade-note"><strong>Ваш персонаж может применить специализацию</strong>
         <p>Мастер зельеварения · M4C9. Обычное сырьё основы · {benefitSummary(forgingBase.materialsGp,potionPrice(forgingBase.materialsGp,'potion',permission,chosenForgeTool),'зм')}. Проверки, время и особые компоненты без изменений.</p>
         <button type="button" className="quiet-button" aria-pressed={applying} disabled={saving||busy} onClick={()=>discount(applying?'':scope)}>{applying?'Отменить скидку':'Применить скидку'}</button></div>}
        <label className="roll-field">Количество сырья<input name="stockUnits" key={price+':'+gp} defaultValue={+price>0&&gp?Math.round(gp*100)/+price:''} type="number" min="0" step="any" required/></label>
        <label><input type="checkbox" name="approvedPotionStock" key={String(gp)+':'+price+':'+chosenForgeTool} required/> Есть инструмент. Мастер подтвердил {applying?'скидку и ':''}сырьё на {gp?.toLocaleString('ru-RU')} зм</label>
        <label><input type="checkbox" checked={difficultMaterial} onChange={event => setDifficultMaterial(event.target.checked)}/> Мастер применяет необязательное правило сложных материалов: СЛ изготовления +5</label>
        <label className="roll-field">Итог изготовления основы · СЛ {forgingBase.dc + (difficultMaterial ? 5 : 0)}<input name="manufacturingTotal" type="number" required/></label>
      </> : <label className="roll-field">{isBatch ? 'Основы для партии' : isPair ? 'Первый экземпляр оружия' : 'Экземпляр основы'}
        <select name="base" required multiple={isBatch}>
        {bases.map((base,index) => <option key={base.instance!.id} value={base.instance!.id}>{base.materialName} · экземпляр {index+1}</option>)}
      </select></label>}
      {bases.some(matchesManufactured) &&
        <label><input name="confirmManufacturedBase" type="checkbox"/> Мастер подтверждает, что выбранное изготовленное изделие подходит для рецепта</label>}
      {isPair && <label className="roll-field">Второй экземпляр оружия
        <select name="secondBase" required defaultValue="">
          <option value="">Выберите оружие</option>
          {bases.map((base,index) => <option key={base.instance!.id} value={base.instance!.id}>{base.materialName} · экземпляр {index+1}</option>)}
        </select>
      </label>}
      {isBatch && <label className="roll-field">Результат d4 · до d4 + 2 боеприпасов
        <input name="d4" type="number" min="1" max="4" step="1" required/>
      </label>}
      {!forgePotion && <label><input type="checkbox" name="spellcaster" required/> Использована заклинательная характеристика</label>}
      {forgePotion && <p>Обе проверки используют характеристику выбранного инструмента.</p>}
      {prayer && <label><input type="checkbox" name="prayerReagentPerBead" required/>
        Мастер подтверждает расход одного мешочка зубов на бусину
      </label>}
      {scroll && <label className="roll-field">Заклинание выбранной школы и уровня<input name="spellName" required onChange={event => setSpellTerm(event.target.value)}/></label>}
      {scroll && dndsu2014Spell(spellTerm) && <p><a href={dndsu2014Spell(spellTerm)!.url}>{dndsu2014Spell(spellTerm)!.name} · {dndsu2014Spell(spellTerm)!.englishName}</a></p>}
      {scroll && forgePotion && <label><input name="forgeKnownSpell" type="checkbox" required/> Изготовитель знает заклинание</label>}
      {isCandle && <fieldset>
        <legend>Донор списываемого жира</legend>
        <label className="roll-field">Существо<input name="candleDonor" required/></label>
        <label className="roll-field">Мировоззрение донора<select name="candleAlignment" required defaultValue="">
          <option value="">Подтвердите мировоззрение</option>
          {helianaCandleAlignments.map(alignment => <option key={alignment}>{alignment}</option>)}
        </select></label>
      </fieldset>}
      {breathProtection && <label className="roll-field">Мешочек дыхания дракона
        <select name="breathSac">
          {breathSacs.map(line => <option key={line.instance?.id ?? 'bulk'} value={line.instance?.id ?? ''}>
            {line.instance?.helianaBreathSac?.creature ?? 'Неустановленный донор'} · {line.instance?.helianaBreathSac?.[breathProtection] ?? 'unknown'}
          </option>)}
        </select>
      </label>}
      {recipe.optionalMetatag && !plan.huntPdfPage && !plan.requiredProvenance && <>
        {!breathProtection && <label><input type="checkbox" name="confirmOptionalMetatag" checked={confirmOptionalMetatag}
          onChange={event => setConfirmOptionalMetatag(event.target.checked)}/> Мастер подтвердил метатег компонента ({helianaMetatagLabel(recipe.optionalMetatag)}). Введите итог проверки с учётом решения мастера о преимуществе.</label>}
        <label><input type="checkbox" name="omitMetatag" disabled={confirmOptionalMetatag && !breathProtection}
          required={!breathProtection && !confirmOptionalMetatag}/> Мастер разрешил изготовление без правила метатегов ({helianaMetatagLabel(recipe.optionalMetatag)})</label>
      </>}
      {(plan.requiredProvenance || recipe.recommendedMetatag) && !plan.huntPdfPage && <label>
        <input type="checkbox" name="confirmMetatag" required/> Мастер сверил происхождение списываемого компонента ({helianaMetatagLabel(plan.requiredProvenance ?? recipe.recommendedMetatag ?? '')})
      </label>}
      <label className="roll-field">Отработано часов<input name="hours" type="number" min={forgePotion ? Math.max(plan.hours, forgingBase?.hours ?? 0) : plan.hours} step="any" required/></label>
      <label className="roll-field">Итог проверки<input name="check" type="number" required/></label>
      {plan.maxBeads !== undefined && <label className="roll-field">Бусин на основе · до {plan.maxBeads} за одну эссенцию
        <input name="necklaceBeads" type="number" min="1" max={plan.maxBeads} step="1" required/>
      </label>}
      {plan.initialCharges && <label className="roll-field">
        Бросок d{plan.initialCharges.sides} при создании предмета · заряды {plan.initialCharges.formula}
        <input name="chargeRoll" type="number" min="1" max={plan.initialCharges.sides} step="1"/>
      </label>}
      {recipe.id === 'felines-fury' && <fieldset>
        <legend>Пять бросков d4 для пар камней</legend>
        <p>Введите броски при успешном изготовлении. Порядок соответствует пяти дугам томмибоу.</p>
        {[1, 2, 3, 4, 5].map(bow => <label className="roll-field" key={bow}>Дуга {bow}
          <input name="felineGem" type="number" min="1" max="4" step="1"/>
        </label>)}
      </fieldset>}
      <button className="primary" disabled={disabled || !ready}>Подтвердить зачарование</button>
    </form>
    {message && <p role="status">{message}</p>}
  </details>;
}
