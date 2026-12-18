import { gameSystems } from '../features/gameSystems';
import { isV3ChargeRoll, v3InitialChargeDie, v3InitialItemCharges, v3InitialItemUses } from '../rulesets/hamundV3ItemCharges';
import { materials } from '../data/demo';
import type { CampaignInventory, InventoryLine, OperationRecord, WorkspaceState } from '../types/catalog';
import { divineSupplyStock, type RecordedDivineSupplyBatch } from '../rulesets/hamundV3DivineSupplies';
import { emptyWorkspace, lineKey } from '../features/engine';
import { v3MundaneArmorTerms } from '../rulesets/hamundV3Mundane';
import { corpseFlowerMuskId } from '../rulesets/hamundVol3';
import { helianaSocketInserts } from '../rulesets/helianaSocketing';

const database = 'm4c9-crafting';
const storeName = 'workspace';
const key = 'current';
function object(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function finiteNonnegative(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= 0; }
function validMusk(instance: unknown, materialId: unknown): boolean {
  if (!object(instance) || instance.corpseFlowerMusk === undefined) return true;
  const age = instance.corpseFlowerMusk;
  return materialId === corpseFlowerMuskId && object(age) && finiteNonnegative(age.daysSinceDeath) &&
    typeof age.shelfLifeDays === 'number' && Number.isInteger(age.shelfLifeDays) && age.shelfLifeDays >= 2 && age.shelfLifeDays <= 8;
}
function validHelianaBreathSac(instance: unknown, materialId: unknown): boolean {
  if (!object(instance) || instance.helianaBreathSac === undefined) return true;
  const source = instance.helianaBreathSac;
  return materialId === 'heliana:dragon:breath-sac' && object(source) &&
    typeof source.creature === 'string' && Boolean(source.creature.trim()) &&
    typeof source.fireProtection === 'string' &&
    ['unknown', 'none', 'resistant', 'immune'].includes(source.fireProtection) &&
    (source.coldProtection === undefined || (typeof source.coldProtection === 'string' &&
      ['unknown', 'none', 'resistant', 'immune'].includes(source.coldProtection)));
}
function validLine(value: unknown): value is InventoryLine {
  if (!object(value)) return false;
  if (value.instance !== undefined) {
    if (!validHelianaBreathSac(value.instance, value.materialId) || !validHelianaMeal(value.instance, value.materialId)) return false;
    const instance = value.instance;
    if (!object(instance) || typeof instance.id !== 'string' || !instance.id.trim() || typeof instance.charges !== 'number' || !Number.isSafeInteger(instance.charges) || instance.charges < 0 || value.quantity !== 1 || !validMusk(instance,value.materialId)) return false;
    if (!validHelianaCraftStages(instance, value.materialId)) return false;
    if (!validHelianaSocket(instance, value.materialId) || !validHelianaCarrier(instance, value.materialId)) return false;
  }
  const material = materials.find(x => x.id === value.materialId);
  const known = material && value.ruleSetId === 'demo' && value.sourceBookId === material.source.bookId;
  const vol3 = value.ruleSetId === 'hamund-v3' && value.sourceBookId === 'hamund-v3-ru' && typeof value.materialId === 'string' && value.materialId.startsWith('hamund-v3-');
  const vol2 = value.ruleSetId === 'hamund-v2' && value.sourceBookId === 'hamund-v2-ru' && typeof value.materialId === 'string' && value.materialId.startsWith('hamund-v2-');
  const personal = value.ruleSetId === 'hamund-v1' && value.sourceBookId === 'hamund-v1-ru' && typeof value.materialId === 'string' && value.materialId.startsWith('hamund-v1-');
  const heliana = value.ruleSetId === 'heliana' && value.sourceBookId === 'heliana-en-v2' &&
    typeof value.materialId === 'string' && /^heliana:[a-z]+:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.materialId);
  return Boolean((known || personal || vol2 || vol3 || heliana || (value.ruleSetId === 'gm-decision' && value.sourceBookId === 'user-created' && typeof value.materialId === 'string' && value.materialId.startsWith('user-material:') && typeof value.materialName==='string' && value.materialName.trim().length>0) || (value.ruleSetId === 'kibbles' && value.sourceBookId === 'kibbles-ru' && typeof value.materialId === 'string' && value.materialId.startsWith('kibbles-'))) && typeof value.unit === 'string' && value.unit.length > 0 && finiteNonnegative(value.quantity) && (value.note === undefined || typeof value.note === 'string') && (value.materialName === undefined || typeof value.materialName === 'string'));
}

