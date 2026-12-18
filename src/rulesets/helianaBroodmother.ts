import { privateTable } from "../privateRuntime/tables";
import { resolveHelianaHarvest, type HelianaHarvestInput } from './helianaHarvesting';
import { applyHelianaHarvestWithSupplies } from './helianaHarvestInventory';
import type { Material, WorkspaceState } from '../types/catalog';
import { helianaEssenceRow } from './helianaHarvestInventory';
import type { parseHelianaTypeHarvest } from '../private/helianaHarvestCatalog';

// EN PDF 361, 365, 367, 530, 532. The encounter level selects the stat block.
const variants = privateTable<{ readonly 5: { readonly handlingDc: number; readonly saveDc: number; readonly damage: "1d4"; readonly eggs: "1"; }; readonly 11: { readonly handlingDc: number; readonly saveDc: number; readonly damage: "1d8"; readonly eggs: "1d4"; }; readonly 17: { readonly handlingDc: number; readonly saveDc: number; readonly damage: "1d8"; readonly eggs: "1d4"; }; }>("src/rulesets/helianaBroodmother.ts#variants@584b03978275");

export function resolveHelianaBroodmotherContact(
  huntLevel: keyof typeof variants,
  handlingTotal: number,
  constitutionSaveTotal?: number,
) {
  const variant = variants[huntLevel];
  if (!variant || !Number.isSafeInteger(handlingTotal) ||
      (constitutionSaveTotal !== undefined && !Number.isSafeInteger(constitutionSaveTotal))) {
    throw new RangeError('Недопустимая проверка опасности Праматери');
  }
  if (handlingTotal >= variant.handlingDc) return { status: 'no-contact', dc: variant.handlingDc } as const;
  if (constitutionSaveTotal === undefined) return { status: 'save-required', dc: variant.saveDc } as const;
  if (constitutionSaveTotal >= variant.saveDc) return { status: 'save-succeeded', dc: variant.saveDc } as const;
  return {
    status: 'diseased', dc: variant.saveDc, firstHourNecroticDamage: variant.damage,
    eggs: variant.saveDc - constitutionSaveTotal >= 5 ? variant.eggs : null,
  } as const;
}

const parts = privateTable<{ readonly eye: { readonly componentDc: number; readonly available: number; }; readonly tentacle: { readonly componentDc: number; readonly available: number; }; readonly 'broodling-sac': { readonly componentDc: number; readonly available: number; }; readonly hide: { readonly componentDc: number; readonly available: number; }; }>("src/rulesets/helianaBroodmother.ts#parts@1b27600aa615");

type TypeRow = ReturnType<typeof parseHelianaTypeHarvest>[number];
export function helianaBroodmotherGenericParts(rows: readonly TypeRow[]) {
  return rows.filter(row => row.creatureType === 'aberration' && row.name !== 'main eye' && !Object.hasOwn(parts, row.name));
}

export function helianaBroodmotherEssence(level: keyof typeof variants, mythicActivated: boolean) {
  if (mythicActivated && level !== 17) throw new Error('Мифическая форма доступна только на 17-м уровне охоты');
  // PDF 365 and 530 disagree about the lesser variant (CR 8 vs CR 6).
  return level === 5 ? null : helianaEssenceRow(16, mythicActivated ? 22 : undefined);
}

