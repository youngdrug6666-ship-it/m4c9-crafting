import {availableHelianaWeaponText as loadHelianaWeaponText,availableHelianaGatheringText as loadHelianaGatheringText} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import {saveHelianaWeaponText} from '../private/helianaWeaponCatalog';
import { helianaArmourManufacturing, helianaConsumableBases, helianaCustomManufacturing, helianaManufacturingCategories, type HelianaCustomManufacturing, type HelianaConsumableBase, helianaTommybowModel, helianaTommybowPurchaseGp, helianaToolAbilities, helianaWeaponAvailable, parseHelianaWeaponTable, type HelianaManufacturingTool, type HelianaWeaponRow } from '../rulesets/helianaManufacturing';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { lineKey, updateLine } from '../features/engine';
import { confirmHelianaSteelLongsword, helianaAlloyStock, helianaSmithArmour, helianaSteelIngots,
  type HelianaLongswordAlloy, type HelianaArmour, helianaOrdinaryArmour, helianaArmourName } from '../rulesets/helianaManufacturingInventory';
import { useWorkspace } from '../storage/WorkspaceProvider';
import { confirmHelianaFlameTongue } from '../rulesets/helianaFlameTongueInventory';
import { helianaWeaponLabel, helianaRawMaterialLabel, helianaAbilityLabel, helianaToolLabel } from '../data/helianaLabels';
import {confirmHelianaAlloyGathering,confirmHelianaGathering,confirmHelianaRefinement,helianaGatheringStock,helianaAlloyGatheringUnits,helianaAlloyTerrainDc,helianaGatheringTerms,parseHelianaGatheringTable,saveHelianaGatheringText} from '../rulesets/helianaMundaneGathering';