function validHelianaCarrier(instance: unknown, materialId: unknown): boolean {
  const carrier = object(instance) ? instance.helianaCarrier : undefined;
  if (typeof materialId !== 'string' || !/^heliana:carrier:(mount|vehicle)$/.test(materialId)) return carrier === undefined;
  return object(carrier) && (carrier.kind === 'object' && ['small', 'medium', 'large', 'huge', 'gargantuan'].includes(String(carrier.size)) ||
    carrier.kind === 'creature' && carrier.willing === true && carrier.nonHumanoid === true);
}
function validHelianaSocket(instance: unknown, materialId: unknown): boolean {
  if (!object(instance) || instance.helianaSocket === undefined) return true;
  const socket = instance.helianaSocket;
  return typeof materialId === 'string' && /^heliana:(base|enchanted|manufactured|carrier):/.test(materialId) &&
    object(socket) && ['none', 'optional', 'required'].some(label => label === socket.attunement) &&
    object(socket.item) && typeof socket.item.materialId === 'string' &&
    (!materialId.startsWith('heliana:carrier:') || socket.item.materialId === 'heliana:trophy:goo-luck-dice') &&
    Object.hasOwn(helianaSocketInserts, socket.item.materialId) && socket.insertRequiresAttunement === helianaSocketInserts[socket.item.materialId]?.attunement &&
    object(socket.item.instance) && socket.item.instance.id !== instance.id && socket.item.instance.helianaSocket === undefined && validLine(socket.item);
}

function validHelianaCraftStages(instance: unknown, materialId: unknown) {
  if (!object(instance)) return true;
  const { helianaManufacturing: manufacturing, helianaEnchanting: enchanting } = instance;
  if (manufacturing === undefined && enchanting === undefined) return true;
  if (typeof materialId !== 'string' || !/^heliana:(base|manufactured|enchanted):/.test(materialId)) return false;
  const stage = (value: unknown): value is Record<string, unknown> => object(value) &&
    finiteNonnegative(value.dc) && Number.isSafeInteger(value.dc) && value.dc > 0 &&
    [value.flaws, value.boons].every(count => finiteNonnegative(count) && Number.isSafeInteger(count) && count <= 3) &&
    (value.flaws === 0 || value.boons === 0);
  return (manufacturing === undefined || (stage(manufacturing) && typeof manufacturing.tool === 'string' && !!manufacturing.tool.trim() && (manufacturing.batchQuantity === undefined && manufacturing.batchHours === undefined || manufacturing.batchQuantity === 20 && manufacturing.batchHours === 1))) &&
    (enchanting === undefined || (materialId.startsWith('heliana:enchanted:') && stage(enchanting) &&
      ['none', 'frail', 'robust', 'potent', 'mythic', 'deific'].some(essence => essence === enchanting.essence) &&
      (enchanting.consumableBase === undefined && enchanting.forgedBase === undefined && enchanting.enchantingHours === undefined ||
        (enchanting.forgedBase === undefined && ['potion-base', 'spell-scroll-base'].some(base => base === enchanting.consumableBase) ||
          enchanting.consumableBase === undefined && object(enchanting.forgedBase) &&
          typeof enchanting.forgedBase.materialId === 'string' && /^heliana:base:(steel-[a-z]+(?:-[a-z]+)*|mundane-(ammunition|breastplank-(breastplate|half-plate|plate)|tommybow-(light|hand|heavy)-reload-[1-6]|padded|leather|studded-leather|hide|shield|ring|rod|staff|wand|wondrous-[a-z0-9]+(?:-[a-z0-9]+)*))$/.test(enchanting.forgedBase.materialId) &&
          typeof enchanting.forgedBase.materialName === 'string' && !!enchanting.forgedBase.materialName.trim() &&
          (enchanting.forgedBase.manufacturingHours === undefined || finiteNonnegative(enchanting.forgedBase.manufacturingHours) && enchanting.forgedBase.manufacturingHours > 0)) &&
        finiteNonnegative(enchanting.enchantingHours) && enchanting.enchantingHours > 0)));
}