export function resolveHelianaBroodmotherHarvest(input: Omit<HelianaHarvestInput, 'components' | 'size'> & {
  useSupplies?: boolean;
  huntLevel: keyof typeof variants;
  corpse: 'first' | 'reborn';
  collectDetachedEye: boolean;
  orderedParts: readonly (keyof typeof parts | 'essence' | `heliana:aberration:${string}`)[];
  typeCatalog?: readonly TypeRow[];
  mythicActivated?: boolean;
  participants: readonly { handlingTotal: number; constitutionSaveTotal?: number }[];
  solo: boolean;
}) {
  if (input.corpse === 'first') return { status: 'rotten', loot: [], hazards: [] } as const;
  const rollsNeeded = (input.solo ? 1 : 2) + input.helpers.length;
  if (input.orderedParts.length && input.participants.length !== rollsNeeded) {
    throw new Error('Введите проверки каждого участника разделки');
  }
  const hazards = input.participants.map(participant =>
    resolveHelianaBroodmotherContact(input.huntLevel, participant.handlingTotal, participant.constitutionSaveTotal));
  if (hazards.some(hazard => hazard.status === 'save-required')) return { status: 'save-required', loot: [], hazards } as const;
  const essence = helianaBroodmotherEssence(input.huntLevel, input.mythicActivated ?? false);
  const generic = helianaBroodmotherGenericParts(input.typeCatalog ?? []);
  const counts = new Map<string, number>();
  const plan = input.orderedParts.map(part => {
    const count = (counts.get(part) ?? 0) + 1;
    counts.set(part, count);
    if (part === 'essence') {
      if (!essence) throw new Error('Эссенция младшей Праматери удержана из-за расхождения ПО 6/8');
      if (count !== 1) throw new Error('У существа только одна эссенция');
      return essence;
    }
    const row = generic.find(candidate => candidate.materialId === part);
    if (row) return row;
    const rule = Object.hasOwn(parts, part) ? parts[part as keyof typeof parts] : undefined;
    if (!rule || count > rule.available) throw new Error('Превышено количество компонентов Праматери');
    return { materialId: `heliana:broodmother:${part}`, componentDc: rule.componentDc };
  });
  const result = resolveHelianaHarvest({ ...input, size: 'large', components: plan });
  const loot = result.rows.filter(row => row.harvested).map(row => row.materialId);
  if (input.collectDetachedEye) loot.unshift('heliana:broodmother:detached-eye');
  return { status: 'resolved', loot, hazards, result } as const;
}

export function confirmHelianaBroodmotherHarvest(
  state: WorkspaceState, campaignId: string, operationId: string, encounterKey: string,
  attempt: Parameters<typeof resolveHelianaBroodmotherHarvest>[0], now: string,
): WorkspaceState {
  const key = encounterKey.trim().normalize('NFC').toLowerCase();
  if (!key || !operationId.trim()) throw new Error('Укажите идентификатор встречи и операции');
  const subjectId = `heliana:broodmother:${attempt.corpse}:${key}`;
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const previous = state.campaigns.flatMap(candidate => candidate.history).find(record => record.id === operationId);
  if (previous) {
    if (previous.kind === 'harvest' && previous.campaignId === campaignId && previous.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  if (campaign.history.some(record => record.kind === 'harvest' && record.subjectId === subjectId)) {
    throw new Error('Сбор с этой туши уже записан');
  }
  const result = resolveHelianaBroodmotherHarvest(attempt);
  if (result.status === 'save-required') throw new Error('Введите недостающий спасбросок Телосложения');
  if (result.status === 'resolved' && !attempt.collectDetachedEye && !attempt.orderedParts.length) {
    throw new Error('Выберите добычу');
  }
  const counts = new Map<string, number>();
  for (const id of result.loot) counts.set(id, (counts.get(id) ?? 0) + 1);
  const names: Record<string, string> = privateTable<Record<string, string>>("src/rulesets/helianaBroodmother.ts#names@f28e4cc373fc");
  const materials: Material[] = [...counts.keys()].map(id => {
    const generic = attempt.typeCatalog?.find(row => row.materialId === id);
    const essence = id.startsWith('heliana:essence:');
    return {
      id, name: { ru: generic?.name ?? (essence ? id.split(':')[2] + ' essence' : names[id.slice('heliana:broodmother:'.length)]) },
      origin: 'user-import', source: { bookId: 'heliana-en-v2', page: generic ? generic.pdfPage - 1 : essence ? 97 : 366 },
      category: 'Компонент', harvestEntryIds: [], recipeIds: [],
    };
  });
  const affected = result.hazards.filter(hazard => hazard.status === 'diseased').length;
  return applyHelianaHarvestWithSupplies(state, campaignId, operationId, {
    monsterId: subjectId,
    monsterName: result.status === 'rotten' ? 'Праматерь · первая туша сгнила' :
      `Праматерь · заболевших участников: ${affected}`,
    outcome: !result.loot.length ? 'failure' :
      result.status === 'resolved' && result.result.rows.some(row => !row.harvested) ? 'partial' : 'success',
    lines: materials.map(material => ({
      materialId: material.id, materialName: material.name.ru, quantity: counts.get(material.id)!,
      unit: 'шт.', ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
    })),
    details: [],
  }, { materials }, now, attempt.useSupplies ? (result.status === 'resolved' ? result.result.rows : undefined) : undefined);
}
export {parts as broodmotherParts, variants as broodmotherContactRules};
