import { privateTable } from "../privateRuntime/tables";
import type { Material, WorkspaceState } from '../types/catalog';
import { applyHarvest,updateLine } from '../features/engine';
import { corpseFlowerMuskId, evaluateV3Harvest, ironCobraVenomId, ironCobraVenomVariants, v3HarvestDifficulty, v3HarvestMinutes, type V3HarvestAttempt } from './hamundVol3';
import { v3HarvestSize } from '../data/hamundV3HarvestSizes';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';
import { v3CorpseKeys } from './hamundV3Corpse';
import { v3Clockworks } from './hamundV3Clockwork';
import { v3SpellHarvest } from './hamundV3SpellHarvest';
import { divineSupplyStock, fillDivineSupplies, type DivineSupplyKind } from './hamundV3DivineSupplies';

export function summonV3Supplies(state: WorkspaceState, campaignId: string, id: string, kind: DivineSupplyKind, summonedAt: number): WorkspaceState {
  const campaign = state.campaigns.find(c => c.id === campaignId);
  if (!campaign || !id.trim()) throw new Error('Укажите кампанию и отметку призыва');
  const prior = campaign.divineSupplies?.find(batch => batch.id === id);
  if (prior) {
    if (prior.kind !== kind || prior.summonedAt !== summonedAt) throw new Error('Отметка уже принадлежит другому призыву');
    return state;
  }
  const batch = { id, kind, summonedAt, filled: 0 };
  divineSupplyStock(batch, summonedAt);
  return { ...state, campaigns: state.campaigns.map(c => c !== campaign ? c : { ...c, divineSupplies: [...(c.divineSupplies ?? []), batch] }) };
}

export const v3PaperId='hamund-v3-tool-spirit-paper';
export const v3VialId='hamund-v3-tool-enchanted-vial';

export function setCorpseFlowerMuskAge(state: WorkspaceState, campaignId: string, instanceId: string, daysSinceDeath: number): WorkspaceState {
  const line = state.campaigns.find(c => c.id === campaignId)?.entries.find(e =>
    e.materialId === corpseFlowerMuskId && e.ruleSetId === 'hamund-v3' && e.sourceBookId === 'hamund-v3-ru' && e.instance?.id === instanceId);
  const age = line?.instance?.corpseFlowerMusk;
  if (!line?.instance || !age || !Number.isFinite(daysSinceDeath) || daysSinceDeath < age.daysSinceDeath) {
    throw new Error('Укажите прошедшее игровое время для флакона с подтверждённым сроком');
  }
  if (age.daysSinceDeath === daysSinceDeath) return state;
  return updateLine(state,campaignId,{...line,instance:{...line.instance,corpseFlowerMusk:{...age,daysSinceDeath}}});
}
export const v3DemonLordWeapons = privateTable<Map<string, { name: string; englishPdfPage: number; }>>("src/rulesets/hamundV3Inventory.ts#v3DemonLordWeapons@ce48c1f06874");
export function v3WeaponOperationId(campaignId: string, corpseMarker: string) {
  return v3CorpseKeys(campaignId, corpseMarker).table.replace('hamund-v3-table:', 'hamund-v3-weapon:');
}

export function confirmV3WeaponLoot(state: WorkspaceState, campaignId: string, monsterId: string,
  corpseMarker: string, now: string): WorkspaceState {
  const weapon = v3DemonLordWeapons.get(monsterId);
  if (!weapon) throw new Error('Для этого существа оружие в таблице добычи не указано');
  const operationId = v3WeaponOperationId(campaignId, corpseMarker);
  const prior = state.campaigns.find(c => c.id === campaignId)?.history.find(h => h.id === operationId);
  if (prior && prior.subjectId !== monsterId) throw new Error('Эта отметка уже использована для оружия другого существа');
  const materialId = monsterId + '-weapon';
  const line = {materialId, materialName:weapon.name, quantity:1, unit:'шт.',
    sourceBookId:'hamund-v3-ru', ruleSetId:'hamund-v3',
    note:'Готовое оружие · Хамунд III EN, PDF ' + weapon.englishPdfPage};
  const material: Material = {id:materialId, name:{ru:weapon.name,en:weapon.name}, origin:'user-import',
    source:{bookId:line.sourceBookId,section:line.note}, category:'Готовое оружие', harvestEntryIds:[], recipeIds:[]};
  return applyHarvest(state,campaignId,operationId,{
    monsterId, monsterName:weapon.name+' · '+line.note, outcome:'success',lines:[line],details:[],
  },{materials:[material]},now);
}
const isPaper=(e:WorkspaceState['campaigns'][number]['entries'][number])=>
  e.materialId===v3PaperId&&e.ruleSetId==='hamund-v3'&&e.sourceBookId==='hamund-v3-ru'&&e.unit==='лист'&&!e.instance;
export const isV3Vial=(e:WorkspaceState['campaigns'][number]['entries'][number])=>
  e.materialId===v3VialId&&e.ruleSetId==='hamund-v3'&&e.sourceBookId==='hamund-v3-ru'&&e.unit==='флакон'&&!e.instance;