function validHelianaMeal(instance: unknown, materialId: unknown): boolean {
  if (!object(instance) || instance.helianaMeal === undefined) return true;
  const meal = instance.helianaMeal;
  return typeof materialId === 'string' && materialId.startsWith('heliana:meal:') && object(meal) &&
    typeof meal.portions === 'number' && Number.isSafeInteger(meal.portions) && meal.portions >= 4 &&
    typeof meal.remaining === 'number' && Number.isSafeInteger(meal.remaining) &&
    meal.remaining >= 1 && meal.remaining <= meal.portions &&
    (meal.delayedFlaws === undefined || (Array.isArray(meal.delayedFlaws) &&
      meal.delayedFlaws.every(flaw => flaw === 5 || flaw === 6) &&
      new Set(meal.delayedFlaws).size === meal.delayedFlaws.length));
}
function validOperation(value: unknown): value is OperationRecord {
  if (!object(value)) return false;
  if(value.harvestBody!==undefined){
    const stamp=value.harvestBody;
    if(value.kind!=='harvest'||!object(stamp)||typeof stamp.system!=='string'||!['hamund','heliana','kibbles'].includes(String(stamp.system))||
      ![stamp.body,stamp.donor,stamp.method].every(x=>typeof x==='string'&&x.trim())||
      (stamp.override!==undefined&&stamp.override!==true))return false;
  }
  if (value.hamundV3SpellHarvest !== undefined) {
    const spell = value.hamundV3SpellHarvest;
    if (value.kind !== 'harvest' || typeof value.subjectId !== 'string' || !value.subjectId.startsWith('hamund-v3-') || !object(spell) ||
        typeof spell.character !== 'string' || !spell.character.trim() || typeof spell.spell !== 'string' || !spell.spell.trim() ||
        !finiteNonnegative(spell.challenge) || spell.challenge > 30 || !finiteNonnegative(spell.total) || spell.total < spell.challenge ||
        !finiteNonnegative(spell.statblockPage) || !Number.isSafeInteger(spell.statblockPage) || spell.statblockPage < 1) return false;
  }
  if (value.hamundV3Mundane !== undefined) {
    const details = value.hamundV3Mundane;
    const terms = typeof value.subjectId === 'string' ? v3MundaneArmorTerms(value.subjectId) : undefined;
    if (!terms || !object(details) || details.formula !== 'dnd-2014-downtime' ||
        details.rawMaterialsGp !== terms.rawMaterialsGp || details.workdays !== terms.workdays ||
        !object(value.craftedResult) || value.craftedResult.ruleSetId !== 'hamund-v3-crafting' ||
        value.craftedResult.pdfPage !== 103 || value.craftedResult.storyCraft !== undefined ||
        value.craftingDetails !== undefined) return false;
  }
  if (value.hamundV3Scavenger !== undefined) {
    const retry = value.hamundV3Scavenger;
    if (value.kind !== 'harvest' || typeof value.id !== 'string' || !value.id.startsWith('hamund-v3-table:') ||
        !object(retry) || typeof retry.rowId !== 'string' || !retry.rowId.startsWith(String(value.subjectId) + '-') ||
        !Number.isSafeInteger(retry.disadvantageTotal) || !Array.isArray(value.changes) ||
        (retry.recoveredPriceGp !== undefined && retry.recoveredPriceGp !== null && !finiteNonnegative(retry.recoveredPriceGp)) ||
        (retry.recoveredPriceGp !== undefined) !== value.changes.some(change => object(change) && change.materialId === retry.rowId)) return false;
  }
  if(value.hamundV2Harvest!==undefined){
    const h=value.hamundV2Harvest;
    if(value.kind!=='harvest'||!object(h)||!Array.isArray(h.retryableRowIds)||
       (h.corpseKey!==undefined&&(typeof h.corpseKey!=='string'||!h.corpseKey.trim()))||
       !h.retryableRowIds.every(id=>typeof id==='string'&&id.startsWith(String(value.subjectId)+'-'))||
       (h.restoredFrom!==undefined&&(typeof h.restoredFrom!=='string'||!h.restoredFrom||h.retryableRowIds.length>0)))return false;
  }
  if(value.hagDisease!==undefined){
    const d=value.hagDisease;
    if(!object(d)||typeof d.id!=='string'||!d.id||typeof d.character!=='string'||!d.character.trim()||
       !object(d.state)||!['infected','recovering','recovered'].includes(String(d.state.phase))||
       ![d.state.daysInfected,d.state.temporaryChanges,d.state.permanentChanges].every(n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0))return false;
  }
  if(value.shieldReworkSourceId!==undefined&&(typeof value.shieldReworkSourceId!=='string'||!value.shieldReworkSourceId||value.subjectId!=='hamund-v2-craft-spellguard-shield'||value.kind!=='craft'||!value.craftedResult))return false;
  if(value.craftedResult!==undefined){
    const r=value.craftedResult;
    const v2=object(r)&&r.ruleSetId==='hamund-v2-crafting'&&r.bookId==='hamund-v2-ru';
    const v1=object(r)&&r.ruleSetId==='hamund-v1-crafting'&&r.bookId==='hamund-v1-ru';
    const v3=object(r)&&r.ruleSetId==='hamund-v3-crafting'&&r.bookId==='hamund-v3-ru';
    if (object(r) && r.initialUses !== undefined && (!v3 || typeof r.itemId !== 'string' ||
      typeof r.pdfPage !== 'number' || r.initialUses !== v3InitialItemUses(r.itemId, r.pdfPage))) return false;
    if (object(r) && r.initialCharges !== undefined) {
      if (!v3 || typeof r.itemId !== 'string' || typeof r.pdfPage !== 'number') return false;
      const die = v3InitialChargeDie(r.itemId, r.pdfPage);
      if (die ? !isV3ChargeRoll(r.initialCharges, die) : r.initialCharges !== v3InitialItemCharges(r.itemId, r.pdfPage)) return false;
    }
    const story=object(r)&&v3&&r.storyCraft===true&&Number(r.pdfPage)>=126&&Number(r.pdfPage)<=132;
    if(!object(r)||(r.storyCraft!==undefined&&!story)||(!v1&&!v2&&!v3)||value.kind!=='craft'||value.outcome!=='success'||typeof r.itemId!=='string'||!r.itemId.startsWith(v3?'hamund-v3-item-':v2?'hamund-v2-item-':'hamund-v1-item-')||typeof r.recipeId!=='string'||!r.recipeId.startsWith(v3?'hamund-v3-craft-':v2?'hamund-v2-craft-':'hamund-v1-craft-')||r.recipeId!==value.subjectId||typeof r.name!=='string'||!r.name.trim()||r.quantity!==1||!Number.isInteger(r.pdfPage)||Number(r.pdfPage)<1||Number(r.pdfPage)>(v3?164:v2?136:191)||(r.variant!==undefined&&typeof r.variant!=='string')||(r.itemChoice!==undefined&&typeof r.itemChoice!=='string')||(story?value.craftingDetails!==undefined:!object(value.craftingDetails)&&value.hamundV3Mundane===undefined))return false;
  }
  if(value.craftingDetails!==undefined){
    const d=value.craftingDetails;
    if(!object(d)||!value.craftedResult||d.ruleSetId!==(value.craftedResult as Record<string,unknown>).ruleSetId||!finiteNonnegative(d.workweeks)||d.workweeks===0||!finiteNonnegative(d.costGp)||(d.npcFeeGp!==undefined&&!finiteNonnegative(d.npcFeeGp))||(d.componentDeductionGp!==undefined&&!finiteNonnegative(d.componentDeductionGp))||typeof d.profession!=='string'||!Array.isArray(d.sourceRulePages)||d.sourceRulePages.join(',')!==(value.shieldReworkSourceId!==undefined?'66,67,71':d.ruleSetId==='hamund-v3-crafting'?'100,101,102':d.ruleSetId==='hamund-v2-crafting'?'66,67,68':'147,148,149'))return false;
  }
  return typeof value.id === 'string' && value.id.length > 0 && ['harvest', 'craft', 'material-use', 'hag-disease', 'transfer', 'trade'].includes(String(value.kind)) && typeof value.campaignId === 'string' && typeof value.subjectId === 'string' && ['success', 'failure', 'partial'].includes(String(value.outcome)) && typeof value.timestamp === 'string' && typeof value.summary === 'string' && Array.isArray(value.changes) && value.changes.every(change => object(change) && typeof change.materialId === 'string' && typeof change.quantity === 'number' && Number.isFinite(change.quantity) && typeof change.unit === 'string' && validMusk(change.instance,change.materialId) && validHelianaBreathSac(change.instance,change.materialId) && validHelianaMeal(change.instance,change.materialId) && validHelianaCraftStages(change.instance, change.materialId) && validHelianaSocket(change.instance, change.materialId) && validHelianaCarrier(change.instance, change.materialId) && (change.materialName === undefined || typeof change.materialName === 'string'));
}
export function parseWorkspace(input: string): WorkspaceState {
  let raw: unknown;
  try { raw = JSON.parse(input); } catch { throw new Error('Файл не является корректным JSON'); }
  if (!object(raw) || raw.version !== 1 || !Array.isArray(raw.campaigns)) throw new Error('Неподдерживаемый формат данных');
  const campaigns: CampaignInventory[] = [];
  const campaignIds = new Set<string>();
  const operationIds = new Set<string>();
  for (const value of raw.campaigns) {
    if (!object(value) || typeof value.id !== 'string' || !value.id || typeof value.name !== 'string' || !value.name.trim() || !Array.isArray(value.entries) || !Array.isArray(value.history)) throw new Error('Повреждённая запись кампании');
    if (campaignIds.has(value.id)) throw new Error('Повторяется ID кампании');
    campaignIds.add(value.id);
    if (!value.entries.every(validLine) || !value.history.every(validOperation)) throw new Error('Повреждённый материал или история');
    const entries = value.entries as InventoryLine[];
    if (new Set(entries.map(lineKey)).size !== entries.length) throw new Error('Повторяется материал инвентаря');
    if (value.archived !== undefined && value.archived !== true) throw new Error('Повреждён статус архива кампании');
    const enabledSystems = value.gameSystems;
    if (enabledSystems !== undefined && (!Array.isArray(enabledSystems) ||
      !enabledSystems.every(system=>gameSystems.some(known=>known===system)) ||
      new Set(enabledSystems).size !== enabledSystems.length)) throw new Error('Повреждены настройки игровых систем');
    const characters = value.characters;
    if (characters !== undefined && (!Array.isArray(characters) || !characters.every(character =>
      object(character) && typeof character.id === 'string' && !!character.id.trim() &&
      typeof character.name === 'string' && !!character.name.trim() && Array.isArray(character.entries) &&
      character.entries.every(validLine) && new Set(character.entries.map(lineKey)).size === character.entries.length
    ) || new Set(characters.map(character => character.id)).size !== characters.length)) throw new Error('Повреждены персонажи или их запасы');
    const allEntries = [...entries, ...(characters ?? []).flatMap(character => character.entries)];
    const instanceIds = allEntries.flatMap(line => line.instance ? [line.instance.id] : []);
    const looseInstances = new Set(instanceIds);
    if (looseInstances.size !== instanceIds.length && characters?.some(character => character.entries.some((line: InventoryLine) => line.instance))) {
      throw new Error('Один экземпляр записан в нескольких запасах');
    }
    const socketedInstances = new Set<string>();
    for (const line of allEntries) {
      const insert = line.instance?.helianaSocket?.item.instance;
      if (!insert) continue;
      if (looseInstances.has(insert.id) || socketedInstances.has(insert.id)) throw new Error('Одна вставка Heliana записана несколько раз');
      socketedInstances.add(insert.id);
    }
    const history = value.history as OperationRecord[];
    const campaignOperations = new Map(history.map(operation => [operation.id, operation]));
    const reworkedShields = new Set<string>();
    for (const operation of history) {
      const sourceId = operation.shieldReworkSourceId;
      if (sourceId !== undefined) {
        const source = campaignOperations.get(sourceId);
        if (source?.craftedResult?.recipeId !== 'hamund-v2-craft-antimagic-shield' ||
            source.kind !== 'craft' || source.campaignId !== value.id || reworkedShields.has(sourceId)) {
          throw new Error('Исходный Антимагический Щит отсутствует или использован повторно');
        }
        reworkedShields.add(sourceId);
      }
      if (operation.campaignId !== value.id || operationIds.has(operation.id)) throw new Error('Повторяется или неверно привязана операция');
      operationIds.add(operation.id);
    }
    const divineSupplies = value.divineSupplies;
    if (divineSupplies !== undefined) {
      if (!Array.isArray(divineSupplies)) throw new Error('Повреждены призванные припасы');
      const ids = new Set<string>();
      for (const batch of divineSupplies as RecordedDivineSupplyBatch[]) {
        if (!batch || typeof batch.id !== 'string' || !batch.id.trim() || ids.has(batch.id) ||
            (batch.filled === 0 && batch.lastFilledAt !== undefined) ||
            (batch.filled > 0 && (typeof batch.lastFilledAt !== 'number' || batch.lastFilledAt - batch.summonedAt >= 60))) {
          throw new Error('Повреждена партия призванных припасов');
        }
        divineSupplyStock(batch, batch.lastFilledAt ?? batch.summonedAt);
        ids.add(batch.id);
      }
    }
    const hamundV3Trophies = value.hamundV3Trophies;
    if (hamundV3Trophies !== undefined) {
      if (!Array.isArray(hamundV3Trophies)) throw new Error('Повреждён реестр трофеев');
      const assigned = new Map<string, Set<string>>();
      for (const trophy of hamundV3Trophies) {
        if (!object(trophy) || typeof trophy.character !== 'string' || !trophy.character.trim() ||
            typeof trophy.harvestId !== 'string' || typeof trophy.materialId !== 'string' ||
            typeof trophy.creatureType !== 'string' || !trophy.creatureType.trim() ||
            typeof trophy.weightLb !== 'number' || !Number.isFinite(trophy.weightLb) || trophy.weightLb < 0 || trophy.weightLb >= 10) throw new Error('Повреждён трофей');
        const harvest = campaignOperations.get(trophy.harvestId);
        const quantity = harvest?.kind === 'harvest' ? harvest.changes.find(change => change.materialId === trophy.materialId)?.quantity ?? 0 : 0;
        const key = JSON.stringify([trophy.harvestId, trophy.materialId]);
        const characters = assigned.get(key) ?? new Set<string>();
        if (characters.has(trophy.character) || characters.size >= quantity) throw new Error('Отсутствует или повторяется добыча трофея');
        characters.add(trophy.character);
        assigned.set(key, characters);
      }
    }
    campaigns.push({ id: value.id, name: value.name.trim(), entries: entries.map(x => ({ ...x })), history: history.map(x => ({ ...x, changes: x.changes.map(c => ({ ...c })) })), ...(value.archived === true ? { archived: true } : {}), ...(enabledSystems === undefined ? {} : { gameSystems: enabledSystems }), ...(characters === undefined ? {} : { characters }), ...(divineSupplies === undefined ? {} : { divineSupplies }), ...(hamundV3Trophies === undefined ? {} : { hamundV3Trophies }) });
  }
  if (raw.selectedCampaignId !== undefined && (typeof raw.selectedCampaignId !== 'string' || !campaignIds.has(raw.selectedCampaignId))) throw new Error('Выбранная кампания не найдена');
  return { version: 1, campaigns, selectedCampaignId: campaigns.find(campaign=>campaign.id===raw.selectedCampaignId && !campaign.archived)?.id };
}
export function exportWorkspace(state: WorkspaceState): string { return JSON.stringify(parseWorkspace(JSON.stringify(state)), null, 2); }
function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB недоступна в этом браузере'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Не удалось открыть IndexedDB'));
  });
}
export async function loadWorkspace(): Promise<WorkspaceState> {
  const db = await openDatabase();
  try {
    const raw = await new Promise<unknown>((resolve, reject) => {
      const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Не удалось прочитать данные'));
    });
    return raw === undefined ? emptyWorkspace() : parseWorkspace(JSON.stringify(raw));
  } finally { db.close(); }
}
export async function saveWorkspace(state: WorkspaceState): Promise<void> {
  const validated = parseWorkspace(JSON.stringify(state));
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).put(validated, key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(new Error('Не удалось сохранить данные в IndexedDB'));
      transaction.onabort = () => reject(new Error('Сохранение было отменено браузером'));
    });
  } finally { db.close(); }
}
