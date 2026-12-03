import { privateTable } from "../privateRuntime/tables";
import { lineKey } from '../features/engine';
import type { InventoryLine, OperationRecord, WorkspaceState } from '../types/catalog';
import { resolveHelianaCraftQuirks } from './helianaCraftQuirks';
import { helianaArmourManufacturing, helianaConsumableBases, helianaCustomManufacturing, helianaManufacturingCategories, type HelianaCustomManufacturing, type HelianaConsumableBase, helianaManufacturingCheck, helianaToolAbilities, helianaWeaponTerms, type HelianaManufacturingTool, type HelianaWeaponRow } from './helianaManufacturing';

export const helianaSteelIngots = privateTable<{ readonly materialId: "heliana:refined:steel-ingots"; readonly materialName: string; readonly ruleSetId: "heliana"; readonly sourceBookId: "heliana-en-v2"; readonly unit: string; }>("src/rulesets/helianaManufacturingInventory.ts#helianaSteelIngots@43a2857cf588");

const longsword = privateTable<{ readonly materialId: "heliana:base:steel-longsword"; readonly materialName: string; readonly ruleSetId: "heliana"; readonly sourceBookId: "heliana-en-v2"; readonly unit: string; }>("src/rulesets/helianaManufacturingInventory.ts#longsword@dd12a23ce973");

export const helianaAlloyIngots = privateTable<{ readonly mithral: { readonly materialId: "heliana:refined:mithral-ingots"; readonly materialName: string; }; readonly adamantine: { readonly materialId: "heliana:refined:adamantine-ingots"; readonly materialName: string; }; }>("src/rulesets/helianaManufacturingInventory.ts#helianaAlloyIngots@f69ca5d2db70");
export type HelianaLongswordAlloy = keyof typeof helianaAlloyIngots;