export function setV3VialStock(state: WorkspaceState, campaignId: string, quantity: number): WorkspaceState {
  if (!Number.isSafeInteger(quantity) || quantity < 0) throw new Error('Укажите целое число свободных флаконов');
  const line = {materialId:v3VialId,materialName:'Свободный зачарованный флакон · том III',
    ruleSetId:'hamund-v3',sourceBookId:'hamund-v3-ru',unit:'флакон',quantity};
  const updated = updateLine(state, campaignId, line);
  if (quantity > 0) return updated;
  // A recorded zero keeps stock tracking enabled.
  return {...updated,campaigns:updated.campaigns.map(campaign=>campaign.id===campaignId
    ? {...campaign,entries:[...campaign.entries,line]} : campaign)};
}

export function confirmV3Harvest(state: WorkspaceState, campaignId: string, operationId: string,
  rows:readonly VerifiedV3Row[], attempt: V3HarvestAttempt, now: string,
  summoned?: { id: string; filledAt: number },
  spell?: { challengeLabel?: string; character: string; spell: string; statblockPage: number; featureConfirmed: boolean; innateConfirmed: boolean }): WorkspaceState {
  if (v3Clockworks.has(attempt.monsterId) && !attempt.corpseId?.trim()) {
    throw new Error('EN PDF 14: укажите отметку заводного механизма');
  }
  if (attempt.corpseId !== undefined) {
    const keys = v3CorpseKeys(campaignId, attempt.corpseId);
    if (state.campaigns.find(c=>c.id===campaignId)?.history.some(record=>record.id===keys.clockwork&&record.outcome==='success')) {
      throw new Error('EN PDF 14: механизм сохранён целиком для ремонта');
    }
    if (state.campaigns.find(c => c.id === campaignId)?.history.some(record => record.id === keys.unlisted)) {
      throw new Error('PDF5: разделка этой туши уже записана в форме части вне таблицы');
    }
    operationId = keys.table;
  }
  const prior=state.campaigns.flatMap(c=>c.history).find(h=>h.id===operationId);
  if(prior){
    if(prior.campaignId!==campaignId||prior.subjectId!==attempt.monsterId||prior.kind!=='harvest'){
      throw new Error('ID операции принадлежит другому действию');
    }
    return state;
  }
  const campaign=state.campaigns.find(c=>c.id===campaignId);
  if(!campaign)throw new Error('Выберите кампанию');
  const paper=campaign.entries.find(isPaper);
  const vial=campaign.entries.find(isV3Vial);
  const batch = summoned && campaign.divineSupplies?.find(b => b.id === summoned.id);
  if (summoned && (!batch || batch.kind === 'dagger' || batch.kind === 'paper' && !attempt.paper || batch.kind === 'vial' && !attempt.vial || summoned.filledAt < (batch.lastFilledAt ?? batch.summonedAt))) {
    throw new Error('Выберите подходящую партию и укажите время заполнения');
  }
  const temporaryStock = batch && summoned ? divineSupplyStock(batch, summoned.filledAt).available : 0;
  if (summoned && !temporaryStock) throw new Error('В партии больше нет доступной призванной тары');
  const result=evaluateV3Harvest(rows,{...attempt,
    paper:attempt.paper&&{...attempt.paper,stock:(paper?.quantity??0)+(batch?.kind==='paper'?temporaryStock:0)},
    vial:attempt.vial&&{...attempt.vial,stock:batch?.kind==='vial'?(vial?.quantity??0)+temporaryStock:vial?.quantity},
  });
  const rolled = !attempt.devourPrey && attempt.total !== undefined && rows.some(row =>
    attempt.rowIds.includes(row.id) && row.dc !== null && row.container !== 'spirit-paper');
  const harvestedSpell = spell && v3SpellHarvest(attempt.monsterId, spell.challengeLabel,
    rolled ? attempt.total! + (attempt.guidedHandsWisdomModifier ?? 0) : undefined, spell);
  const temporarySpent = Math.min(temporaryStock, batch?.kind === 'paper' ? result.paperSpent : result.vialSpent);
  const paperSpent = result.paperSpent - (batch?.kind === 'paper' ? temporarySpent : 0);
  const vialSpent = result.vialSpent - (batch?.kind === 'vial' ? temporarySpent : 0);
  const byId=new Map(rows.map(row=>[row.id,row]));
  const materials:Material[]=result.loot.map(line=>{
    const row=byId.get(line.id)!;
    return {id:row.id,name:{ru:row.name},origin:'user-import',source:{bookId:row.bookId,page:row.source.printedPage},
      category:'Компонент',harvestEntryIds:[row.id],recipeIds:[]};
  });
  const next=applyHarvest(state,campaignId,operationId,{
    monsterId:attempt.monsterId,monsterName:attempt.devourPrey
      ? 'Пожирание добычи · EN PDF 118 · '+(rows.find(row=>row.monsterId===attempt.monsterId)?.monsterName??attempt.monsterId)
      : rows.find(row=>row.monsterId===attempt.monsterId)?.monsterName,
    outcome:!result.loot.length?'failure':result.loot.length<attempt.rowIds.length?'partial':'success',
    lines:result.loot.map(line=>({materialId:line.id,materialName:line.id==='hamund-v3-steel-predator-target-spoor'
      ? byId.get(line.id)!.name+' · '+attempt.steelPredatorSpoor!.description.trim()
      : line.id===ironCobraVenomId ? byId.get(line.id)!.name+' · '+ironCobraVenomVariants[attempt.ironCobraVenomRoll!-1]
      : line.id===corpseFlowerMuskId ? byId.get(line.id)!.name+' · срок '+attempt.corpseFlowerMusk!.shelfLifeDays+' дн. от гибели, при сборе прошло '+attempt.corpseFlowerMusk!.daysSinceDeath+' дн.'
      : byId.get(line.id)!.name,
      quantity:line.quantity,unit:line.unit,ruleSetId:'hamund-v3',sourceBookId:'hamund-v3-ru',
      ...(line.id==='hamund-v3-steel-predator-target-spoor'
        ? {instance:{id:operationId,charges:0}}
        : line.uses||line.id===corpseFlowerMuskId?{instance:{id:operationId,charges:line.uses??1,
          ...(line.id===corpseFlowerMuskId?{corpseFlowerMusk:{...attempt.corpseFlowerMusk!}}:{})}}:{})})),details:[],
  },{materials},now);
  const timingSize = attempt.harvestGiftsSize ?? attempt.harvestTimingSize ?? v3HarvestSize(attempt.monsterId);
  const timings = !attempt.devourPrey && timingSize ? rows.flatMap(row => {
    if (!attempt.rowIds.includes(row.id) || row.container === 'spirit-paper' || row.dc === null) return [];
    const dc = v3HarvestDifficulty(row, attempt.feyCatcherWeaponKill === true, !!attempt.skinWalkerRows?.includes(row.id),
      !!attempt.harvestGiftsSize, attempt.corpseCondition)!;
    return [`${row.name}: ${v3HarvestMinutes(dc,timingSize)} мин`];
  }) : [];
  if(!result.paperSpent&&!result.vialSpent&&!attempt.scavengerRetry&&!harvestedSpell&&!result.dangerousFailures.length&&!timings.length)return next;
  const recoveredRow=result.recoveredId?byId.get(result.recoveredId):undefined;
  const retrySummary=attempt.scavengerRetry
    ? ' · Падальщик PDF143: '+(recoveredRow
      ? recoveredRow.name+' · половина обычной цены'+(recoveredRow.priceGp===null?'':' ('+recoveredRow.priceGp/2+' зм)')
      : 'повтор провален')
    : '';
  return {...next,campaigns:next.campaigns.map(c=>c.id!==campaignId?c:{...c,
    ...(batch&&summoned&&temporarySpent?{divineSupplies:c.divineSupplies?.map(b=>b.id===batch.id
      ?{...b,...fillDivineSupplies(batch,temporarySpent,summoned.filledAt),lastFilledAt:summoned.filledAt}:b)}:{}),
    entries:c.entries.map(e=>isPaper(e)?{...e,quantity:e.quantity-paperSpent}:
      isV3Vial(e)?{...e,quantity:e.quantity-vialSpent}:e),
    history:c.history.map(h=>h.id!==operationId?h:{...h,summary:h.summary+retrySummary+
      (temporarySpent?' · EN PDF 111: призванная тара ×'+temporarySpent+' · '+batch?.id:'')+
      (harvestedSpell?' · Добыча заклинаний: '+harvestedSpell.spell+' · '+harvestedSpell.character+' · до следующего продолжительного отдыха':'')+
      (result.dangerousFailures.length?' · Опасные материалы (EN PDF 7): '+result.dangerousFailures.map(id=>byId.get(id)!.name).join(', ')+' · эффект на разделывающего разрешает мастер':''),
      ...(harvestedSpell ? { hamundV3SpellHarvest: harvestedSpell } : {}),
      ...(attempt.scavengerRetry?{hamundV3Scavenger:{...attempt.scavengerRetry,
        ...(recoveredRow?{recoveredPriceGp:recoveredRow.priceGp===null?null:recoveredRow.priceGp/2}:{})}}:{}),
      ...(result.paperSpent||timings.length?{duration:[
        ...(timings.length?['По компонентам · EN PDF 5: '+timings.join(' · ')]:[]),
        ...(result.paperSpent?['10 мин · духовная бумага · PDF133']:[]),
      ].join(' / ')}:{}),
      changes:[...h.changes,
        ...(paperSpent?[{materialId:v3PaperId,materialName:'Духовная бумага · том III',unit:'лист',quantity:-paperSpent}]:[]),
        ...(vialSpent?[{materialId:v3VialId,materialName:'Свободный зачарованный флакон · том III',unit:'флакон',quantity:-vialSpent}]:[]),
      ]}),
  })};
}
