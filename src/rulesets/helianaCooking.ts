import { privateTable } from "../privateRuntime/tables";
import type { parseHelianaTypeHarvest } from '../private/helianaHarvestCatalog';
import type { OperationRecord, WorkspaceState } from '../types/catalog';
import { helianaFoodEffect } from './helianaFoodEffects';

type Food = 'blood' | 'bone' | 'brain' | 'egg' | 'eye' | 'fat' | 'flesh' | 'heart' | 'liver' | 'spice';
type HarvestRow = ReturnType<typeof parseHelianaTypeHarvest>[number];
type Dish = { name: string; slots: readonly Food[]; boss?: string; cold?: true };
const huntFoodTypes = privateTable<Map<string, string>>("src/rulesets/helianaCooking.ts#huntFoodTypes@791e4ea2d71d");
const staple = (name: string, ...slots: Food[]): Dish => ({ name, slots });
const boss = (name: string, component: string, ...slots: Food[]): Dish => ({ name, slots, boss: `heliana:${component}` });

// EN PDF 144. Boss recipes reserve the first slot for the specified trophy.
export const helianaDishes: readonly Dish[] = [
  staple('Keyebob', 'eye'), staple('Tempura', 'fat'), staple('Steak', 'flesh'),
  staple('Blood curd', 'blood'), staple('Bone broth', 'bone'), staple('Egg dumpling', 'egg'),
  staple('Hearty stew', 'heart'), staple('Liverwurst', 'liver'),
  staple('Meaty masala', 'flesh', 'spice'), staple('Tofeye apple', 'bone', 'eye'),
  staple('Dwarven scotch', 'egg', 'flesh'), staple('Gobbois gras', 'fat', 'liver'),
  staple('Devilled egg', 'egg', 'spice'), staple('Black pudding', 'blood', 'fat'),
  { ...staple('Bloody gazpacho', 'blood', 'spice'), cold: true }, staple('Carrion delight', 'bone', 'fat'),
  staple('Chronomancer’s slow cooked joint', 'bone', 'fat', 'flesh'), staple('Offally good stew', 'brain', 'heart', 'liver'),
  staple('Draconic delight', 'egg', 'flesh', 'spice'), staple('Brain barbacoa', 'bone', 'brain', 'eye'),
  staple('Scarlet eye flan', 'blood', 'brain', 'eye', 'fat'),
  staple('Beastial bourguignon', 'flesh', 'heart', 'liver', 'spice'),
  boss('Aboleth Ramen', 'broodmother:tentacle', 'flesh'),
  boss('Jello Shot', 'polyhedrooze:phial-of-mucus', 'blood', 'fat'),
  boss('Mushroom Mélange', 'veiledlady:pouch-of-spores', 'spice', 'fat'),
  boss('Rakoyaki', 'pygmyrakshasa:brain', 'brain', 'blood'),
  boss('Skrapyard Sosig', 'koboldzilla:tubing', 'flesh', 'egg'),
  boss('Tongue Twister Tart', 'tavernmimic:tongue', 'flesh', 'brain'),
  boss('Magnetite Curry', 'magnetitedragon:flesh', 'flesh', 'liver', 'spice'),
  boss('Dumpleyengs', 'dreamholder:subeye', 'eye', 'blood', 'heart'),
  boss('Suneater Steak and Eggs', 'suneater:flesh', 'flesh', 'blood', 'egg'),
  boss('Tar-rasque Marrow Broth', 'tarrasque:marrow', 'bone', 'heart', 'liver', 'spice'),
];

