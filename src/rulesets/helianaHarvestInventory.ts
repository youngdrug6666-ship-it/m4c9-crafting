import { privateTable } from "../privateRuntime/tables";
import { helianaCorpseCondition, helianaHarvestConsequences } from './helianaHarvestHazards';
import { applyHarvest, lineKey, updateLine } from '../features/engine';
import type { parseHelianaTypeHarvest } from '../private/helianaHarvestCatalog';
import type { HarvestResult } from '../features/engine';
import type { InventoryInstance, Material, WorkspaceState } from '../types/catalog';
import { helianaEssenceForCr, helianaHarvestSuppliesGp, helianaHasExtraplanarRecall, resolveHelianaHarvest, type HelianaHarvestInput } from './helianaHarvesting';

export const helianaHarvestSupplies = privateTable<{ readonly materialId: "heliana:supplies:harvesting"; readonly materialName: string; readonly ruleSetId: "heliana"; readonly sourceBookId: "heliana-en-v2"; readonly unit: string; }>("src/rulesets/helianaHarvestInventory.ts#helianaHarvestSupplies@e9f20cdf707c");

type Catalog = ReturnType<typeof parseHelianaTypeHarvest>;
// EN PDF 102. Each threshold closes the range begun by the previous one.
const oozeFinds = privateTable<readonly [readonly [number, "aberration:pouch-of-claws"], readonly [number, "aberration:pouch-of-teeth"], readonly [number, "aberration:bone"], readonly [number, "beast:horn"], readonly [number, "beast:pouch-of-teeth"], readonly [number, "beast:bone"], readonly [number, "chosen:horn"], readonly [number, "chosen:bone"], readonly [number, "construct:bone"], readonly [number, "dragon:pouch-of-claws"], readonly [number, "dragon:pouch-of-teeth"], readonly [number, "dragon:bone"], readonly [number, "giant:tooth"], readonly [number, "giant:bone"], readonly [number, "humanoid:pouch-of-teeth"], readonly [number, "humanoid:bone"], readonly [number, "monstrosity:pouch-of-claws"], readonly [number, "monstrosity:pouch-of-teeth"], readonly [number, "monstrosity:bone"], readonly [number, "undead:pouch-of-teeth"], readonly [number, "undead:bone"]]>("src/rulesets/helianaHarvestInventory.ts#oozeFinds@05a9847b077c");

type OozeFinds = { rolls: readonly number[]; donor?: 'celestial' | 'fey' | 'fiend' };

export function helianaOozeFindRows(input: OozeFinds, catalog: Catalog): Catalog {
  let pending = 1;
  const found: Catalog = [];
  for (const roll of input.rolls) {
    if (!pending || !Number.isInteger(roll) || roll < 1 || roll > 100) throw new Error('Проверьте последовательность бросков d100');
    pending--;
    if (roll <= 20) continue;
    if (roll >= 97) {
      pending += roll === 100 ? 3 : 2;
      continue;
    }
    const token = oozeFinds.find(([end]) => roll <= end)![1];
    const id = token.startsWith('chosen:') ? input.donor && token.replace('chosen', input.donor) : token;
    if (!id) throw new Error('Для 36–37 выберите подходящий тип донора');
    const row = catalog.find(candidate => candidate.materialId === `heliana:${id}`);
    if (!row) throw new Error(`В таблице типа-донора отсутствует компонент ${id}`);
    found.push(row);
  }
  if (pending) throw new Error(`Нужно ещё бросков d100: ${pending}`);
  return found;
}

type Attempt = Omit<HelianaHarvestInput, 'components'> & {
  creatureType: Catalog[number]['creatureType'];
  creatureName: string;
  diedOnHomePlane: boolean;
  diedInMagicCircle: boolean;
  challenge?: number;
  activatedMythicChallenge?: number;
  fireProtection?: NonNullable<InventoryInstance['helianaBreathSac']>['fireProtection'];
  coldProtection?: NonNullable<InventoryInstance['helianaBreathSac']>['coldProtection'];
  naturalRolls?: { assessment: number; carving: number };
  creatureHasAdditionalAttackDamage?: boolean;
  oozematCoatWornAndAttuned?: boolean;
  corpseDamage?: Parameters<typeof helianaCorpseCondition>[0];
  lethalOverflow?: Parameters<typeof helianaCorpseCondition>[1];
  salvagingDisadvantageApplied?: boolean;
  useSupplies?: boolean;
  oozeFinds?: OozeFinds;
  orderedMaterialIds: readonly string[];
};

