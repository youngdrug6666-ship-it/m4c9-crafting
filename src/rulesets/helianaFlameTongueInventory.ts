import { privateTable } from "../privateRuntime/tables";
import type { InventoryLine, OperationRecord, WorkspaceState } from '../types/catalog';
import { planHelianaCraft } from './helianaCrafting';
import { resolveHelianaCraftQuirks } from './helianaCraftQuirks';
import { helianaMetatagEligibility } from './helianaMetatags';
import { helianaSteelIngots } from './helianaManufacturingInventory';

const subjectId = 'heliana:enchanting:flame-tongue-longsword';
// EN PDF 132 lists resistance or immunity to the weapon's damage type.
// Brass, gold and red are the examples on PDF 112 and 127.
const fireDragonTags = privateTable<string[]>("src/rulesets/helianaFlameTongueInventory.ts#fireDragonTags@80ee741e2879");

export function confirmHelianaFlameTongue(
  state: WorkspaceState, campaignId: string, operationId: string,
  attempt: {
    baseInstanceId: string;
    sacInstanceId?: string;
    checkTotal: number;
    hoursWorked: number;
    spellcastingAbility?: 'intelligence' | 'wisdom' | 'charisma';
    forging?: { manufacturingTotal: number; hasEquipment: boolean };
    essence: 'potent' | 'mythic' | 'deific';
    confirmedSacTags: readonly string[];
    metatagPolicy: 'off' | 'advantage' | 'required';
  },
  now: string,
): WorkspaceState {
  if (!operationId.trim()) throw new Error('Нет ID операции');
  const forging = attempt.forging;
  const operationSubject = forging ? 'heliana:forging:flame-tongue-longsword' : subjectId;
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.campaignId !== campaignId || prior.subjectId !== operationSubject || prior.kind !== 'craft') {
      throw new Error('ID операции принадлежит другому действию');
    }
    return state;
  }
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const enchantment = { minimumRarity: 'very rare', essence: attempt.essence, itemKind: 'attunement', componentType: 'dragon' } as const;
  const manufacturing = privateTable<{ readonly dc: number; readonly hours: number; readonly tool: "smith"; readonly ability: "strength"; }>("src/rulesets/helianaFlameTongueInventory.ts#manufacturing@56c7434e79a1");
  if (forging ? !forging.hasEquipment : !attempt.spellcastingAbility) throw new Error(privateTable<string>("src/rulesets/helianaFlameTongueInventory.ts#text@5be1e2a4f136ac7d"));
  const { enchant, hours } = planHelianaCraft(forging ? { kind: 'forging', manufacturing, enchantment }
    : { kind: 'enchanting', spellcastingAbility: attempt.spellcastingAbility!, enchantment });
  if (!enchant || !Number.isFinite(attempt.hoursWorked) || attempt.hoursWorked < hours) {
    throw new Error(`PDF 112: нужно отработать ${hours} ч`);
  }
  const helianaStock = campaign.entries.filter(line =>
    line.ruleSetId === 'heliana' && line.sourceBookId === 'heliana-en-v2' && line.unit === 'шт.' && line.quantity >= 1);
  const base = helianaStock.find(line => line.materialId === 'heliana:base:steel-longsword' && line.instance?.id === attempt.baseInstanceId);
  const sac = helianaStock.find(line => line.materialId === 'heliana:dragon:breath-sac' && line.instance?.id === attempt.sacInstanceId);
  const essence = helianaStock.find(line => line.materialId === `heliana:essence:${enchant.essence}`);
  const steel = forging && campaign.entries.find(line => line.materialId === helianaSteelIngots.materialId &&
    line.ruleSetId === helianaSteelIngots.ruleSetId && line.sourceBookId === helianaSteelIngots.sourceBookId &&
    line.unit === helianaSteelIngots.unit && !line.instance && line.quantity >= 5);
  if (!(forging ? steel : base) || !sac || !essence) throw new Error('Нужны меч или 5 зм стальных слитков, мешочек дыхания и выбранная эссенция');
  const recorded = sac.instance?.helianaBreathSac;
  const tags = recorded
    ? ['dragon:fire-' + recorded.fireProtection]
    : attempt.confirmedSacTags;
  if (!helianaMetatagEligibility(fireDragonTags, tags, attempt.metatagPolicy).allowed) {
    throw new Error('PDF 132: нужен мешочек дыхания подходящего дракона');
  }
  const spent = new Map([[forging ? steel! : base!, forging ? 5 : 1], [sac, 1], [essence, 1]] as const);
  const entries: InventoryLine[] = campaign.entries.flatMap(line =>
    !spent.has(line) ? [line] : line.quantity > spent.get(line)! ? [{ ...line, quantity: line.quantity - spent.get(line)! }] : []);
  const changes: OperationRecord['changes'] = [...spent].map(([line, quantity]) => ({ ...line, quantity: -quantity }));
  const result = resolveHelianaCraftQuirks(attempt.checkTotal, enchant.dc, { kind: 'enchanting', essence: enchant.essence });
  const forged = forging && resolveHelianaCraftQuirks(forging.manufacturingTotal, manufacturing.dc, { kind: 'manufacturing' });
  const destroyed = result.status === 'destroyed' || forged?.status === 'destroyed';
  if (result.status === 'created' && forged?.status !== 'destroyed') {
    const instance = forging ? { id: operationId, charges: 0 } : base!.instance!;
    const product = {
      ...helianaSteelIngots, ...(!forging && base), unit: 'шт.', materialId: 'heliana:enchanted:flame-tongue-longsword',
      materialName: 'Длинный меч «Язык пламени» · Heliana', quantity: 1,
      instance: { ...instance, helianaEnchanting: {
        dc: enchant.dc, essence: enchant.essence, flaws: result.flaws, boons: result.boons,
      }, ...(forged && { helianaManufacturing: { dc: manufacturing.dc, tool: manufacturing.tool, flaws: forged.flaws, boons: forged.boons } }) },
      note: `${enchant.rarity} · зачарование: ${result.flaws} изъянов, ${result.boons} преимуществ`,
    };
    entries.push(product);
    changes.push({ ...product });
  }
  const operation: OperationRecord = {
    id: operationId, campaignId, kind: 'craft', subjectId: operationSubject, timestamp: now, changes, duration: `${hours} ч · PDF ${forging ? 113 : 112}`,
    outcome: destroyed ? 'failure' : 'success',
    summary: destroyed || result.status !== 'created' ? 'Язык пламени: изделие уничтожено' :
      `Язык пламени · ${enchant.rarity} · изъяны: ${result.flaws}, преимущества: ${result.boons}`,
  };
  return { ...state, campaigns: state.campaigns.map(candidate =>
    candidate === campaign ? { ...campaign, entries, history: [operation, ...campaign.history] } : candidate) };
}