export default function HelianaWorkshop({manageSources = false}: {manageSources?: boolean} = {}) {
  const [params] = useSearchParams();
  const requestedResource = params.get('helianaResource');
  const requestedAlloy = params.get('helianaAlloy');
  const alloyFromLink = requestedAlloy === 'mithral' || requestedAlloy === 'adamantine' ? requestedAlloy : undefined;
  const { selected, commit, saving, loading } = useWorkspace();
  const [pending, setPending] = useState(false);
  const [forgeFlameTongue, setForgeFlameTongue] = useState(false);
  const [notice, setNotice] = useState('');
  const [alloy, setAlloy] = useState<HelianaLongswordAlloy>();
  const [armour, setArmour] = useState<HelianaArmour>();
  const [weapons, setWeapons] = useState<HelianaWeaponRow[]>([]);
  const [reload, setReload] = useState(1);
  const [materialCp, setMaterialCp] = useState<number>();
  const [weaponId, setWeaponId] = useState('');
  const [tool, setTool] = useState<HelianaManufacturingTool>();
  const [baseType, setBaseType] = useState<HelianaConsumableBase | HelianaCustomManufacturing>();
  useEffect(() => {
    if (!alloyFromLink) return;
    setAlloy(alloyFromLink);
    setArmour(undefined);
    setDifficult(false);
  }, [alloyFromLink]);
  const manufacturingType = !alloy && !armour ? baseType : undefined;
  const consumableType = manufacturingType && Object.hasOwn(helianaConsumableBases, manufacturingType)
    ? manufacturingType as HelianaConsumableBase : undefined;
  const customType = manufacturingType && !consumableType ? manufacturingType as HelianaCustomManufacturing : undefined;
  const consumable = consumableType && helianaConsumableBases[consumableType];
  const customRule = customType && helianaManufacturingCategories[customType];
  const weapon = alloy || armour || manufacturingType ? undefined : weapons.find(row => row.id === weaponId);
  const tommybow = weapon && helianaTommybowModel(weapon.id);
  const [stockId, setStockId] = useState('');
  const [stockUnits, setStockUnits] = useState(1);
  const [difficult, setDifficult] = useState(false);
  const [terrain, setTerrain] = useState<keyof typeof helianaAlloyTerrainDc>('mountain');
  const [gatheringRows, setGatheringRows] = useState<ReturnType<typeof parseHelianaGatheringTable>>([]);
  const [gatheringName, setGatheringName] = useState('');
  const gatheringRow = gatheringRows.find(row => row.name === gatheringName);
  const gatheringTerms = gatheringRow && helianaGatheringTerms(gatheringRow, terrain);
  const rawStock = gatheringRow
    ? selected?.entries.find(entry => lineKey(entry) === lineKey(helianaGatheringStock(gatheringRow).raw))?.quantity ?? 0
    : 0;
  useEffect(() => {
    let active = true;
    loadHelianaGatheringText().then(text => {
      if (text && active) {
        const rows = parseHelianaGatheringTable(text);
        setGatheringRows(rows);
        setGatheringName(current => current || rows[0]?.name || '');
      }
    }).catch(error => { if (active) setNotice(String(error)); });
    loadHelianaWeaponText().then(text => {
      if (text && active) setWeapons(parseHelianaWeaponTable(text));
    }).catch(error => { if (active) setNotice(String(error)); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const match = gatheringRows.find(row => row.name === requestedResource);
    if (match) setGatheringName(match.name);
  }, [requestedResource, gatheringRows]);
  const key = lineKey(helianaSteelIngots);
  const stock = selected?.entries.find(entry => lineKey(entry) === key)?.quantity ?? 0;
  const refinedStock = alloy ? helianaAlloyStock(alloy) : undefined;
  const alloyUnits = alloy ? helianaAlloyGatheringUnits[alloy] : undefined;
  const refinedQuantity = refinedStock ? selected?.entries.find(entry => lineKey(entry) === lineKey(refinedStock))?.quantity ?? 0 : 0;
  const armourRule = armour && helianaArmourManufacturing[armour];
  const availableTools: readonly HelianaManufacturingTool[] = weapon?.tools ?? (armourRule ? armourRule.tools : consumable ? consumable.tools : manufacturingType ? Object.keys(helianaToolAbilities) as HelianaManufacturingTool[] : ['smith']);
  const chosenTool = tool && availableTools.includes(tool) ? tool : availableTools[0];
  const base = consumable ? { ...consumable, gp: consumable.materialsGp, pounds: 0 } : customRule ? { ...customRule, gp: (materialCp ?? 0) / 100, pounds: 0 } : weapon ? { ...weapon, gp: (tommybow ? (materialCp ?? 0) / 100 : weapon.gp!), pounds: 0 } : armourRule ? { ...armourRule, gp: armourRule.materialsGp, pounds: alloy ? helianaSmithArmour[armour as keyof typeof helianaSmithArmour].pounds : 0 } : { gp: 5, pounds: 3, dc: 17, hours: 8 };
  const helianaStock = selected?.entries.filter(entry =>
    entry.ruleSetId === 'heliana' && entry.sourceBookId === 'heliana-en-v2' && entry.unit === 'шт.' && entry.quantity > 0) ?? [];
  const approvedOptions = gatheringRows.flatMap(row => {
    if (row.name === 'mithral' || row.name === 'adamantine') return [];
    const id = `heliana:refined:${row.name.replaceAll(' ', '-')}-${helianaGatheringTerms(row, terrain).product}`;
    const entry = helianaStock.find(candidate => candidate.materialId === id && !candidate.instance);
    return entry && row.refinedCp <= Math.round(base.gp * 100) ? [{ entry, cpPerUnit: row.refinedCp }] : [];
  });
  const approved = approvedOptions.find(({ entry }) => entry.materialId === stockId);
  const maxStockUnits = approved ? Math.min(Math.floor(approved.entry.quantity), Math.floor(Math.round(base.gp * 100) / approved.cpPerUnit)) : 0;
  const validStockUnits = !approved || Number.isSafeInteger(stockUnits) && stockUnits > 0 && stockUnits <= maxStockUnits;
  const remainingGp = approved && validStockUnits ? (Math.round(base.gp * 100) - stockUnits * approved.cpPerUnit) / 100 : base.gp;
  const bases = helianaStock.filter(entry => entry.materialId === 'heliana:base:steel-longsword' && entry.instance);
  const essences = (['potent', 'mythic', 'deific'] as const).filter(tier =>
    helianaStock.some(entry => entry.materialId === `heliana:essence:${tier}`));
  const sacs = helianaStock.filter(entry => entry.materialId === 'heliana:dragon:breath-sac');

  async function submit(event: FormEvent<HTMLFormElement>, action: 'stock' | 'alloy-stock' | 'craft' | 'gather' | 'gather-table' | 'refine') {
    event.preventDefault();
    if (!selected || saving || loading || pending) return;
    const data = new FormData(event.currentTarget);
    const id = selected.id;
    setPending(true);
    setNotice('');
    try {
      if (action === 'refine') {
        const operationId = crypto.randomUUID();
        if (gatheringRow && await commit(state => confirmHelianaRefinement(state, id, operationId, gatheringRow,
          Number(data.get('units')), data.has('machinery'), new Date().toISOString()))) {
          setNotice('Сырьё обработано. Расход и результат записаны.');
        }
        return;
      }
      if (action === 'gather' || action === 'gather-table') {
        const operationId = crypto.randomUUID();
        const site = String(data.get('site') ?? '');
        const attempt = { terrain, checkTotal: Number(data.get('check')),
          hasTool: data.has('pickaxe'), hasMachinery: data.has('smeltery'),
          find: data.has('natural20') ? { naturalRoll: 20, level: Number(data.get('findLevel')),
            name: String(data.get('findName') ?? '') } : undefined };
        const now = new Date().toISOString();
        if (action === 'gather-table' && gatheringRow &&
          await commit(state => confirmHelianaGathering(state, id, operationId, site, { ...attempt, row: gatheringRow }, now))) {
          setNotice('Добыча и результат проверки записаны.');
        }
        if (action === 'gather' && alloy &&
          await commit(state => confirmHelianaAlloyGathering(state, id, operationId, site, { ...attempt, alloy }, now))) {
          setNotice('Добыча и результат проверки записаны.');
        }
        return;
      }
      const item = action === 'alloy-stock' ? refinedStock : helianaSteelIngots;
      if (!item) return;
      const saved = action !== 'craft'
        ? await commit(state => updateLine(state, id, { ...item, quantity: Number(data.get('stock')) }))
        : await commit(state => confirmHelianaSteelLongsword(state, id, crypto.randomUUID(), {
          checkTotal: Number(data.get('check')), hasSmithTools: data.has('tools'),
          hasForgeAndAnvil: data.has('equipment'), hoursWorked: Number(data.get('hours')),
          approvedStock: approved ? { materialId: approved.entry.materialId, cpPerUnit: approved.cpPerUnit, units: stockUnits } : undefined,
          weapon, consumableBase: consumableType,
          custom: customType ? { category: customType, name: String(data.get('customName') ?? ''), materialCp: materialCp ?? 0 } : undefined, tommybow: tommybow && data.has('confirmTommybow') ? { reload, materialCp: materialCp ?? 0 } : undefined, tool: chosenTool, alloy, armour, useDifficultMaterialsRule: difficult, requireEquipment: data.has('requireEquipment'),
        }, new Date().toISOString()));
      if (saved) setNotice(action !== 'craft' ? 'Запас обновлён.' : 'Результат записан в историю кампании.');
    } finally { setPending(false); }
  }

  async function enchant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || saving || loading || pending) return;
    const data = new FormData(event.currentTarget);
    const essence = essences.find(tier => tier === data.get('essence'));
    const spellcastingAbility = (['intelligence', 'wisdom', 'charisma'] as const).find(ability => ability === data.get('ability'));
    if (!essence || (!forgeFlameTongue && !spellcastingAbility)) return;
    const operationId = crypto.randomUUID();
    setPending(true);
    setNotice('');
    try {
      const saved = await commit(state => confirmHelianaFlameTongue(state, selected.id, operationId, {
        baseInstanceId: String(data.get('base')), checkTotal: Number(data.get('check')),
        sacInstanceId: String(data.get('sac') ?? '') || undefined,
        hoursWorked: Number(data.get('hours')), essence, spellcastingAbility,
        forging: forgeFlameTongue ? { manufacturingTotal: Number(data.get('manufacturingCheck')), hasEquipment: data.has('forgeEquipment') } : undefined,
        metatagPolicy: data.has('requireTag') ? 'required' : 'off',
        confirmedSacTags: data.has('confirmedSource') ? ['dragon:fire-resistant'] : [],
      }, new Date().toISOString()));
      if (saved) setNotice('Зачарование записано в историю кампании.');
    } finally { setPending(false); }
  }

  if (manageSources) return <><section className="panel stack">
    <h2>Импорт таблиц</h2>
<label className="roll-field">Таблица сырья
        <input type="file" accept=".json,application/json" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          void file.text().then(saveHelianaGatheringText).then(rows => {
            setGatheringRows(rows);
            setGatheringName(rows[0].name);
            setNotice('');
          }).catch(error => setNotice(String(error)));
        }}/>
      </label>