export function helianaEssenceRow(challenge: number, activatedMythicChallenge?: number) {
  const essence = helianaEssenceForCr(challenge, activatedMythicChallenge);
  return essence && {
    materialId: `heliana:essence:${essence.tier}`,
    name: `${essence.tier} essence`,
    componentDc: essence.componentDc,
    pdfPage: 98,
  };
}

// Resolution is independent of campaigns. Inventory and ownership checks stay at commit.
export function previewHelianaTypeHarvest(attempt:Attempt,catalog:Catalog){
  if (!attempt.creatureName.trim() || !attempt.orderedMaterialIds.length) throw new Error('Укажите существо и добычу');
  const condition = helianaCorpseCondition(attempt.corpseDamage, attempt.lethalOverflow);
  if (condition === 'ruined' && !attempt.salvagingDisadvantageApplied) {
    throw new Error(privateTable<string>("src/rulesets/helianaHarvestInventory.ts#text@8b83b3832d80b125"));
  }
  if (condition === 'gm-decision') throw new Error('При точном пороге требуется решение мастера · PDF 94');
  const recalls = helianaHasExtraplanarRecall(attempt.creatureType, attempt.diedOnHomePlane, attempt.diedInMagicCircle);
  const essence = attempt.challenge === undefined ? null : helianaEssenceRow(attempt.challenge, attempt.activatedMythicChallenge);
  if (attempt.orderedMaterialIds.filter(id => id.startsWith('heliana:essence:')).length > 1) {
    throw new Error('У существа только одна эссенция');
  }
  if (attempt.oozeFinds && attempt.creatureType !== 'ooze') throw new Error('Дополнительные находки доступны только для слизи');
  const extra = attempt.oozeFinds ? helianaOozeFindRows(attempt.oozeFinds, catalog) : [];
  const chosen = attempt.orderedMaterialIds.map(id => {
    if (!recalls && essence?.materialId === id) return essence;
    const ordinary = catalog.find(candidate => candidate.materialId === id && candidate.creatureType === attempt.creatureType);
    const extraIndex = extra.findIndex(candidate => candidate.materialId === id);
    const row = ordinary ?? (extraIndex < 0 ? undefined : extra.splice(extraIndex, 1)[0]);
    if (!row || (recalls && row.name !== 'pouch of dust')) throw new Error('Компонент недоступен для этой туши');
    return row;
  });
  const result = resolveHelianaHarvest({ ...attempt, components: chosen });
  const consequences = helianaHarvestConsequences(
    result.rows.map((row, index) => ({ ...row, volatile: 'volatile' in chosen[index] && chosen[index].volatile === true })),
    attempt.naturalRolls, attempt.creatureHasAdditionalAttackDamage === true,
  );
  return {condition,chosen,result,consequences,suppliesGp:attempt.useSupplies?helianaHarvestSuppliesGp(result.rows):0};
}

