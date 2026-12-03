import { privateTable } from "../privateRuntime/tables";
import { hamundCumulativeLoot } from './bookRules';

/** Optional decomposition guidance, Hamund III EN PDF 6. */
export function v3CorpseDecomposition(hoursSinceDeath: number): readonly string[] {
  if (!Number.isFinite(hoursSinceDeath) || hoursSinceDeath < 0) throw new Error('Укажите неотрицательное игровое время');
  if (hoursSinceDeath >= 168) return ['шкура', 'кровь', 'все мягкие ткани, включая глаза и внутренние органы'];
  if (hoursSinceDeath >= 72) return ['шкура', 'кровь', 'глаза и другие мягкие ткани, подверженные ранней порче', 'внутренние органы'];
  if (hoursSinceDeath >= 24) return ['шкура', 'кровь', 'глаза и другие мягкие ткани, подверженные ранней порче'];
  return hoursSinceDeath >= 1 ? ['шкура'] : [];
}

export interface V3HarvestRow {
  id: string;
  monsterId: string;
  dc: number | null;
  quantity: number;
  unit: string;
  container?: 'enchanted-vial' | 'spirit-paper';
  uses?: number;
  collectionPlane?: 'abyss' | 'nine-hells' | 'gehenna';
  requiresPhoenixInvestigation?: true;
  requiresLightningDischarge?: true;
  repeatSpiritCollection?: true;
}

export interface V3HarvestAttempt {
  monsterId: string;
  corpseId?: string;
  scavengerRetry?: { rowId: string; disadvantageTotal: number };
  total?: number;
  slainInAbyss?: boolean;
  slainInNineHells?: boolean;
  slainInGehenna?: boolean;
  phoenixInvestigationTotal?: number;
  larvaMageSwarmDestroyed?: boolean;
  eidolonStatueConfirmed?: boolean;
  lightningDischargeAvailableAtDeath?: boolean;
  gmApprovedRows?: readonly string[];
  firstAttemptConfirmed: boolean;
  bloodletterRows?: readonly string[];
  feyCatcherWeaponKill?: boolean;
  skinWalkerRows?: readonly string[];
  harvestGiftsSize?: 'standard' | 'huge' | 'gargantuan';
  harvestTimingSize?: NonNullable<V3HarvestAttempt['harvestGiftsSize']>;
  guidedHandsWisdomModifier?: number;
  corpseCondition?: 'damaged' | 'pristine';
  vial?: { startedWithinMinute: boolean; stock?: number };
  paper?: { startedWithinMinute: boolean; completedTenMinutes: boolean; stock: number; totals: Record<string, number>; repeatedTotals?: Record<string, readonly number[]> };
  rowIds: readonly string[];
  steelPredatorSpoor?: { intact: boolean; description: string };
  ironCobraVenomRoll?: number;
  corpseFlowerMusk?: { shelfLifeDays: number; daysSinceDeath: number };
  devourPrey?: boolean;
  dangerousRows?: readonly string[];
}

/** PDF 5 and 133. Containers require separate timing; paper uses Religion per component. */
export function v3HarvestDifficulty(row: V3HarvestRow, feyCatcherWeaponKill: boolean, skinWalker = false, harvestGifts = false,
  condition?: V3HarvestAttempt['corpseCondition']): number | null {
  if (row.dc === null || row.container === 'spirit-paper') return row.dc;
  const base = skinWalker ? Math.min(row.dc, 10) : row.dc;
  const conditionAdjustment = condition === 'damaged' ? 5 : condition === 'pristine' ? -5 : 0;
  return base + conditionAdjustment - (feyCatcherWeaponKill ? 5 : 0) - (harvestGifts ? 5 : 0);
}

export function v3HarvestGiftMinutes(dc: number, size: NonNullable<V3HarvestAttempt['harvestGiftsSize']>): number {
  return v3HarvestMinutes(dc - 5, size);
}