export const helianaCookingTiers = privateTable<readonly ["frail", "robust", "potent", "mythic"]>("src/rulesets/helianaCooking.ts#helianaCookingTiers@ad186f510142");
type Essence = typeof helianaCookingTiers[number];
const rarity = privateTable<string[]>("src/rulesets/helianaCooking.ts#rarity@13e567116e78");
// EN PDF 145–146, columns run from uncommon to legendary.
const bossEffects = new Map<string, (tier: number) => string>([
  ['Aboleth Ramen', tier => `Досягаемость атак оружием ближнего боя в свой ход увеличивается на ${[5, 5, 10, 10][tier]} фт.`],
  ['Jello Shot', tier => `Сразу после получения урона обретаете сопротивление его типу на 1 мин. Максимум одновременно: ${[1, 1, 2, 2][tier]}; достигнув предела, вы не можете получать новые сопротивления от этого эффекта.`],
  ['Mushroom Mélange', tier => `Узнаёте направление и расстояние до всех трупов в радиусе ${['60 фт.', '240 фт.', '960 фт.', '1 мили'][tier]}. Чувство блокируют 1 фут камня, 1 дюйм обычного металла, тонкий лист свинца либо 3 фута дерева или земли.`],
  ['Rakoyaki', tier => `Без вашего согласия заклинания уровня ${tier} и ниже не могут воздействовать на вас или обнаруживать вас (0 — заговор).`],
  ['Skrapyard Sosig', tier => `В начале своего хода получаете временные хиты: модификатор Харизмы (минимум 1) + ${[0, 2, 4, 6][tier]}.`],
  ['Tongue Twister Tart', tier => `Действием превращаетесь в предмет мебели своего размера или обратно. В этой форме скорость ходьбы 5 фт.; действием можно только совершить Рывок или вернуть обычную форму. Остальные игровые показатели сохраняются. Другое существо может действием изучить вас: успешная проверка Интеллекта (Анализ) СЛ ${[13, 15, 16, 17][tier]} раскрывает превращение.`],
  ['Magnetite Curry', tier => `При попадании немагическим железосодержащим оружием уменьшаете урон на ${['1d6', '1d8', '1d10', '1d12'][tier]} до применения сопротивления.`],
  ['Dumpleyengs', tier => `Daydream без компонентов, СЛ ${[13, 15, 16, 17][tier]}. Повторное применение через 1 ч.`],
  ['Suneater Steak and Eggs', tier => `В конце каждого часа на солнечном свету восстанавливаете ${[1, 2, 3, 4][tier]}d6 хитов.`],
  ['Tar-rasque Marrow Broth', tier => `После урона от магии следующее попадание атакой в пределах 1 мин. наносит дополнительно ${[1, 2, 3, 4][tier]}d4 некротического урона.`],
]);

export function helianaBossMealEffect(dish: Dish, essence: Essence) {
  const tier = helianaCookingTiers.indexOf(essence);
  return tier < 0 ? undefined : bossEffects.get(dish.name)?.(tier);
}
// EN PDF 153, ordered by the GM's d8 result.
const cookingFlaws = privateTable<string[]>("src/rulesets/helianaCooking.ts#cookingFlaws@426f09fd5028");
const cookingBoons = privateTable<string[]>("src/rulesets/helianaCooking.ts#cookingBoons@b4cb955b33dd");
export const helianaCookingFlawLabel = (roll: number) => cookingFlaws[roll - 1];

export function helianaMealQuirkCounts(margin: number, essence: Essence) {
  return { flaws: Math.min(4, Math.ceil(Math.max(0, -margin) / 4)),
    boons: Math.min(helianaCookingTiers.indexOf(essence), Math.floor(Math.max(0, margin - 1) / 4)) };
}
const foodNames = new Map<string, Food>([
  ...(['bone', 'brain', 'egg', 'eye', 'fat', 'flesh', 'heart', 'liver'] as const).map(name => [name, name] as const),
  // Fey dust follows the cooking effect on EN PDF 151 and Loot Tavern's 2024 errata.
  ['phial of blood', 'blood'], ['antenna', 'eye'], ['pouch of dust', 'spice'], ['phial of oil', 'fat'],
  ['primordial dust', 'spice'], ['phial of acid', 'blood'], ['phial of mucus', 'fat'], ['vesicle', 'liver'],
  ['phial of sap', 'blood'], ['tuber', 'flesh'], ['bundle of roots', 'bone'], ['phial of wax', 'fat'],
  ['pouch of hyphae', 'bone'], ['poison gland', 'liver'], ['pouch of pollen', 'spice'], ['pouch of spores', 'spice'],
  ['bark', 'heart'], ['membrane', 'heart'], ['ethereal ichor', 'spice'], ['phial of congealed blood', 'blood'],
  ['rancid fat', 'fat'], ['undying flesh', 'flesh'], ['undying heart', 'heart'],
]);

export function helianaEdibleKind(row: Pick<HarvestRow, 'marker' | 'name'>) {
  return row.marker.startsWith('E') ? foodNames.get(row.name) : undefined;
}

export function helianaCookingDc(dish: Dish) { return 8 + 4 * dish.slots.length; }
export function helianaDishKey(dish: Dish) {
  return dish.name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]+/g, '-');
}

