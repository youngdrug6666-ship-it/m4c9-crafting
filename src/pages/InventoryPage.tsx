import {hasPrivateLibrary} from '../privateRuntime/tables';
import {availableHelianaRecipeText as loadHelianaRecipeText} from '../publicData/library';
import { loadPlayerCatalog, type PlayerRecord } from '../player/catalog';
import HamundV3MuskAge from '../components/HamundV3MuskAge';
import { dndsu2014Item, helianaDisplayName, linkedRecipeDisplayName, spellDisplaySuffix } from '../data/dndsu2014';
import { corpseFlowerMuskId } from '../rulesets/hamundVol3';
import { v3DemonLordWeapons } from '../rulesets/hamundV3Inventory';
import { reworkV2AntimagicShield } from '../rulesets/hamundV2CraftInventory';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, History, PackagePlus, Upload, Trash2 } from 'lucide-react';
import { materials, recipes } from '../data/demo';
import { byId, sourceName } from '../data/catalog';
import { availability, lineKey, updateLine } from '../features/engine';
import { useWorkspace } from '../storage/WorkspaceProvider';
import { exportWorkspace, parseWorkspace } from '../storage/workspace';
import CampaignPicker from '../components/CampaignPicker';
import HelianaCraftRecheck from '../components/HelianaCraftRecheck';
import HelianaSocketing from '../components/HelianaSocketing';
import { helianaSocketReference } from '../rulesets/helianaSocketing';
import HelianaEssenceSalvage from '../components/HelianaEssenceSalvage';
import { cutKorredBraid, korredBraidId, korredScalpId } from '../rulesets/hamundV2Korred';
import type { InventoryLine, OperationRecord } from '../types/catalog';
import { helianaWeaponLabel, helianaRawMaterialLabel, helianaComponentLabel, helianaCreatureTypeLabel, helianaRarityLabel } from '../data/helianaLabels';
import {helianaSlayingArrowSources,parseHelianaRecipeCatalog} from '../private/helianaRecipeCatalog';

function inventoryTracksCharges(line: InventoryLine) {
  return !!line.instance && line.materialId !== korredBraidId && !line.materialId.startsWith('heliana:carrier:') &&
    !line.materialId.startsWith('heliana:base:') && !(line.materialId.startsWith('heliana:enchanted:') && line.materialId.includes('spell-scroll')) &&
    line.materialId !== 'heliana:base:mundane-ammunition' && !line.materialId.startsWith('heliana:enchanted:ammunition-plus-') &&
    !line.materialId.startsWith('heliana:enchanted:arrow-of-slaying');
}

function inventoryNote(line: InventoryLine) {
  const manufacturing = line.instance?.helianaManufacturing;
  const enchanting = line.instance?.helianaEnchanting;
  const originalNote = enchanting ? line.note?.replace(/ · (?:изъяны: \d+, преимущества: \d+|зачарование: \d+ изъянов, \d+ преимуществ)(?= · |$)/, '') : line.note;
  const note = line.ruleSetId === 'heliana' ? originalNote?.replace(/^(common|uncommon|rare|very rare|legendary|artifact)(?= · |$)/, rarity => helianaRarityLabel(rarity)) : originalNote;
  return [note,
    manufacturing && `Изготовление: изъяны ${manufacturing.flaws}, преимущества ${manufacturing.boons}`,
    enchanting && `Зачарование: изъяны ${enchanting.flaws}, преимущества ${enchanting.boons}`,
    line.instance?.helianaSocket && `Установлено: ${line.instance.helianaSocket.item.materialName ?? line.instance.helianaSocket.item.materialId}`,
    line.instance?.helianaSocket && helianaSocketReference(line.instance.helianaSocket.item.materialId),
  ].filter(Boolean).join(' · ');
}