// EN PDF 109, smith-made armour. Alloy units follow the ordinary base weight (PDF 126).
export const helianaSmithArmour = privateTable<{ readonly 'chain-shirt': { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; readonly 'scale-mail': { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; readonly breastplate: { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; readonly 'half-plate': { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; readonly 'ring-mail': { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; readonly 'chain-mail': { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; readonly splint: { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; readonly plate: { readonly name: string; readonly gp: number; readonly pounds: number; readonly dc: number; readonly hours: number; }; }>("src/rulesets/helianaManufacturingInventory.ts#helianaSmithArmour@45f5434dabca");
const otherArmourNames = privateTable<{ readonly padded: string; readonly leather: string; readonly 'studded-leather': string; readonly hide: string; readonly shield: string; }>("src/rulesets/helianaManufacturingInventory.ts#otherArmourNames@3661b3d0f77c");
export const helianaOrdinaryArmour = { ...helianaSmithArmour, ...otherArmourNames };
export type HelianaArmour = keyof typeof helianaOrdinaryArmour;
export function helianaArmourName(id: HelianaArmour) {
  const value = helianaOrdinaryArmour[id];
  return typeof value === 'string' ? value : value.name;
}
export type HelianaSmithArmour = keyof typeof helianaSmithArmour;

export function helianaAlloyStock(alloy: HelianaLongswordAlloy) {
  return { ...helianaAlloyIngots[alloy], ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2', unit: 'шт.' } as const;
}

export function helianaSmithStockDebit(gp: number, cpPerUnit: number, units: number) {
  const priceCp = Math.round(gp * 100);
  const spentCp = Math.round(units * cpPerUnit);
  if (!Number.isFinite(gp) || gp <= 0 || !Number.isSafeInteger(priceCp) || priceCp <= 0 ||
      priceCp / 100 !== gp ||
      !Number.isSafeInteger(cpPerUnit) || cpPerUnit <= 0 || !Number.isFinite(units) || units <= 0 ||
      !Number.isSafeInteger(spentCp) || spentCp / cpPerUnit !== units || spentCp > priceCp) {
    throw new Error('Количество выбранного сырья превышает стоимость изделия или недействительно');
  }
  return (priceCp - spentCp) / 100;
}

export function confirmHelianaSteelLongsword(
  state: WorkspaceState, campaignId: string, operationId: string,
  attempt: { checkTotal: number; hasSmithTools: boolean; hasForgeAndAnvil: boolean; hoursWorked: number;
    alloy?: HelianaLongswordAlloy; armour?: HelianaArmour; useDifficultMaterialsRule?: boolean; requireEquipment?: boolean; weapon?: HelianaWeaponRow; consumableBase?: HelianaConsumableBase; custom?: { category: HelianaCustomManufacturing; name: string; materialCp: number }; tommybow?: { reload: number; materialCp: number }; tool?: HelianaManufacturingTool; approvedStock?: { materialId: string; cpPerUnit: number; units: number } },
  now: string,
): WorkspaceState {
  if (attempt.alloy && !Object.hasOwn(helianaAlloyIngots, attempt.alloy)) throw new Error('Неизвестный сплав');
  if (attempt.armour && (!Object.hasOwn(helianaOrdinaryArmour, attempt.armour) ||
      (attempt.alloy && !Object.hasOwn(helianaSmithArmour, attempt.armour)))) {
    throw new Error('Неизвестный доспех');
  }
  const consumable = attempt.consumableBase;
  if (consumable && (!Object.hasOwn(helianaConsumableBases, consumable) ||
      attempt.weapon || attempt.armour || attempt.alloy || !attempt.tool)) throw new Error('Проверьте основу и инструмент');
  const consumableRule = consumable && helianaConsumableBases[consumable];
  const custom = attempt.custom;
  if (custom && (attempt.weapon || attempt.armour || attempt.alloy || consumable || !attempt.tool ||
      !Object.hasOwn(helianaCustomManufacturing, custom.category) || !custom.name.trim() ||
      !Number.isSafeInteger(custom.materialCp) || custom.materialCp <= 0)) throw new Error('Укажите изделие, стоимость сырья и инструмент');
  const customRule = custom && helianaManufacturingCategories[custom.category];
  const weapon = attempt.weapon;
  if (weapon && (attempt.armour || attempt.alloy ||
      !attempt.tool || !weapon.tools.includes(attempt.tool))) throw new Error('Проверьте оружие, материалы и подходящий инструмент');
  const weaponTerms = weapon && helianaWeaponTerms(weapon, attempt.tommybow);
  const armour = attempt.armour && helianaArmourManufacturing[attempt.armour];
  const armourTools: readonly HelianaManufacturingTool[] = armour ? armour.tools : [];
  const tool = attempt.tool ?? 'smith';
  const consumableTools: readonly HelianaManufacturingTool[] = consumableRule ? consumableRule.tools : [];
  if (consumableRule && !consumableTools.includes(tool)) throw new Error('Выберите инструмент из таблицы PDF 108 для этой основы');
  if (armour && !armourTools.includes(tool)) throw new Error('Выберите подходящий инструмент для доспеха');
  const base = weapon ? { ...weapon, gp: weaponTerms ? weaponTerms.gp : 0, pounds: 0 } : armour
    ? { ...armour, gp: armour.materialsGp, pounds: attempt.alloy ? helianaSmithArmour[attempt.armour as HelianaSmithArmour].pounds : 0 }
    : consumableRule ? { ...consumableRule, gp: consumableRule.materialsGp, pounds: 0 } : customRule ? { ...customRule, gp: custom!.materialCp / 100, pounds: 0 } : { gp: 5, pounds: 3, dc: 17, hours: 8 };
  const baseId = weaponTerms?.id ?? attempt.armour ?? consumable ?? custom?.category ?? 'longsword';
  const pages = [weaponTerms?.pages ?? (consumable || custom ? '107, 109' : attempt.armour ? '109' : '107'), ...(attempt.alloy ? ['126'] : [])].join(', ');
  const alloy = attempt.alloy && helianaAlloyStock(attempt.alloy);
  const baseMaterial = custom || consumable || attempt.tommybow || attempt.armour && Object.hasOwn(otherArmourNames, attempt.armour) ? "mundane" : "steel";
  const subjectId = `heliana:manufacturing:${attempt.alloy ?? baseMaterial}-${baseId}`;
  const product = attempt.alloy ? { ...longsword,
    materialId: `heliana:manufactured:${attempt.alloy}-${baseId}`,
    materialName: attempt.armour
      ? `${helianaArmourName(attempt.armour)} · ${attempt.alloy === 'mithral' ? 'мифрил' : 'адамантин'} · Heliana`
      : attempt.alloy === 'mithral' ? 'Мифриловый длинный меч · Heliana' : 'Адамантиновый длинный меч · Heliana',
    note: 'Обычный магический предмет (common) · PDF 126',
  } : weapon || attempt.armour || consumableRule || custom ? {
    ...longsword,
    materialId: `heliana:base:${baseMaterial}-${baseId}`,
    materialName: `${custom?.name.trim() || weaponTerms?.name || (consumableRule && consumableRule.name) || helianaArmourName(attempt.armour!)} · Heliana`,
  } : longsword;
  if (!operationId.trim()) throw new Error('Нет ID операции');
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.campaignId !== campaignId || prior.subjectId !== subjectId || prior.kind !== 'craft') {
      throw new Error('ID операции принадлежит другому действию');
    }
    return state;
  }
  const needsEquipment = (!weapon && !attempt.armour && !consumable && !custom) || attempt.requireEquipment === true;
  if (!attempt.hasSmithTools || (needsEquipment && !attempt.hasForgeAndAnvil) ||
      !Number.isFinite(attempt.hoursWorked) || attempt.hoursWorked < base.hours) {
    throw new Error(`PDF ${pages}: нужен подходящий инструмент${needsEquipment ? ', горн и наковальня' : ''}, ${base.hours} ч работы`);
  }
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const approved = attempt.approvedStock;
  const alternative = approved && campaign.entries.find(entry => entry.materialId === approved.materialId &&
    entry.ruleSetId === 'heliana' && entry.sourceBookId === 'heliana-en-v2' && entry.unit === 'шт.' && !entry.instance);
  if (approved && (!/^heliana:refined:[a-z-]+-(cloth|ingots|timber)$/.test(approved.materialId) ||
      Object.values(helianaAlloyIngots).some(alloy => alloy.materialId === approved.materialId) ||
      !alternative || alternative.quantity < approved.units)) {
    throw new Error('Недостаточно выбранного обработанного сырья Heliana');
  }
  const ordinaryGp = approved ? helianaSmithStockDebit(base.gp, approved.cpPerUnit, approved.units) : base.gp;
  if ((custom || consumable || tool !== 'smith') && ordinaryGp) throw new Error('Выберите обработанное сырьё на полную стоимость изделия');
  const stock = campaign.entries.find(entry => lineKey(entry) === lineKey(helianaSteelIngots));
  if (ordinaryGp && (!stock || stock.quantity < ordinaryGp)) throw new Error(`Нужно ${ordinaryGp} зм стальных слитков`);
  // PDF 126: the extra refined unit count equals the finished item's mundane weight in pounds.
  const alloyStock = alloy && campaign.entries.find(entry => lineKey(entry) === lineKey(alloy));
  if (alloy && (!alloyStock || alloyStock.quantity < base.pounds)) throw new Error(`Нужны ${base.pounds} единицы очищенного магического металла`);
  const { dc } = helianaManufacturingCheck({
    tool, ability: helianaToolAbilities[tool][0], baseDc: base.dc, proficient: true,
    gmApprovedGuidance: false, useDifficultMaterialsRule: !!alloy && attempt.useDifficultMaterialsRule === true,
  });
  const result = resolveHelianaCraftQuirks(attempt.checkTotal, dc, { kind: 'manufacturing' });
  const entries: InventoryLine[] = campaign.entries.flatMap(entry => {
    const debit = entry === stock ? ordinaryGp : entry === alternative ? approved!.units : entry === alloyStock ? base.pounds : 0;
    if (!debit) return [entry];
    return entry.quantity > debit ? [{ ...entry, quantity: entry.quantity - debit }] : [];
  });
  const changes: OperationRecord['changes'] = [];
  if (ordinaryGp) changes.push({ ...helianaSteelIngots, quantity: -ordinaryGp });
  if (alternative && approved) changes.push({ ...alternative, quantity: -approved.units });
  if (alloy) changes.push({ ...alloy, quantity: -base.pounds });
  if (result.status === 'created') {
    // Separate instances preserve the quality history of individual bases for later enchanting.
    const instance = { id: operationId, charges: 0,
      helianaManufacturing: { dc, tool, flaws: result.flaws, boons: result.boons } };
    if (custom?.category === 'ammunition') {
      for (let index = 0; index < helianaManufacturingCategories.ammunition.quantity; index++) {
        const output = { ...product, quantity: 1, instance: { ...instance, id: `${operationId}:${index + 1}` } };
        entries.push(output);
        changes.push(output);
      }
    } else {
      const output = { ...product, quantity: weapon?.quantity ?? 1, instance };
      entries.push(output);
      changes.push(output);
    }
  }
  const summary = result.status === 'destroyed'
    ? `${product.materialName} · уничтожен при изготовлении`
    : `${product.materialName} · изъяны: ${result.flaws}, преимущества: ${result.boons}`;
  const operation: OperationRecord = {
    id: operationId, campaignId, kind: 'craft', subjectId, timestamp: now, changes,
    duration: `${base.hours} ч · PDF ${pages}`,
    summary, outcome: result.status === 'destroyed' ? 'failure' : 'success',
  };
  return {
    ...state, campaigns: state.campaigns.map(candidate =>
      candidate === campaign ? { ...campaign, entries, history: [operation, ...campaign.history] } : candidate),
  };
}