<label className="roll-field">Приватная таблица оружия · PDF 110–111
        <input type="file" accept=".json" onChange={async event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          try {
            setWeapons(await saveHelianaWeaponText(await file.text()));
            setWeaponId('');
            setTool(undefined);
            setNotice('Приватная таблица оружия сохранена.');
          } catch (error) { setNotice(String(error)); }
        }}/>
      </label>
    <p>После импорта откройте бестиарий или мастерскую.</p>
  </section>{notice && <p role="status">{notice}</p>}</>;
  return <details className="panel" open={alloyFromLink || requestedResource || params.get('helianaRecipe')==='flame-tongue' ? true : undefined}>
    <summary>Heliana · изготовление</summary>
    <details open={requestedResource ? true : undefined}>
      <summary>Добыча волокон, руды и древесины · PDF 103–104</summary>
      {manageSources && <label className="roll-field">Таблица сырья
        <input type="file" accept=".json,application/json" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          void file.text().then(saveHelianaGatheringText).then(rows => {
            setGatheringRows(rows);
            setGatheringName(rows[0].name);
            setNotice('');
          }).catch(error => setNotice(String(error)));
        }}/>
      </label>}
      {!manageSources && !gatheringRows.length && <p>Таблица сырья недоступна. <Link to="/library">Открыть библиотеку</Link></p>}
      {gatheringRow && gatheringTerms && <form onSubmit={event => void submit(event, 'gather-table')}>
        <label className="roll-field">Сырьё<select value={gatheringName} onChange={event => setGatheringName(event.target.value)}>
          {gatheringRows.map(row => <option key={row.name} value={row.name}>{helianaRawMaterialLabel(helianaGatheringStock(row).raw.materialId, row.name)}</option>)}
        </select></label>
        <label className="roll-field">Местность<select value={terrain} onChange={event => setTerrain(event.target.value as typeof terrain)}>
          {Object.keys(helianaAlloyTerrainDc).map(name => <option key={name}>{name}</option>)}
        </select></label>
        <p>8 ч · СЛ {gatheringTerms.dc} · вес единицы {gatheringRow.rawLb} / {gatheringRow.refinedLb} фунта
          · цена {gatheringRow.refinedCp / 2} / {gatheringRow.refinedCp} мм (сырьё / продукт).</p>
        <label className="roll-field">Место добычи<input name="site" required/></label>
        <label><input name="pickaxe" type="checkbox" required/> Инструмент · {gatheringTerms.tool}</label>
        <label><input name="smeltery" type="checkbox"/> Оборудование · {gatheringTerms.machinery}</label>
        <label className="roll-field">Итог проверки<input name="check" type="number" step="1" required/></label>
        <details>
          <summary>Необязательная находка · PDF 103</summary>
          <label><input type="checkbox" name="natural20"/> Натуральная 20, мастер назначает находку</label>
          <label className="roll-field">Уровень персонажа<input name="findLevel" type="number" min="1" max="20"/></label>
          <label className="roll-field">Что найдено<input name="findName"/></label>
          <p>Стоимость — 10 зм за уровень персонажа.</p>
        </details>
        <button disabled={!selected || pending || saving || loading}>Записать добычу сырья</button>
      </form>}
      {gatheringRow && gatheringTerms && rawStock > 0 && <form onSubmit={event => void submit(event, 'refine')}>
        <label className="roll-field">Обработать ранее добытое сырьё · в запасе {rawStock}
          <input name="units" type="number" min="1" max={rawStock} step="1" required/>
        </label>
        <label><input name="machinery" type="checkbox" required/> Есть оборудование · {gatheringTerms.machinery}</label>
        <button disabled={pending || saving || loading}>Записать обработку</button>
      </form>}
    </details>
    <h2>Кузнечное производство</h2>
    <p>Запас стальных слитков в выбранной кампании: {stock} зм.</p>
    {!selected ? <p>Выберите кампанию.</p> : <>
      <form onSubmit={event => void submit(event, 'stock')}>
        <label className="roll-field">Внести фактический запас слитков (зм)
          <input name="stock" type="number" min="0" step="0.01" required/>
        </label>
        <button disabled={pending || saving || loading}>Сохранить запас</button>
      </form>
      <h2>Язык пламени</h2>
      <p>{privateTable<string>("src/components/HelianaWorkshop.tsx#text@e1b2b946b21141d9")}</p>
      <p>Мечей: {bases.length} · мешочков: {sacs.reduce((sum, sac) => sum + sac.quantity, 0)} · доступные эссенции: {essences.join(', ') || '—'}.</p>
      <form onSubmit={event => void enchant(event)}>
        <label><input type="checkbox" checked={forgeFlameTongue} onChange={event => setForgeFlameTongue(event.target.checked)}/> Ковать и зачаровывать одновременно · PDF 113</label>
        {forgeFlameTongue ? <>
          <p>Нужно 5 зм стальных слитков. Проверки идут параллельно. Обе используют Силу.</p>
          <label><input name="forgeEquipment" type="checkbox" required/> Есть кузнечные инструменты, горн и наковальня</label>
          <label className="roll-field">Итог Силы (кузнечные инструменты), СЛ 17<input type="number" name="manufacturingCheck" required/></label>
        </> : <label className="roll-field">Экземпляр меча<select name="base" required>
          {bases.map(base => <option key={base.instance!.id} value={base.instance!.id}>{base.materialName} · {base.instance!.id.slice(0, 8)}</option>)}
        </select></label>}
        <label className="roll-field">Мешочек дыхания<select name="sac">
          {sacs.map(sac => <option key={lineKey(sac)} value={sac.instance?.id ?? ''}>
            {sac.instance?.helianaBreathSac?.creature ?? 'Старый запас без происхождения'}
            {sac.instance?.helianaBreathSac ? ` · ${sac.instance.helianaBreathSac.fireProtection}` : ''}
          </option>)}
        </select></label>
        <label className="roll-field">Эссенция<select name="essence" required>
          {essences.map(tier => <option key={tier} value={tier}>
            {tier} · {tier === 'potent' ? 'СЛ 21 · 320 ч' : tier === 'mythic' ? 'СЛ 25 · 1 280 ч' : 'СЛ 30 · 200 000 ч'}
          </option>)}
        </select></label>
        {!forgeFlameTongue && <label className="roll-field">Характеристика заклинаний<select name="ability" required>
          <option value="intelligence">Интеллект</option><option value="wisdom">Мудрость</option><option value="charisma">Харизма</option>
        </select></label>}
        <label><input name="requireTag" type="checkbox"/> Требовать метатег по решению мастера</label>
        <label><input name="confirmedSource" type="checkbox"/> Мастер подтвердил происхождение мешочка из старого запаса</label>
        <label className="roll-field">Отработано часов<input type="number" name="hours" min="320" required/></label>
        <label className="roll-field">{forgeFlameTongue ? 'Итог Силы (Выживание)' : 'Итог зачарования'}<input type="number" name="check" required/></label>
        <button className="primary" disabled={pending || saving || loading || (!forgeFlameTongue && !bases.length) || !sacs.length || !essences.length}>Подтвердить зачарование</button>
      </form>
      {manageSources && <label className="roll-field">Приватная таблица оружия · PDF 110–111
        <input type="file" accept=".json" onChange={async event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          try {
            setWeapons(await saveHelianaWeaponText(await file.text()));
            setWeaponId('');
            setTool(undefined);
            setNotice('Приватная таблица оружия сохранена.');
          } catch (error) { setNotice(String(error)); }
        }}/>
      </label>}
      <label className="roll-field">Материал изделия
        <select value={alloy ?? ''} onChange={event => {
          const value = event.target.value;
          setAlloy(value === 'mithral' || value === 'adamantine' ? value : undefined);
          if (value && armour && !Object.hasOwn(helianaSmithArmour, armour)) setArmour(undefined);
          setDifficult(false);
        }}>
          <option value="">Сталь</option><option value="mithral">Мифриловый сплав</option>
          <option value="adamantine">Адамантиновый сплав</option>
        </select>
      </label>
        <label className="roll-field">Основа
          <select value={armour ?? ''} onChange={event => {
            const value = event.target.value;
            setArmour(Object.hasOwn(helianaOrdinaryArmour, value) ? value as HelianaArmour : undefined);
          }}>
            <option value="">Длинный меч</option>
            {(Object.keys(alloy ? helianaSmithArmour : helianaOrdinaryArmour) as HelianaArmour[]).map(id => <option value={id} key={id}>{helianaArmourName(id)}</option>)}
          </select>
        </label>
      {!alloy && !armour && <label className="roll-field">Назначение основы
        <select value={baseType ?? ''} onChange={event => {
          const id = event.target.value as NonNullable<typeof baseType>;
          const rule = Object.hasOwn(helianaConsumableBases, id) ? helianaConsumableBases[id as HelianaConsumableBase]
            : helianaCustomManufacturing[id as HelianaCustomManufacturing];
          setMaterialCp(undefined);
          setBaseType(rule ? id : undefined);
          setTool(rule?.suggestedTool);
        }}>
          <option value="">Оружие</option>
          {Object.entries({ ...helianaConsumableBases, ...helianaCustomManufacturing }).map(([id, row]) => <option key={id} value={id}>{row.name}</option>)}
        </select>
      </label>}
      {!alloy && !armour && !manufacturingType && weapons.length > 0 && <label className="roll-field">Оружие
        <select value={weaponId} onChange={event => {
          const id = event.target.value;
          setWeaponId(id);
          setMaterialCp(undefined);
          setTool(weapons.find(row => row.id === id)?.tools[0]);
        }}>
          <option value="">Длинный меч</option>
          {weapons.filter(row => helianaWeaponAvailable(row) || (row.gp === null && helianaTommybowModel(row.id))).map(row => <option key={row.id} value={row.id}>{helianaWeaponLabel(row.id, row.name)}</option>)}
        </select>
      </label>}
      {weapon && <p>PDF {weapon.pdf} · {base.gp} зм сырья · {base.hours} ч · СЛ {base.dc}.</p>}
      {!weapon && !alloy && <p>PDF {manufacturingType ? '107, 109' : armour ? '109' : '107, 116'} · {base.gp} зм сырья · {base.hours} ч · СЛ {base.dc}.</p>}
      {refinedStock && <>
        <p>PDF {armour ? '109, ' : ''}126 · {base.gp} зм обычного сырья и {base.pounds} очищенных слитков ·
          {selected ? 'в запасе '+refinedQuantity+' шт.' : 'запас кампании не выбран'} · {base.hours} ч · обычный предмет</p>
        {selected && refinedQuantity < base.pounds && <div className="action-row">
          <span>Не хватает слитков: {base.pounds-refinedQuantity} шт.</span>
          <Link className="text-link" to={'/materials?entry='+encodeURIComponent(refinedStock.materialId)}>Где получить</Link>
          <Link className="text-link" to={'/trade?'+new URLSearchParams({
            material:refinedStock.materialId, quantity:String(base.pounds-refinedQuantity),
          })}>Купить недостающие слитки</Link>
        </div>}
        <form key={alloy} onSubmit={event => void submit(event, 'alloy-stock')}>
          <label className="roll-field">Фактический запас очищенных слитков
            <input name="stock" type="number" min="0" step="1" required/>
          </label>
          <button disabled={pending || saving || loading}>Сохранить запас сплава</button>
        </form>
        <details>
          <summary>Добыть руду или слитки · PDF 103–104</summary>
          <form onSubmit={event => void submit(event, 'gather')}>
            <label className="roll-field">Место добычи<input name="site" required/></label>
            <label className="roll-field">Местность
              <select value={terrain} onChange={event => {
                const value = event.target.value;
                if (Object.hasOwn(helianaAlloyTerrainDc, value)) setTerrain(value as typeof terrain);
              }}>
                {Object.entries(helianaAlloyTerrainDc).map(([name, dc]) =>
                  <option key={name} value={name}>{name} · СЛ {dc}</option>)}
              </select>
            </label>
            <p>8 часов. Мастер выбирает подходящую характеристику и навык. Без плавильни в запас поступит руда.</p>
            {alloyUnits && <p>За единицу: руда {alloyUnits.rawPounds} фунта, {alloyUnits.refinedGp / 2} зм;
              {' '}слиток {alloyUnits.refinedPounds} фунта, {alloyUnits.refinedGp} зм.</p>}
            <label><input name="pickaxe" type="checkbox" required/> Есть кирка</label>
            <label><input name="smeltery" type="checkbox"/> Есть плавильня</label>
            <label className="roll-field">Итог проверки<input name="check" type="number" step="1" required/></label>
        <details>
          <summary>Необязательная находка · PDF 103</summary>
          <label><input type="checkbox" name="natural20"/> Натуральная 20, мастер назначает находку</label>
          <label className="roll-field">Уровень персонажа<input name="findLevel" type="number" min="1" max="20"/></label>
          <label className="roll-field">Что найдено<input name="findName"/></label>
          <p>Стоимость — 10 зм за уровень персонажа.</p>
        </details>
            <button disabled={pending || saving || loading}>Записать добычу</button>
          </form>
        </details>
      </>}
      <form key={weapon?.id ?? armour ?? baseType ?? 'longsword'} onSubmit={event => void submit(event, 'craft')}>
        {customType && <>
          <label className="roll-field">Название изделия<input name="customName" required/></label>
          <label className="roll-field">Стоимость партии, утверждённая мастером (мм)
            <input type="number" min={1} step={1} value={materialCp ?? ''}
              onChange={event => setMaterialCp(event.target.valueAsNumber || undefined)} required/>
          </label>
        </>}
        {tommybow && <>
          <label className="roll-field">Вместимость томми-арбалета
            <select value={reload} onChange={event => { setReload(Number(event.target.value)); setMaterialCp(undefined); }}>
              {[1, 2, 3, 4, 5, 6].map(capacity => <option key={capacity}>{capacity}</option>)}
            </select>
          </label>
          <p>Цена покупки по PDF 124: {helianaTommybowPurchaseGp(tommybow, reload)} зм.
            Ориентир для сырья по PDF 107 — треть цены покупки.</p>
          <label className="roll-field">Стоимость сырья, утверждённая мастером (мм)
            <input type="number" min={1} step={1} value={materialCp ?? ''}
              onChange={event => setMaterialCp(event.target.valueAsNumber || undefined)} required/>
          </label>
          <label><input name="confirmTommybow" type="checkbox" required/> Мастер подтвердил стоимость сырья</label>
        </>}
        {approvedOptions.length > 0 && <label className="roll-field">Обработанное сырьё по решению мастера · PDF 107
          <select value={approved?.entry.materialId ?? ''} onChange={event => {
            setStockId(event.target.value);
            setStockUnits(1);
          }}>
            <option value="">Только запас стальных слитков</option>
            {approvedOptions.map(({ entry, cpPerUnit }) => <option key={entry.materialId} value={entry.materialId}>
              {entry.materialName} · {cpPerUnit} мм за единицу
            </option>)}
          </select>
        </label>}
        {approved && <>
          <label className="roll-field">Единиц обработанного сырья
            <input type="number" min={1} max={maxStockUnits} value={stockUnits}
              onChange={event => setStockUnits(event.target.valueAsNumber)} required/>
          </label>
          <p>Остаток к списанию из запаса стальных слитков: {remainingGp} зм.</p>
        </>}
        {alloy && <label><input type="checkbox" checked={difficult} onChange={event => setDifficult(event.target.checked)}/>
          Мастер применяет правило сложного материала · СЛ {base.dc + (difficult ? 5 : 0)}
        </label>}
        {(weapon || armour || manufacturingType) && <label className="roll-field">Инструмент
          <select value={chosenTool} onChange={event => setTool(availableTools.find(candidate => candidate === event.target.value))}>
            {availableTools.map(candidate => <option key={candidate} value={candidate}>{helianaToolLabel(candidate)}</option>)}
          </select>
          {chosenTool && <span>Характеристики: {helianaToolAbilities[chosenTool].map(helianaAbilityLabel).join(', ')}</span>}
        </label>}
        <label><input name="tools" type="checkbox" required/> {weapon || armour || manufacturingType ? 'Есть выбранный инструмент' : 'Есть кузнечные инструменты'}</label>
        {(armour || weapon || manufacturingType) && <label><input name="requireEquipment" type="checkbox"/> Мастер требует дополнительное оборудование</label>}
        <label><input name="equipment" type="checkbox" required={!armour && !weapon && !manufacturingType}/> {weapon ? "Есть нужное оборудование" : "Есть горн и наковальня"}</label>
        <p>Без владения инструментом проверка с помехой. Мастер может разрешить помощь.</p>
        <label className="roll-field">Отработано часов<input type="number" name="hours" min={base.hours} defaultValue={base.hours} required/></label>
        <label className="roll-field">Итог проверки<input type="number" name="check" required/></label>
        <button className="primary" disabled={pending || saving || loading || ((tommybow || customType) && !materialCp) || !validStockUnits || stock < remainingGp || ((manufacturingType || chosenTool !== 'smith') && remainingGp > 0) || (!!alloy && refinedQuantity < base.pounds)}>Подтвердить изготовление</button>
      </form>
    </>}
    {notice && <p role="status">{notice}</p>}
  </details>;
}
