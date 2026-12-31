import {ranked} from '../encyclopedia/search';
import {playerText as historyText} from '../player/text';
import RecipeReadiness from '../components/RecipeReadiness';
import CharacterStock from '../components/CharacterStock';
import {availableHelianaRecipeText as loadHelianaRecipeText} from '../publicData/library';
import { loadPlayerCatalog, type PlayerRecord } from '../player/catalog';
import HamundV3MuskAge from '../components/HamundV3MuskAge';
import { dndsu2014Item, helianaDisplayName, linkedRecipeDisplayName, spellDisplaySuffix } from '../data/dndsu2014';
import { corpseFlowerMuskId } from '../rulesets/hamundVol3';
import { v3DemonLordWeapons } from '../rulesets/hamundV3Inventory';
import { reworkV2AntimagicShield } from '../rulesets/hamundV2CraftInventory';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { History, PackagePlus, Trash2 } from 'lucide-react';
import { materials, recipes } from '../data/demo';
import { byId, sourceName } from '../data/catalog';
import { lineKey } from '../features/engine';
import { adjustManualStock } from '../features/manualStock';
import { useWorkspace } from '../storage/WorkspaceProvider';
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
  return [note && historyLabel(note).replace(/ · пара [\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}(?= · |$)/gi, ' · парный предмет'),
    manufacturing && `Изготовление: изъяны ${manufacturing.flaws}, преимущества ${manufacturing.boons}`,
    enchanting && `Зачарование: изъяны ${enchanting.flaws}, преимущества ${enchanting.boons}`,
    line.instance?.helianaSocket && `Установлено: ${line.instance.helianaSocket.item.materialName ?? byId.material(line.instance.helianaSocket.item.materialId)?.name.ru ?? 'предмет'}`,
    line.instance?.helianaSocket && helianaSocketReference(line.instance.helianaSocket.item.materialId),
  ].filter(Boolean).join(' · ');
}

const operationKinds: Record<OperationRecord['kind'], string> = {
  harvest:'Добыча', craft:'Изготовление и обработка', transfer:'Передача', trade:'Торговля',
  'material-use':'Использование', 'hag-disease':'Болезнь карги',
};