export function confirmHelianaTypeHarvest(
  state: WorkspaceState, campaignId: string, operationId: string,
  attempt: Attempt, catalog: Catalog, now: string,
): WorkspaceState {
  const subjectId = `heliana:${attempt.creatureType}:${attempt.creatureName.trim().normalize('NFC')}`;
  const existing = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (existing) {
    if (existing.campaignId !== campaignId || existing.subjectId !== subjectId || existing.kind !== 'harvest') {
      throw new Error('ID операции принадлежит другому действию');
    }
    return state;
  }
  if (!attempt.creatureName.trim() || !attempt.orderedMaterialIds.length) throw new Error('Укажите существо и добычу');
  if (attempt.oozematCoatWornAndAttuned && !state.campaigns.find(row => row.id === campaignId)?.entries.some(row =>
      row.materialId === 'heliana:enchanted:oozemat-coat' && row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' && row.quantity === 1 && row.instance)) {
    throw new Error('В кампании нет экземпляра Oozemat Coat · PDF 445');
  }
  const {condition,chosen,result,consequences}=previewHelianaTypeHarvest(attempt,catalog);
  const quantities = new Map<string, number>();
  for (const row of result.rows) {
    if (row.harvested) quantities.set(row.materialId, (quantities.get(row.materialId) ?? 0) + 1);
  }
  const materials: Material[] = [...new Map(chosen.map(row => [row.materialId, row])).values()].map(row => ({
    id: row.materialId, name: { ru: row.name, en: row.name }, origin: 'user-import',
    source: { bookId: 'heliana-en-v2', page: row.pdfPage - 1 },
    category: 'Компонент', harvestEntryIds: [], recipeIds: [],
  }));
  const notices = [
    attempt.oozematCoatWornAndAttuned ? privateTable<string>("src/rulesets/helianaHarvestInventory.ts#text@cfa4f7254a101b40") : '',
    consequences.specialDamageRoles.length ? `особый урон: ${consequences.specialDamageRoles.map(role =>
      role === 'assessment' ? 'оценка' : 'разделка').join(', ')}` : '',
    consequences.volatileCandidates.length ? `возможная реакция: ${consequences.volatileCandidates.map(row => row.materialId).join(', ')}` : '',
  ].filter(Boolean);
  return applyHelianaHarvestWithSupplies(state, campaignId, operationId, {
    monsterId: subjectId, monsterName: attempt.creatureName.trim() +
      (condition === 'ruined' ? ' · спасение компонентов с помехой · PDF 94' : '') +
      (attempt.oozeFinds ? ` · d100: ${attempt.oozeFinds.rolls.join(', ')} · PDF 102` : '') +
      (notices.length ? ` · ${notices.join(' · ')} · PDF 95` : ''),
    outcome: !quantities.size ? 'failure' : result.rows.every(row => row.harvested) ? 'success' : 'partial',
    lines: materials.flatMap<HarvestResult['lines'][number]>(material => {
      const quantity = quantities.get(material.id);
      if (!quantity) return [];
      const line = {
        materialId: material.id, materialName: material.name.ru, quantity, unit: 'шт.',
        ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
      };
      if (material.id !== 'heliana:dragon:breath-sac') return [line];
      return Array.from({ length: quantity }, (_, index) => ({
        ...line, quantity: 1, instance: {
          id: `${operationId}:sac:${index + 1}`, charges: 0,
          helianaBreathSac: { creature: attempt.creatureName.trim(), fireProtection: attempt.fireProtection ?? 'unknown',
            ...(attempt.coldProtection ? { coldProtection: attempt.coldProtection } : {}) },
        },
      }));
    }),
    details: result.rows.map(row => ({ entryId: row.materialId, success: row.harvested })),
  }, { materials }, now, attempt.useSupplies ? result.rows : undefined);
}

export function applyHelianaHarvestWithSupplies(
  state: WorkspaceState, campaignId: string, operationId: string, result: HarvestResult,
  catalog: Parameters<typeof applyHarvest>[4], now: string,
  startedRows?: Parameters<typeof helianaHarvestSuppliesGp>[0],
): WorkspaceState {
  const cost = helianaHarvestSuppliesGp(startedRows ?? []);
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  const stock = campaign?.entries.find(entry => lineKey(entry) === lineKey(helianaHarvestSupplies));
  if (cost && (!stock || stock.quantity < cost)) throw new Error(`Нужно ${cost} зм расходников разделки Heliana`);
  const paid = cost && stock ? updateLine(state, campaignId, { ...stock, quantity: stock.quantity - cost }) : state;
  const harvested = applyHarvest(paid, campaignId, operationId, result, catalog, now);
  if (!cost) return harvested;
  return {
    ...harvested, campaigns: harvested.campaigns.map(candidate => candidate.id !== campaignId ? candidate : {
      ...candidate, history: candidate.history.map(record => record.id !== operationId ? record : {
        ...record, changes: [{ ...helianaHarvestSupplies, quantity: -cost }, ...record.changes],
      }),
    }),
  };
}