/** English PDF 5: time per ordinary material, in minutes. */
export function v3HarvestMinutes(dc: number, size: NonNullable<V3HarvestAttempt['harvestGiftsSize']>): number {
  const adjusted = Math.max(0, dc);
  if (size === 'huge') return adjusted;
  if (size === 'gargantuan') return adjusted * 2;
  return adjusted / 5;
}
export function v3AdvantageTotal(first: number, second: number, modifier: number): number | undefined {
  if (![first, second].every(roll => Number.isInteger(roll) && roll >= 1 && roll <= 20) ||
      !Number.isSafeInteger(modifier)) return undefined;
  return Math.max(first, second) + modifier;
}

export const ironCobraVenomId='hamund-v3-iron-cobra-artificial-venom';
export const corpseFlowerMuskId='hamund-v3-corpse-flower-musk';
export const ironCobraVenomVariants=privateTable<readonly [string, string, string]>("src/rulesets/hamundVol3.ts#ironCobraVenomVariants@c1f6c96068c2");

export function evaluateV3Harvest(rows: readonly V3HarvestRow[], attempt: V3HarvestAttempt) {
  if (!attempt.firstAttemptConfirmed) throw new Error('PDF5: подтвердите пригодность туши и первую попытку');
  const ids = new Set(attempt.rowIds);
  if (attempt.devourPrey && (!attempt.corpseId?.trim() || attempt.corpseCondition==='damaged' || attempt.scavengerRetry)) {
    throw new Error(privateTable<string>("src/rulesets/hamundVol3.ts#text@79d1c9fe14b2ea9d"));
  }
  if (ids.has(corpseFlowerMuskId)) {
    const musk=attempt.corpseFlowerMusk;
    if (!musk || !Number.isInteger(musk.shelfLifeDays) || musk.shelfLifeDays<2 || musk.shelfLifeDays>8 ||
        !Number.isFinite(musk.daysSinceDeath) || musk.daysSinceDeath<0) {
      throw new Error('EN PDF 16: введите результат 2к4 и игровые дни после гибели Трупного Цветка');
    }
    if (musk.daysSinceDeath>=musk.shelfLifeDays) throw new Error('EN PDF 16: мускус уже утратил свойства');
  }
  if (ids.has(ironCobraVenomId) && ![1,2,3].includes(attempt.ironCobraVenomRoll??0)) {
    throw new Error('EN PDF 14: введите результат случайного выбора разновидности яда (1–3)');
  }
  if (ids.has('hamund-v3-steel-predator-target-spoor')) {
    const spoor = attempt.steelPredatorSpoor;
    if (!spoor?.intact || !spoor.description.trim() || spoor.description.trim().length > 160 ||
        !attempt.corpseId?.trim() || attempt.corpseCondition === 'damaged') {
      throw new Error(privateTable<string>("src/rulesets/hamundVol3.ts#text@64554245c9d1b422"));
    }
  }
  const selected = rows.filter(row => ids.has(row.id));
  if (!ids.size || ids.size!==attempt.rowIds.length || selected.length!==ids.size || new Set(selected.map(row=>row.id)).size!==ids.size ||
      selected.some(row=>row.monsterId!==attempt.monsterId || !row.id.startsWith(attempt.monsterId+'-') ||
        (row.dc===null?!row.collectionPlane:!Number.isSafeInteger(row.dc)||row.dc<1)||!Number.isFinite(row.quantity)||row.quantity<=0||!row.unit.trim() ||
        row.uses!==undefined&&(!Number.isSafeInteger(row.uses)||row.uses<1||row.quantity!==1))) {
    throw new Error('Выберите проверенные компоненты одной туши');
  }
  if (selected.some(row => row.collectionPlane === 'abyss') && attempt.slainInAbyss !== true) {
    throw new Error('PDF16: для разделки демон должен быть убит в Бездне');
  }
  if (selected.some(row=>row.requiresPhoenixInvestigation) &&
      (!Number.isFinite(attempt.phoenixInvestigationTotal) || attempt.phoenixInvestigationTotal!<15)) {
    throw new Error(privateTable<string>("src/rulesets/hamundVol3.ts#text@ebde771a6db2657e"));
  }
  if (selected.some(row => row.collectionPlane === 'nine-hells') && attempt.slainInNineHells !== true) {
    throw new Error('PDF40: для разделки дьявол должен быть убит в Девяти Кругах Преисподней');
  }
  if (selected.some(row=>row.requiresLightningDischarge) && attempt.lightningDischargeAvailableAtDeath!==true) {
    throw new Error(privateTable<string>("src/rulesets/hamundVol3.ts#text@b7798bdf7299736a"));
  }
  if (attempt.monsterId==='hamund-v3-star-spawn-larva-mage' && attempt.larvaMageSwarmDestroyed!==true) {
    throw new Error('PDF70: сначала уничтожьте рой, оставшийся после превращения личиночного мага');
  }
  if (selected.some(row => row.collectionPlane === 'gehenna') && attempt.slainInGehenna !== true) {
    throw new Error('PDF94: кроме ихора, добыча юголота доступна только при смерти в Геенне');
  }
  if (ids.has('hamund-v3-eidolon-enchanted-rubble') && attempt.eidolonStatueConfirmed !== true) {
    throw new Error(privateTable<string>("src/rulesets/hamundVol3.ts#text@de40e41455679dcb"));
  }
  const discretionary = selected.filter(row=>row.dc===null);
  if (discretionary.some(row=>!attempt.gmApprovedRows?.includes(row.id))) {
    throw new Error('PDF24/48: мастер должен разрешить добычу выбранной части');
  }
  const numeric = selected.filter(row=>row.dc!==null);
  const spirit = numeric.filter(row=>row.container==='spirit-paper');
  const ordinary = numeric.filter(row=>row.container!=='spirit-paper');
  const skinWalkerRows = new Set(attempt.skinWalkerRows);
  if ([...skinWalkerRows].some(id => !ordinary.some(row => row.id === id && !row.container))) {
    throw new Error('PDF145: выберите кожу, шкуру или мех среди компонентов обычной разделки');
  }
  const bloodletterRows = new Set(attempt.bloodletterRows);
  if ([...bloodletterRows].some(id => !ordinary.some(row => row.id === id && row.uses === undefined))) {
    throw new Error('PDF136: выберите кровь среди компонентов обычной разделки');
  }
  if (!attempt.devourPrey&&ordinary.length&&!Number.isFinite(attempt.total)) throw new Error('PDF5: введите итог разделки');
  if (attempt.guidedHandsWisdomModifier!==undefined&&
      (!ordinary.length||!Number.isSafeInteger(attempt.guidedHandsWisdomModifier))) {
    throw new Error(privateTable<string>("src/rulesets/hamundVol3.ts#text@d6f5fdadbd1fd415"));
  }
  const ordinaryTotal=(attempt.total??0)+(attempt.guidedHandsWisdomModifier??0);
  if (ordinary.some(row=>row.container==='enchanted-vial')&&!attempt.vial?.startedWithinMinute) {
    throw new Error('PDF133: подтвердите флакон и сбор в первую минуту');
  }
  const paper=attempt.paper;
  if (spirit.length&&(!paper?.startedWithinMinute||!paper.completedTenMinutes||
      !Number.isSafeInteger(paper.stock)||paper.stock<1||
      !attempt.devourPrey&&spirit.some(row=>!row.repeatSpiritCollection&&!Number.isFinite(paper.totals?.[row.id])))) {
    throw new Error(privateTable<string>("src/rulesets/hamundVol3.ts#text@d11c24bd3d6b97bc"));
  }
  const repeatLoot = spirit.filter(row=>row.repeatSpiritCollection&&!attempt.devourPrey).flatMap(row=>{
    const totals = paper?.repeatedTotals?.[row.id];
    if (!totals?.length || totals.some(total=>!Number.isSafeInteger(total))) {
      throw new Error('PDF65–66: введите результаты последовательных проверок Религии');
    }
    const failure = totals.findIndex((total,index)=>total<row.dc!+2*index);
    if (failure>=0&&failure!==totals.length-1) throw new Error('PDF65–66: сбор прекращается при первом провале');
    const quantity = failure<0?totals.length:failure;
    return quantity?[{id:row.id,quantity,unit:row.unit}]:[];
  });
  const loot=attempt.devourPrey?numeric.map(({id,quantity,unit})=>({id,quantity,unit})):hamundCumulativeLoot(
    numeric.filter(row=>!row.repeatSpiritCollection).map(row=>({
      ...row,dc:v3HarvestDifficulty(row,attempt.feyCatcherWeaponKill===true,skinWalkerRows.has(row.id),!!attempt.harvestGiftsSize,attempt.corpseCondition)!,conditionSatisfied:true,
    })),
    row=>spirit.some(part=>part.id===row.id)?paper!.totals[row.id]:ordinaryTotal,
  );
  const retry=attempt.scavengerRetry;
  let recoveredId: string | undefined;
  if (retry) {
    const row=ordinary.find(part=>part.id===retry.rowId);
    if (!attempt.corpseId?.trim()||!row||loot.some(line=>line.id===row.id)||!Number.isSafeInteger(retry.disadvantageTotal)) {
      throw new Error('PDF143: укажите отметку туши, проваленную часть и итог повтора с помехой');
    }
    if (retry.disadvantageTotal>=v3HarvestDifficulty(row,attempt.feyCatcherWeaponKill===true,skinWalkerRows.has(row.id),!!attempt.harvestGiftsSize,attempt.corpseCondition)!) {
      loot.push({id:row.id,quantity:row.quantity,unit:row.unit});
      recoveredId=row.id;
    }
  }
  const paperSpent=[...loot,...repeatLoot].filter(line=>spirit.some(row=>row.id===line.id)).reduce((sum,line)=>sum+line.quantity,0);
  if (paperSpent>(paper?.stock??0)) throw new Error('PDF133: недостаточно листов для успешной добычи');
  const collected = [...loot,...repeatLoot,...discretionary.map(({id,quantity,unit})=>({id,quantity,unit}))].map(line=>({
      ...line,
      quantity:bloodletterRows.has(line.id)?line.quantity*2:line.quantity,
      uses:selected.find(row=>row.id===line.id)?.uses,
    }));
  const vialStock=attempt.vial?.stock;
  const vialSpent=vialStock===undefined?0:collected.filter(line=>ordinary.some(row=>row.id===line.id&&row.container==='enchanted-vial'))
    .reduce((sum,line)=>sum+line.quantity,0);
  if (vialStock!==undefined&&(!Number.isSafeInteger(vialStock)||vialStock<0||!Number.isSafeInteger(vialSpent)||vialSpent>vialStock)) {
    throw new Error('PDF133: недостаточно свободных зачарованных флаконов для успешной добычи');
  }
  const dangerousRows = attempt.dangerousRows ?? [];
  const dangerousFailures = numeric.filter(row => {
    if (attempt.devourPrey || !dangerousRows.includes(row.id)) return false;
    if (row.repeatSpiritCollection) return paper!.repeatedTotals![row.id].some((total,index) => total < row.dc! + 2 * index);
    const total = row.container === 'spirit-paper' ? paper!.totals[row.id] : ordinaryTotal;
    return total < v3HarvestDifficulty(row, attempt.feyCatcherWeaponKill === true, skinWalkerRows.has(row.id), !!attempt.harvestGiftsSize, attempt.corpseCondition)!;
  }).map(row => row.id);
  return {
    loot:collected,
    paperSpent,
    vialSpent,
    recoveredId,
    dangerousFailures,
  };
}