export function confirmHelianaCooking(
  state: WorkspaceState, campaignId: string, operationId: string, dish: Dish,
  materials: readonly HarvestRow[], attempt: {
    ingredients: readonly (string | null)[]; essence: Essence; checkTotal: number; hasUtensils: boolean; hasHeat: boolean;
    helper?: { proficiency: number; proficient: boolean };
    quirkRolls: readonly number[];
    portions?: number;
    cuisineIngredientId?: string;
    allowBossSubstitution?: boolean;
  }, now: string,
) {
  if (!helianaDishes.includes(dish) || !operationId.trim()) throw new Error('Укажите книжный рецепт и операцию');
  const subjectId = `heliana:cooking:${helianaDishKey(dish)}`;
  const campaign = state.campaigns.find(row => row.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const previous = state.campaigns.flatMap(row => row.history).find(row => row.id === operationId);
  if (previous) {
    if (previous.kind === 'craft' && previous.subjectId === subjectId && previous.campaignId === campaignId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const tier = helianaCookingTiers.indexOf(attempt.essence);
  const portions = attempt.portions ?? 4;
  if (!Number.isSafeInteger(portions) || portions < 4) throw new Error('Обычное блюдо даёт четыре порции');
  const helper = attempt.helper;
  if (tier < 0 || !attempt.hasUtensils || (!dish.cold && !attempt.hasHeat) ||
      !Number.isSafeInteger(attempt.checkTotal) || (helper && (!Number.isSafeInteger(helper.proficiency) || helper.proficiency < 0))) {
    throw new Error('Проверьте утварь, источник тепла, эссенцию и итоги проверки');
  }
  const authenticBossDish = !!dish.boss && attempt.ingredients[0] === dish.boss;
  if (attempt.ingredients.length !== dish.slots.length || !attempt.ingredients.some(Boolean) ||
      (dish.boss && !authenticBossDish && (!attempt.allowBossSubstitution || !attempt.ingredients[0]))) {
    throw new Error('Проверьте состав блюда и трофей охоты');
  }
  const needed = new Map<string, number>([[`heliana:essence:${attempt.essence}`, 1]]);
  for (const [index, id] of attempt.ingredients.entries()) {
    if (id === null) continue;
    if (!(index === 0 && id === dish.boss) && !materials.some(row =>
      row.materialId === id && helianaEdibleKind(row) === dish.slots[index])) throw new Error('Компонент не подходит к рецепту');
    needed.set(id, (needed.get(id) ?? 0) + 1);
  }
  const extra = attempt.cuisineIngredientId;
  const extraMaterial = extra ? materials.find(row => row.materialId === extra) : undefined;
  const extraKind = extraMaterial && helianaEdibleKind(extraMaterial);
  if (extra) {
    if (!extraKind) throw new Error('Для Коллегии кулинарного искусства выберите съедобный компонент');
    needed.set(extra, (needed.get(extra) ?? 0) + 1);
  }
  const debits = new Map([...needed].map(([id, quantity]) => {
    const line = campaign.entries.find(row => row.materialId === id && row.ruleSetId === 'heliana' &&
      row.sourceBookId === 'heliana-en-v2' && row.unit === 'шт.' && !row.instance && row.quantity >= quantity);
    if (!line) throw new Error('Недостаточно ингредиентов или эссенции');
    return [line, quantity] as const;
  }));
  const bonus = helper ? helper.proficient ? helper.proficiency : Math.floor(helper.proficiency / 2) : 0;
  const margin = attempt.checkTotal + bonus - helianaCookingDc(dish);
  // EN PDF 152. Even a margin of −13 produces food with four flaws.
  const { flaws, boons } = helianaMealQuirkCounts(margin, attempt.essence);
  const rolls = [...attempt.quirkRolls];
  if (rolls.length !== flaws + boons || new Set(rolls).size !== rolls.length ||
      rolls.some(roll => !Number.isInteger(roll) || roll < 1 || roll > 8)) {
    throw new Error(`Нужно ${flaws + boons} разных результатов d8. Повторы перебрасываются.`);
  }
  const quirks = rolls.length ? ` · мастер: ${rolls.map(roll => `d8 ${roll} — ${(flaws ? cookingFlaws : cookingBoons)[roll - 1]}`).join(', ')} · PDF 153` : '';
  const bossEffect = authenticBossDish ? helianaBossMealEffect(dish, attempt.essence) : undefined;
  const bossNote = bossEffect ? ` · эффект трофея (PDF 145–146): ${bossEffect}` :
    dish.boss ? ' · замена трофея по PDF 146: эффект охоты отсутствует' : '';
  const ingredientNotes = attempt.ingredients.flatMap((id, index) => {
    if (!id) return [];
    const creature = materials.find(row => row.materialId === id)?.creatureType ?? huntFoodTypes.get(id.split(':')[1]);
    const effect = creature && helianaFoodEffect(dish.slots[index], creature, tier);
    return effect ? [` · ${dish.slots[index]} (${creature}, PDF ${effect.pdf}): ${effect.description}`] : [];
  }).join('');
  const extraEffect = margin >= 0 && extraMaterial && extraKind ? helianaFoodEffect(extraKind, extraMaterial.creatureType, tier) : undefined;
  const extraNote = extraMaterial ? ` · Коллегия кулинарного искусства, PDF 181: ${extraMaterial.name}${extraEffect ? ` — ${extraEffect.description} · PDF ${extraEffect.pdf}` : margin < 0 ? ' — эффект не получен' : ''}` : '';
  const note = `${rarity[tier]} · изъяны: ${flaws}, преимущества: ${boons}${quirks} · съесть за 1 ч, эффект 8 ч · PDF 142–144, 152${bossNote}${ingredientNotes}${extraNote}`;
  const used = [...attempt.ingredients.map(id => id ?? 'немагическая замена'), ...(extra ? [extra] : [])].join(', ');
  const delayedFlaws = flaws ? rolls.filter(roll => roll === 5 || roll === 6) : [];
  const product = { materialId: `heliana:meal:${helianaDishKey(dish)}`, materialName: dish.name, quantity: 1,
    unit: 'шт.', ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
    instance: { id: operationId, charges: 0, helianaMeal: { portions, remaining: portions,
      ...(delayedFlaws.length ? { delayedFlaws } : {}) } },
    note: `${note} · состав: ${used}` };
  const changes = [...debits].map(([line, amount]) => ({ ...line, quantity: -amount }));
  const operation: OperationRecord = { id: operationId, campaignId, kind: 'craft', outcome: 'success',
    subjectId, timestamp: now, duration: '1 ч · PDF 142', summary: `${dish.name} · ${note} · состав: ${used}`,
    changes: [...changes, product] };
  const entries = campaign.entries.flatMap(row => {
    const count = debits.get(row);
    return count === undefined ? [row] : row.quantity > count ? [{ ...row, quantity: row.quantity - count }] : [];
  });
  return { ...state, campaigns: state.campaigns.map(row => row === campaign
    ? { ...row, entries: [...entries, product], history: [operation, ...row.history] } : row) };
}

// EN PDF 142–143. Time is supplied in in-game minutes from the end of cooking.
export function consumeHelianaMeal(
  state: WorkspaceState, campaignId: string, operationId: string, mealId: string,
  attempt: { eater: string; size: 'medium-or-smaller' | 'large'; minutesBeforeEating: number;
    delayedRolls?: Partial<Record<5 | 6, number>> }, now: string,
) {
  const eater = attempt.eater.trim();
  if (!operationId.trim() || !mealId.trim() || !eater ||
      !Number.isFinite(attempt.minutesBeforeEating) || attempt.minutesBeforeEating < 0 ||
      !['medium-or-smaller', 'large'].includes(attempt.size)) throw new Error('Укажите едока, размер и игровое время');
  const subjectId = `heliana:meal-use:${mealId}`;
  const prior = state.campaigns.flatMap(row => row.history).find(row => row.id === operationId);
  if (prior) {
    if (prior.kind === 'material-use' && prior.subjectId === subjectId && prior.campaignId === campaignId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const campaign = state.campaigns.find(row => row.id === campaignId);
  const entry = campaign?.entries.find(row => row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' &&
    row.materialId.startsWith('heliana:meal:') && row.instance?.id === mealId);
  if (!campaign || !entry?.instance) throw new Error('Блюдо отсутствует в запасе');
  const meal = entry.instance.helianaMeal ?? { portions: 4, remaining: 4 };
  const spent = attempt.size === 'large' ? meal.portions : 1;
  if (spent > meal.remaining) throw new Error('Крупному существу нужна полная порция блюда');
  const remaining = meal.remaining - spent;
  const replacement = remaining > 0 ? { ...entry, instance: { ...entry.instance, helianaMeal: { ...meal, remaining } } } : undefined;
  const fresh = attempt.minutesBeforeEating + 10 <= 60;
  const scheduled = fresh ? (meal.delayedFlaws ?? []).map(flaw => {
    const sides = flaw === 5 ? 8 : 4;
    const delay = attempt.delayedRolls?.[flaw];
    if (delay === undefined || !Number.isSafeInteger(delay) || delay < 1 || delay > sides) {
      throw new Error(`Мастеру нужен бросок d${sides} для ${cookingFlaws[flaw - 1]}`);
    }
    return `${cookingFlaws[flaw - 1]} через ${delay} ч после окончания еды`;
  }) : [];
  const operation: OperationRecord = {
    id: operationId, campaignId, kind: 'material-use', outcome: 'success', subjectId, timestamp: now, duration: '10 мин · PDF 142',
    summary: `${eater} · ${entry.materialName ?? entry.materialId} · порций ${spent} · осталось ${remaining} · ${fresh
      ? 'эффекты на 8 ч, заменяют прежнее блюдо' : 'час после приготовления истёк, без магических эффектов'}` +
      (scheduled.length ? ` · мастер: ${scheduled.join(', ')} · PDF 153` : ''),
    changes: [{ ...entry, quantity: -1 }, ...(replacement ? [replacement] : [])],
  };
  return { ...state, campaigns: state.campaigns.map(row => row === campaign ? {
    ...row, entries: row.entries.flatMap(line => line === entry ? replacement ? [replacement] : [] : [line]),
    history: [operation, ...row.history],
  } : row) };
}