export default function InventoryPage() {
  const { selected, commit, saving } = useWorkspace();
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
    const fallback = byId.material(id)?.name.ru ?? availableMaterials.find(record => record.id === id)?.name ?? (storedName === id ? undefined : storedName) ?? 'Материал без названия';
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
    if (kind === 'transfer' || kind === 'trade') return summary;
    if (known && /^(?:Разделка|Крафт): (?:success|partial|failure)$/.test(summary)) return known;
    if (kind !== 'craft') return summary;
    const product = changes.find(change => change.quantity > 0 && change.materialId.startsWith('heliana:enchanted:'));
    const recipeKey = product ? product.materialId.slice('heliana:enchanted:'.length)
      : subjectId.startsWith('heliana:catalog:') ? subjectId.slice('heliana:catalog:'.length) : '';
    const recipe = helianaNames.get(recipeKey);
    if (!recipe || !(summary === recipe.name || summary.startsWith(`${recipe.name} · `))) return summary;
    return recipe.label + spellDisplaySuffix(summary.slice(recipe.name.length));
  }
  const [catalogRecords,setCatalogRecords]=useState<PlayerRecord[]>([]);
  const availableMaterials=catalogRecords.filter(record=>record.section==='materials');
  useEffect(()=>{loadPlayerCatalog().then(data=>setCatalogRecords(data.records)).catch(()=>{});},[]);
  const operationSources = new Map(catalogRecords
    .filter(record => record.section === 'recipes' || record.section === 'monsters')
    .map(record => [record.id, record.source]));
  function operationSource(operation: OperationRecord) {
    const book = operation.craftedResult?.bookId ?? operationSources.get(operation.subjectId);
    return book ? sourceName(book) : operation.subjectId.startsWith('heliana:catalog:') ? sourceName('heliana-en-v2') : undefined;
  }
  const [inventoryParams]=useSearchParams();
  const [historyKind, setHistoryKind] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyLimit, setHistoryLimit] = useState(30);
  const historyTerm = historySearch.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  const visibleHistory = (selected?.history ?? []).filter(operation => {
    if (historyKind && operation.kind !== historyKind) return false;
    if (!historyTerm) return true;
    const text = [displayOperation(operation), operationSource(operation),
      ...operation.changes.map(change=>displayMaterial(change.materialId,change.materialName))].join(' ');
    return historyLabel(text).toLocaleLowerCase('ru').replaceAll('ё','е').includes(historyTerm);
  });
  const [readinessOwner, setReadinessOwner] = useState('');
  const readinessCharacter = selected?.characters?.find(character => character.id === readinessOwner);
  const [stockSearch, setStockSearch] = useState('');
  const [stockSource, setStockSource] = useState('');
  const [stockCategory,setStockCategory] = useState('');
  function stockCategoryFor(line:InventoryLine): string {
    if(line.materialId.startsWith('heliana:meal:') || line.materialId.startsWith('heliana:petitfours:')) return 'Блюда и пища';
    if(line.materialId.startsWith('heliana:enchanted:')) return 'Готовые предметы';
    if(line.materialId.startsWith('heliana:base:')) return 'Немагические основы';
    const record=availableMaterials.find(row=>row.id===line.materialId);
    if(/эссенци|essence/i.test([record?.kind,record?.name,line.materialName].join(' '))) return 'Эссенции';
    if(/реагент|reagent/i.test([record?.kind,record?.name,line.materialName].join(' '))) return 'Реагенты';
    if(record?.kind==='Сырьё' || record?.kind==='Обработанное сырьё') return record.kind;
    return 'Материалы и компоненты';
  }
  const stockCategories = [...new Set(selected?.entries.map(stockCategoryFor) ?? [])];

  const stockSources = [...new Set(selected?.entries.map(line=>line.sourceBookId) ?? [])];
  const stockTerm = stockSearch.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  const visibleStock = ranked((selected?.entries ?? []).filter(line =>
    (!stockCategory || !stockCategories.includes(stockCategory) || stockCategoryFor(line)===stockCategory) &&
    (!stockSource || !stockSources.includes(stockSource) || line.sourceBookId === stockSource)),stockTerm,
    line=>[displayMaterial(line.materialId,line.materialName),line.materialName]);
  const [materialSearch,setMaterialSearch]=useState('');
  const [materialId, setMaterialId] = useState(inventoryParams.get('material')??materials[0]?.id??'');
  useEffect(()=>{const requested=inventoryParams.get('material');if(requested)setMaterialId(requested);},[inventoryParams]);
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string>();
  const [cut, setCut] = useState<{ key: string; id: string; material: string }>();
  const [shieldRework,setShieldRework]=useState<{source:string;id:string}>();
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
    if (await commit(current => adjustManualStock(current, selected.id, line, crypto.randomUUID(), new Date().toISOString()))) { setQuantity('1'); setNote(''); }
  }
  return <div className="page"><span className="eyebrow gold">ЛОКАЛЬНЫЕ ДАННЫЕ</span><h1 className="page-title">Инвентарь материалов</h1><p className="lead narrow">Запасы каждой кампании хранятся отдельно в этом браузере. Если открыли ссылку в соцсети, перейдите в обычный браузер перед игрой.</p>
    <CampaignPicker/>
    <HelianaCraftRecheck key={selected?.id}/>
    <HelianaSocketing key={`socket:${selected?.id}`}/>
    <HelianaEssenceSalvage key={`salvage:${selected?.id}`}/>
    <p><Link className="text-link" to="/campaigns">Управление кампаниями</Link> · <Link className="text-link" to="/library">Резервное копирование</Link></p>
    {!selected ? <div className="panel empty-state"><PackagePlus size={32}/><h2>Выберите или создайте кампанию</h2><p>После этого здесь появятся материалы, рецепты и история операций.</p></div> : <div className="workspace-grid">
      <section className="panel"><h2>Материалы · {selected.name}</h2><div className="inventory-add"><label><span>Найти материал</span><input type="search" value={materialSearch} onChange={event=>{setMaterialSearch(event.target.value);setMaterialId('');}} placeholder="Название материала"/></label><label><span>Материал</span><select value={materialId} onChange={e => setMaterialId(e.target.value)}><option value="">Выберите материал</option>{[...availableMaterials.filter(x=>x.id===materialId),...ranked(availableMaterials.filter(x=>x.id!==materialId),materialSearch,x=>[x.name,[x.aliases,x.searchAliases].join(';')]).slice(0,99)].map(x => <option key={x.id} value={x.id}>{x.name} · {sourceName(x.source)}</option>)}</select></label><label><span>Добавить, {unit}</span><input aria-label="Количество для добавления" type="number" min="0.01" step="any" value={quantity} onChange={e => setQuantity(e.target.value)}/></label><label><span>Источник / заметка</span><input value={note} onChange={e => setNote(e.target.value)} placeholder="Например, награда за задание"/></label><button className="action-button" onClick={() => void add()} disabled={saving || (!material&&!privateMaterial) || Number(quantity) <= 0}>Добавить</button></div>
        {selected.entries.length > 0 && <div className="catalog-toolbar">
          <label className="roll-field">Поиск в общем запасе<input type="search" value={stockSearch}
            onChange={event=>setStockSearch(event.target.value)}/></label>
          {stockCategories.length>1 && <label className="roll-field">Категория запаса<select value={stockCategories.includes(stockCategory) ? stockCategory : ''} onChange={event=>setStockCategory(event.target.value)}><option value="">Все категории</option>{stockCategories.map(category=><option key={category}>{category}</option>)}</select></label>}
          {stockSources.length > 1 && <label className="roll-field">Источник запаса<select
            value={stockSources.includes(stockSource) ? stockSource : ''} onChange={event=>setStockSource(event.target.value)}>
            <option value="">Все источники</option>
            {stockSources.map(source=><option key={source} value={source}>{sourceName(source)}</option>)}
          </select></label>}
        </div>}
        {!selected.entries.length && <p className="missing">Пока нет материалов. Добавьте их вручную или проведите разделку.</p>}
        {selected.entries.length > 0 && !visibleStock.length && <p>В общем запасе нет материалов по выбранным условиям.</p>}
        {visibleStock.map(line => { const displayName = displayMaterial(line.materialId, line.materialName); const note = inventoryNote(line); const helianaRecipe = line.materialId.startsWith('heliana:enchanted:') ? helianaNames.get(line.materialId.slice('heliana:enchanted:'.length)) : undefined; const key = lineKey(line); const weaponDonor = line.materialId.endsWith('-weapon') ? line.materialId.slice(0, -7) : ''; return <div className="inventory-row" key={key}><div>{(line.ruleSetId==='gm-decision'||line.materialId===korredBraidId||line.materialId.startsWith('heliana:carrier:'))?<strong>{line.materialName}</strong>:<Link to={v3DemonLordWeapons.has(weaponDonor) ? `/harvest?hamundVolume=3&hamundV3Monster=${encodeURIComponent(weaponDonor)}` : helianaRecipe ? `/workshop?helianaRecipe=${encodeURIComponent(helianaRecipe.recipeId)}` : `/materials/${line.materialId}`}><strong>{displayName}</strong></Link>}<small>{sourceName(line.sourceBookId)} · {line.unit}{note ? ` · ${note}` : ''}{line.instance && inventoryTracksCharges(line) ? ` · ${line.materialId===korredScalpId?'косы':line.materialId.startsWith('heliana:petitfours:')?'угощений':'зарядов'}: ${line.instance.charges}` : ''}</small></div><div className="inventory-actions"><input aria-label={`Количество: ${displayName}`} type="number" min="0" step="any" value={line.quantity} disabled={!!line.instance} onChange={e => { const value = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(value) && value === 0) setConfirmDelete(key); else if (e.target.value !== '' && Number.isFinite(value) && value > 0) void commit(current => adjustManualStock(current, selected.id, { ...line, quantity: value }, crypto.randomUUID(), new Date().toISOString())); }}/><button className="icon-button" aria-label={`Удалить ${displayName}`} onClick={() => setConfirmDelete(key)}><Trash2 size={16}/></button></div>{line.materialId===corpseFlowerMuskId&&<HamundV3MuskAge campaignId={selected.id} instance={line.instance}/>}{line.materialId===korredScalpId&&line.instance&&line.instance.charges>0&&
          (cut?.key===key?<div className="confirm-box compact">
            <label>Материал режущего инструмента<input value={cut.material} onChange={e=>setCut({...cut,material:e.target.value})}/></label>
            <button disabled={saving||!cut.material.trim()} onClick={async()=>{
              if(await commit(current=>cutKorredBraid(current,selected.id,cut.id,line.instance!.id,cut.material,new Date().toISOString())))setCut(undefined);
            }}>Подтвердить срезание</button>
            <button className="quiet-button" onClick={()=>setCut(undefined)}>Отмена</button>
          </div>:<button className="quiet-button" disabled={saving} onClick={()=>setCut({key,id:crypto.randomUUID(),material:''})}>Срезать косу</button>)}{confirmDelete === key && <div className="confirm-box compact"><span>Удалить материал из кампании?</span><button className="danger-button" onClick={async () => { if (await commit(current => adjustManualStock(current, selected.id, { ...line, quantity: 0 }, crypto.randomUUID(), new Date().toISOString()))) setConfirmDelete(undefined); }}>Удалить</button><button className="quiet-button" onClick={() => setConfirmDelete(undefined)}>Отмена</button></div>}</div>; })}
      </section>
      <div className="stack"><section className="panel"><label className="roll-field">Чьи запасы проверить для изготовления<select value={readinessCharacter?.id ?? ''} onChange={event=>setReadinessOwner(event.target.value)}>
        <option value="">Общий запас</option>{selected.characters?.map(character=><option key={character.id} value={character.id}>{character.name}</option>)}
      </select></label>{readinessCharacter && <p>Проверяются запасы персонажа {readinessCharacter.name}. Перед изготовлением передайте компоненты в общий запас.</p>}</section>
      <RecipeReadiness records={catalogRecords} campaign={readinessCharacter ? {...selected,entries:readinessCharacter.entries} : selected}/>
        <section className="panel"><h2>Изготовленные предметы</h2>{selected.history.filter(h=>h.craftedResult).map(h=>{
          const item = catalogRecords.find(row=>row.section==='items' && (row.id===h.craftedResult!.itemId || row.related?.includes(h.craftedResult!.recipeId)));
          return <div className="workshop-need" key={h.id}><strong>{linkedRecipeDisplayName(h.craftedResult!.recipeId, h.craftedResult!.name)}</strong>
          <div className="action-row">
            {item &&
              <Link className="text-link" to={'/items?entry='+encodeURIComponent(item.id)}>Карточка предмета</Link>}
            <Link className="text-link" to={'/recipes?entry='+encodeURIComponent(h.craftedResult!.recipeId)}>Рецепт изготовления</Link>
          </div><p>Количество: {h.craftedResult!.quantity} · Хамунд · том{h.craftedResult!.bookId==='hamund-v3-ru'?3:h.craftedResult!.bookId==='hamund-v2-ru'?2:1}</p><p>{h.craftedResult!.storyCraft ? 'Сюжетное изготовление' : <>{h.craftingDetails?.workweeks} раб. нед. · затраты {h.craftingDetails?.costGp} зм{h.craftingDetails?.npcFeeGp!==undefined?` · NPC ${h.craftingDetails.npcFeeGp} зм`:''}</>}</p>
 {h.craftedResult!.initialUses !== undefined && <p>Применений при изготовлении: {h.craftedResult!.initialUses}</p>}
 {h.craftedResult!.initialCharges !== undefined && <p>Зарядов при изготовлении: {h.craftedResult!.initialCharges}</p>}
 {h.craftedResult!.recipeId==='hamund-v2-craft-antimagic-shield'&&(
  selected.history.some(op=>op.shieldReworkSourceId===h.id)?<p>Переделан в Щит от Заклинаний</p>:
  shieldRework?.source===h.id?<div className="confirm-box compact">
   <p>Подтвердите, что с изготовления прошёл игровой месяц, кузнец завершил переделку и оплачено 2 000 зм. Срок по редкости — 25 рабочих недель.</p>
   <button disabled={saving} onClick={async()=>{
    if(await commit(current=>reworkV2AntimagicShield(current,selected.id,shieldRework.id,h.id,true,new Date().toISOString())))setShieldRework(undefined);
   }}>Подтвердить переделку</button>
   <button className="quiet-button" onClick={()=>setShieldRework(undefined)}>Отмена</button>
  </div>:<button className="quiet-button" disabled={saving} onClick={()=>setShieldRework({source:h.id,id:crypto.randomUUID()})}>Переделать истёкший щит</button>
 )}
 </div>;})}<CharacterStock key={selected.id}/><h2><History size={19}/> История операций</h2>
        {selected.history.length > 0 && <div className="catalog-toolbar">
          <label className="roll-field">Поиск в истории<input type="search" value={historySearch}
            onChange={event=>{setHistorySearch(event.target.value); setHistoryLimit(30);}}/></label>
          <label className="roll-field">Действие<select value={historyKind}
            onChange={event=>{setHistoryKind(event.target.value); setHistoryLimit(30);}}>
            <option value="">Все действия</option>
            {Object.entries(operationKinds).map(([id,label])=><option value={id} key={id}>{label}</option>)}
          </select></label>
        </div>}
        {visibleHistory.slice(0,historyLimit).map(operation=><div className="history-row" key={operation.id}>
          <strong>{historyLabel(displayOperation(operation))} · {operation.outcome==='success'?'успех':operation.outcome==='partial'?'частично':'провал'}</strong>
          <small>{[operationKinds[operation.kind], new Date(operation.timestamp).toLocaleString('ru-RU'), operationSource(operation),
            operation.duration ? historyLabel(operation.duration) : undefined].filter(Boolean).join(' · ')}</small>
          <span>{operation.changes.length ? operation.changes.map(change =>
            `${change.quantity>0?'+':''}${change.quantity} ${change.unit} ${displayMaterial(change.materialId,change.materialName)}`).join(', ') :
            'Материалы не изменились'}</span>
        </div>)}
        {!visibleHistory.length && <p className="missing">{selected.history.length ? 'Подходящих операций нет.' : 'Операций пока нет.'}</p>}
        {historyLimit < visibleHistory.length && <button className="quiet-button" type="button" onClick={()=>setHistoryLimit(limit=>limit+30)}>
          Показать ещё · осталось {visibleHistory.length-historyLimit}
        </button>}
</section></div>
    </div>}
  </div>;
}

function historyLabel(value: string): string {
  return historyText(value)
    .replace(/(?:\s*[·,]\s*|^)PDF\s*\d+(?:\s*[/,–-]\s*\d+)*\b(?::\s*)?/giu, (reference, offset: number, text: string) =>
      offset > 0 && reference.trimEnd().endsWith(':') ? ' · ' : '')
    .trim();
}