export default function InventoryPage() {
  const { state, selected, commit, replace, saving, loading } = useWorkspace();
  const [helianaNames, setHelianaNames] = useState(new Map<string, { name: string; label: string; recipeId: string }>());
  const hasHelianaItems = !!selected && (selected.entries.some(line => line.materialId.startsWith('heliana:enchanted:') || line.materialId.startsWith('heliana:base:')) ||
    selected.history.some(row => row.subjectId.startsWith('heliana:catalog:') ||
      row.changes.some(change => change.materialId.startsWith('heliana:enchanted:'))));
  useEffect(() => {
    if (!hasHelianaItems) return;
    let active = true;
    loadHelianaRecipeText().then(source => {
      if (!active) return;
      const names = new Map((source ? parseHelianaRecipeCatalog(source) : []).map(recipe => [recipe.id, {
        name: recipe.name, label: helianaDisplayName(recipe), recipeId: recipe.id,
      }]));
      const slayingArrow = names.get('arrow-of-slaying');
      if (slayingArrow) for (const target of Object.keys(helianaSlayingArrowSources)) {
        names.set(`arrow-of-slaying-${target}`, {
          name: `${slayingArrow.name} (${target})`,
          label: `${slayingArrow.label} (${helianaCreatureTypeLabel(target)})`,
          recipeId: slayingArrow.recipeId,
        });
      }
      if (names.has('flame-tongue')) names.set('flame-tongue-longsword', {
        name: 'Длинный меч «Язык пламени» · Heliana', label: 'Длинный меч «Язык пламени» · Heliana', recipeId: 'flame-tongue',
      });
      const prayerBead = [...names.values()].find(record => record.recipeId.startsWith('prayer-bead-'));
      if (prayerBead) names.set('necklace-of-prayer-beads', {
        name: 'Necklace of Prayer Beads', label: dndsu2014Item(prayerBead.recipeId)?.name ?? 'Ожерелье молитвенных чёток', recipeId: prayerBead.recipeId,
      });
      setHelianaNames(names);
    }).catch(() => { if (active) setHelianaNames(new Map()); });
    return () => { active = false; };
  }, [hasHelianaItems]);
  function displayMaterial(id: string, storedName?: string) {
    const fallback = byId.material(id)?.name.ru ?? storedName ?? id;
    if (!id.startsWith('heliana:')) return fallback;
    if (id.startsWith('heliana:base:')) {
      const base = helianaNames.get(id.slice('heliana:base:'.length));
      if (base) return `Основа: ${base.label}`;
    }
    const name = helianaNames.get(id.replace(/^heliana:enchanted:/, ''));
    if (!name) return id.startsWith('heliana:base:steel-') ? helianaWeaponLabel(id.slice('heliana:base:steel-'.length), fallback) : helianaRawMaterialLabel(id, helianaComponentLabel(fallback));
    return fallback.startsWith(`${name.name} · `) ? name.label + spellDisplaySuffix(fallback.slice(name.name.length)) : name.label;
  }
  function displayOperation(operation: OperationRecord) {
    const { kind, subjectId, summary, changes } = operation;
    const known = kind === 'harvest' ? byId.monster(subjectId)?.name.ru : byId.recipe(subjectId)?.name.ru;
    if (known) return known;
    if (kind !== 'craft') return summary;
    const product = changes.find(change => change.quantity > 0 && change.materialId.startsWith('heliana:enchanted:'));
    const recipeKey = product ? product.materialId.slice('heliana:enchanted:'.length)
      : subjectId.startsWith('heliana:catalog:') ? subjectId.slice('heliana:catalog:'.length) : '';
    const recipe = helianaNames.get(recipeKey);
    if (!recipe || !(summary === recipe.name || summary.startsWith(`${recipe.name} · `))) return summary;
    return recipe.label + spellDisplaySuffix(summary.slice(recipe.name.length));
  }
  const [availableMaterials,setAvailableMaterials]=useState<PlayerRecord[]>([]);
  useEffect(()=>{loadPlayerCatalog().then(data=>setAvailableMaterials(data.records.filter(r=>r.section==='materials'))).catch(()=>{});},[]);
  const [inventoryParams]=useSearchParams();
  const [materialSearch,setMaterialSearch]=useState('');
  const [materialId, setMaterialId] = useState(inventoryParams.get('material')??materials[0]?.id??'');
  useEffect(()=>{const requested=inventoryParams.get('material');if(requested)setMaterialId(requested);},[inventoryParams]);
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string>();
  const [confirmCampaignDelete, setConfirmCampaignDelete] = useState(false);
  const [importDraft, setImportDraft] = useState<string>();
  const [importError, setImportError] = useState<string>();
  const [cut, setCut] = useState<{ key: string; id: string; material: string }>();
  const [shieldRework,setShieldRework]=useState<{source:string;id:string}>();
  const inputRef = useRef<HTMLInputElement>(null);
  const material = byId.material(materialId);
  const privateMaterial=availableMaterials.find(r=>r.id===materialId);
  const unit = privateMaterial?.unit ?? (material ? recipes.flatMap(x => x.ingredients).find(x => x.materialId === material.id)?.unit ?? 'шт.' : 'шт.');
  async function add() {
    if (!selected || (!material&&!privateMaterial)) return;
    const amount = Number(quantity);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const source=privateMaterial?.source??material!.source.bookId;
    const ruleSetId=({'hamund-v1-ru':'hamund-v1','hamund-v2-ru':'hamund-v2','hamund-v3-ru':'hamund-v3','kibbles-ru':'kibbles','heliana-en-v2':'heliana'} as Record<string,string>)[source]??'demo';
    const line: InventoryLine={materialId,materialName:privateMaterial?.name??material!.name.ru,ruleSetId,sourceBookId:source,unit,quantity:(selected.entries.find(x=>x.materialId===materialId&&x.ruleSetId===ruleSetId&&x.sourceBookId===source&&x.unit===unit)?.quantity??0)+amount,note};
    if (await commit(current => updateLine(current, selected.id, line))) { setQuantity('1'); setNote(''); }
  }
  async function importFile(file?: File) {
    if (!file) return;
    try { const text = await file.text(); parseWorkspace(text); setImportDraft(text); setImportError(undefined); }
    catch (error) { setImportError(error instanceof Error ? error.message : 'Не удалось прочитать файл'); }
    if (inputRef.current) inputRef.current.value = '';
  }
  function download() {
    const data = new Blob([exportWorkspace(state)], { type: 'application/json' });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url; link.download = 'm4c9-crafting-inventory.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const ranked = selected && hasPrivateLibrary() ? recipes.map(recipe => ({ recipe, result: availability(recipe, selected, { materials }) })).sort((a, b) => Number(b.result.materialsReady) - Number(a.result.materialsReady)) : [];
  return <div className="page"><span className="eyebrow gold">ЛОКАЛЬНЫЕ ДАННЫЕ</span><h1 className="page-title">Инвентарь материалов</h1><p className="lead narrow">Материалы каждой кампании хранятся отдельно в этом браузере. DEMO-компоненты не объединяются с материалами других систем.</p>
    <CampaignPicker/>
    <HelianaCraftRecheck key={selected?.id}/>
    <HelianaSocketing key={`socket:${selected?.id}`}/>
    <HelianaEssenceSalvage key={`salvage:${selected?.id}`}/>
    {selected && <div className="campaign-delete"><button className="quiet-button" onClick={() => setConfirmCampaignDelete(true)}>Удалить кампанию</button>{confirmCampaignDelete && <div className="confirm-box"><strong>Удалить «{selected.name}» со всеми материалами и историей?</strong><p>Действие нельзя отменить. При необходимости сначала экспортируйте JSON.</p><button className="danger-button" onClick={async () => { const id = selected.id; if (await commit(current => ({ ...current, campaigns: current.campaigns.filter(x => x.id !== id), selectedCampaignId: current.campaigns.find(x => x.id !== id)?.id }))) setConfirmCampaignDelete(false); }}>Удалить кампанию</button><button className="quiet-button" onClick={() => setConfirmCampaignDelete(false)}>Отмена</button></div>}</div>}
    <div className="toolbar"><button className="secondary-button" onClick={download} disabled={loading}><Download size={16}/> Экспорт JSON</button><button className="secondary-button" onClick={() => inputRef.current?.click()}><Upload size={16}/> Импорт JSON</button><input ref={inputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={e => void importFile(e.target.files?.[0])}/></div>
    {importError && <div className="error-banner">{importError}</div>}
    {importDraft && <div className="confirm-box"><strong>Заменить все локальные кампании данными из файла?</strong><p>Текущие кампании будут перезаписаны. Сначала экспортируйте резервную копию, если она нужна.</p><button className="danger-button" onClick={async () => { if (await replace(parseWorkspace(importDraft))) setImportDraft(undefined); }}>Заменить данные</button><button className="quiet-button" onClick={() => setImportDraft(undefined)}>Отмена</button></div>}
    {!selected ? <div className="panel empty-state"><PackagePlus size={32}/><h2>Выберите или создайте кампанию</h2><p>После этого здесь появятся материалы, рецепты и история операций.</p></div> : <div className="workspace-grid">
      <section className="panel"><h2>Материалы · {selected.name}</h2><div className="inventory-add"><label><span>Найти материал</span><input type="search" value={materialSearch} onChange={event=>{setMaterialSearch(event.target.value);setMaterialId('');}} placeholder="Название материала"/></label><label><span>Материал</span><select value={materialId} onChange={e => setMaterialId(e.target.value)}><option value="">Выберите материал</option>{[...availableMaterials.filter(x=>x.id===materialId),...availableMaterials.filter(x=>x.id!==materialId&&`${x.name} ${x.aliases??''}`.toLocaleLowerCase('ru').includes(materialSearch.toLocaleLowerCase('ru'))).slice(0,99)].map(x => <option key={x.id} value={x.id}>{x.name} · {sourceName(x.source)}</option>)}</select></label><label><span>Добавить, {unit}</span><input aria-label="Количество для добавления" type="number" min="0.01" step="any" value={quantity} onChange={e => setQuantity(e.target.value)}/></label><label><span>Источник / заметка</span><input value={note} onChange={e => setNote(e.target.value)} placeholder="Например, награда за задание"/></label><button className="action-button" onClick={() => void add()} disabled={saving || (!material&&!privateMaterial) || Number(quantity) <= 0}>Добавить</button></div>
        {!selected.entries.length && <p className="missing">Пока нет материалов. Добавьте их вручную или проведите разделку.</p>}
        {selected.entries.map(line => { const displayName = displayMaterial(line.materialId, line.materialName); const note = inventoryNote(line); const helianaRecipe = line.materialId.startsWith('heliana:enchanted:') ? helianaNames.get(line.materialId.slice('heliana:enchanted:'.length)) : undefined; const key = lineKey(line); const weaponDonor = line.materialId.endsWith('-weapon') ? line.materialId.slice(0, -7) : ''; return <div className="inventory-row" key={key}><div>{(line.ruleSetId==='gm-decision'||line.materialId===korredBraidId||line.materialId.startsWith('heliana:carrier:'))?<strong>{line.materialName}</strong>:<Link to={v3DemonLordWeapons.has(weaponDonor) ? `/harvest?hamundVolume=3&hamundV3Monster=${encodeURIComponent(weaponDonor)}` : helianaRecipe ? `/workshop?helianaRecipe=${encodeURIComponent(helianaRecipe.recipeId)}` : `/materials/${line.materialId}`}><strong>{displayName}</strong></Link>}<small>{sourceName(line.sourceBookId)} · {line.unit}{note ? ` · ${note}` : ''}{line.instance && inventoryTracksCharges(line) ? ` · ${line.materialId===korredScalpId?'косы':line.materialId.startsWith('heliana:petitfours:')?'угощений':'зарядов'}: ${line.instance.charges}` : ''}</small></div><div className="inventory-actions"><input aria-label={`Количество: ${displayName}`} type="number" min="0" step="any" value={line.quantity} disabled={!!line.instance} onChange={e => { const value = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(value) && value === 0) setConfirmDelete(key); else if (e.target.value !== '' && Number.isFinite(value) && value > 0) void commit(current => updateLine(current, selected.id, { ...line, quantity: value })); }}/><button className="icon-button" aria-label={`Удалить ${displayName}`} onClick={() => setConfirmDelete(key)}><Trash2 size={16}/></button></div>{line.materialId===corpseFlowerMuskId&&<HamundV3MuskAge campaignId={selected.id} instance={line.instance}/>}{line.materialId===korredScalpId&&line.instance&&line.instance.charges>0&&
          (cut?.key===key?<div className="confirm-box compact">
            <label>Материал режущего инструмента<input value={cut.material} onChange={e=>setCut({...cut,material:e.target.value})}/></label>
            <button disabled={saving||!cut.material.trim()} onClick={async()=>{
              if(await commit(current=>cutKorredBraid(current,selected.id,cut.id,line.instance!.id,cut.material,new Date().toISOString())))setCut(undefined);
            }}>Подтвердить срезание</button>
            <button className="quiet-button" onClick={()=>setCut(undefined)}>Отмена</button>
          </div>:<button className="quiet-button" disabled={saving} onClick={()=>setCut({key,id:crypto.randomUUID(),material:''})}>Срезать косу · PDF35</button>)}{confirmDelete === key && <div className="confirm-box compact"><span>Удалить материал из кампании?</span><button className="danger-button" onClick={async () => { if (await commit(current => updateLine(current, selected.id, { ...line, quantity: 0 }))) setConfirmDelete(undefined); }}>Удалить</button><button className="quiet-button" onClick={() => setConfirmDelete(undefined)}>Отмена</button></div>}</div>; })}
      </section>
      <div className="stack"><section className="panel"><h2>Доступность рецептов</h2>{!hasPrivateLibrary() && <p>Проверьте запасы и недостающие компоненты в <Link to="/workshop">мастерской</Link> выбранной системы.</p>}{ranked.map(({ recipe, result }) => <Link className="availability-row" key={recipe.id} to={`/workshop?recipe=${recipe.id}`}><span><strong>{recipe.name.ru}</strong><small>{result.materialsReady ? 'Материалы собраны · условия ещё не проверены' : result.almostAvailable ? 'Почти доступен' : 'Не хватает материалов'}</small></span><span className={result.materialsReady ? 'status-pill ready' : 'status-pill'}>{result.materialsReady ? 'Собрано' : `Не хватает ${result.needs.filter(x => x.reason || x.missing).length}`}</span></Link>)}</section>
        <section className="panel"><h2>Изготовленные предметы</h2>{selected.history.filter(h=>h.craftedResult).map(h=><div className="workshop-need" key={h.id}><Link to={h.craftedResult!.bookId==='hamund-v3-ru'?'/workshop?craftSystem=hamund3&hamundV3Recipe='+h.craftedResult!.recipeId:'/recipes/'+h.craftedResult!.recipeId}><strong>{linkedRecipeDisplayName(h.craftedResult!.recipeId, h.craftedResult!.name)}</strong></Link><p>Количество: {h.craftedResult!.quantity} · Хамунд · том{h.craftedResult!.bookId==='hamund-v3-ru'?3:h.craftedResult!.bookId==='hamund-v2-ru'?2:1} · PDF{h.craftedResult!.pdfPage}</p><p>{h.craftedResult!.storyCraft ? 'Сюжетное изготовление · PDF126' : <>{h.craftingDetails?.workweeks} раб. нед. · затраты {h.craftingDetails?.costGp} зм{h.craftingDetails?.npcFeeGp!==undefined?` · NPC ${h.craftingDetails.npcFeeGp} зм`:''}</>}</p>
 {h.craftedResult!.initialUses !== undefined && <p>Применений при изготовлении: {h.craftedResult!.initialUses}</p>}
 {h.craftedResult!.initialCharges !== undefined && <p>Зарядов при изготовлении: {h.craftedResult!.initialCharges}</p>}
 {h.craftedResult!.recipeId==='hamund-v2-craft-antimagic-shield'&&(
  selected.history.some(op=>op.shieldReworkSourceId===h.id)?<p>Переделан в Щит от Заклинаний · PDF71</p>:
  shieldRework?.source===h.id?<div className="confirm-box compact">
   <p>Подтвердите, что с изготовления прошёл игровой месяц, кузнец завершил переделку и оплачено 2 000 зм. Срок по таблице редкости PDF66 — 25 рабочих недель.</p>
   <button disabled={saving} onClick={async()=>{
    if(await commit(current=>reworkV2AntimagicShield(current,selected.id,shieldRework.id,h.id,true,new Date().toISOString())))setShieldRework(undefined);
   }}>Подтвердить переделку</button>
   <button className="quiet-button" onClick={()=>setShieldRework(undefined)}>Отмена</button>
  </div>:<button className="quiet-button" disabled={saving} onClick={()=>setShieldRework({source:h.id,id:crypto.randomUUID()})}>Переделать истёкший щит · PDF71</button>
 )}
 </div>)}<h2><History size={19}/> История операций</h2>{selected.history.length ? selected.history.map(x => <div className="history-row" key={x.id}><strong>{displayOperation(x)} · {x.outcome === 'success' ? 'успех' : x.outcome === 'partial' ? 'частично' : 'провал'}</strong><small>{new Date(x.timestamp).toLocaleString('ru-RU')} · {x.duration ?? 'время не указано'}</small><span>{x.changes.length ? x.changes.map(c => `${c.quantity > 0 ? '+' : ''}${c.quantity} ${c.unit} ${displayMaterial(c.materialId, c.materialName)}`).join(', ') : 'Материалы не изменились'}</span></div>) : <p className="missing">Операций пока нет.</p>}</section></div>
    </div>}
  </div>;
}
