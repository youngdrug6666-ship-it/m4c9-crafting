import { privateTable } from "../privateRuntime/tables";
import {helianaCreatureTypeLabel} from '../data/helianaLabels';
import {helianaHarvestSkills} from './helianaHarvesting';
// EN PDF 147, 150. These descriptions are for the GM's reference.
const damageByCreature = privateTable<Map<string, string>>("src/rulesets/helianaFoodEffects.ts#damageByCreature@18c1dd5b31be");
const boneSaves = privateTable<Map<string, string>>("src/rulesets/helianaFoodEffects.ts#boneSaves@7efb04c5d48c");
const brainChecks = privateTable<Map<string, string>>("src/rulesets/helianaFoodEffects.ts#brainChecks@37090c1aa5e3");
const eyeSenses = privateTable<Map<string, string>>("src/rulesets/helianaFoodEffects.ts#eyeSenses@148cb2061420");
const area = privateTable<string[]>("src/rulesets/helianaFoodEffects.ts#area@70026849b322");

function eggEffect(creature: string, tier: number) {
  switch (creature) {
    case 'aberration': return `Щупальце держит предметы кроме доспехов и может захватывать существ. Для захвата Сила щупальца +${tier * 2}. Других атак оно не совершает.`;
    case 'beast': return privateTable<string>("src/rulesets/helianaFoodEffects.ts#text@cc53b64baeafe48c");
    case 'dragon': return `Клыки для безоружной атаки: ${['1d6', '1d8', '1d10', '1d12'][tier]} + модификатор Силы колющего урона.`;
    case 'fey': return 'Действует Chameleon Skin (PDF 505).';
    case 'humanoid': return ['Скорость плавания 30 фт.', 'Скорость плавания 45 фт.', 'Скорость полёта 15 фт.', 'Скорость полёта 30 фт.'][tier];
    case 'monstrosity': return `Чешуя позволяет использовать КД ${12 + tier} + модификатор Ловкости, если это выше КД в доспехах.`;
  }
}

function spiceEffect(creature: string, tier: number) {
  switch (creature) {
    case 'celestial': return 'Постоянный Feather Fall.' + (tier ? ` Скорость полёта ${[0, 15, 30, 60][tier]} фт.` : '');
    case 'elemental': return `Случайный стихийный заговор по d6 (PDF 151), можно применять по желанию. ${tier ? `Уровень заклинателя ${[0, 5, 11, 17][tier]}.` : 'Базовый уровень.'}`;
    case 'fey': return 'Действует Detect Evil and Good.' + (tier ? ' Также действует Detect Thoughts.' : '');
    case 'fiend': return `${(tier + 1) * 2}d4 временных хитов в начале каждой минуты.`;
    case 'plant': return 'Действует Speak with Plants.';
    case 'undead': return `Текущие и максимальные хиты увеличиваются на ${(tier + 1) * 2}d4.`;
  }
}

export function helianaFoodEffect(category: string, creature: string, tier: number) {
  if (!Number.isInteger(tier) || tier < 0 || tier > 3 || !Object.hasOwn(helianaHarvestSkills,creature)) return undefined;
  const rank = tier + 1;
  const die = ['1d4', '1d6', '1d8', '1d10'][tier];
  if (category === 'blood' && creature !== 'elemental') return {
    pdf: 147, description: `Первое попадание за ход по существу соответствующего типа (${helianaCreatureTypeLabel(creature)}) наносит ещё ${die} урона того же типа, что и атака.`,
  };
  if (category === 'bone') {
    const condition = boneSaves.get(creature);
    const description = condition ? `Преимущество на спасброски против ${condition}.` :
      creature === 'celestial' ? `${rank}d6 временных хитов в начале каждой минуты.` :
        creature === 'undead' ? `Преимущество на спасброски против болезней. Сразу восстановите ${rank}d4 + ${rank} хитов.` :
          creature === 'plant' ? 'Магия не может усыпить вас.' : undefined;
    return description ? { pdf: 147, description } : undefined;
  }
  if (category === 'brain') {
    const check = brainChecks.get(creature);
    const description = creature === 'aberration'
      ? `Телепатия с видимыми существами в пределах ${[30, 90, 300, 900][tier]} фт. при наличии общего языка.` +
        (tier >= 2 ? ' Преимущество на Проницательность.' : '') + (tier === 3 ? ' Действует Detect Thoughts.' : '')
      : check ? `+${rank} к проверкам ${check}.` : undefined;
    return description ? { pdf: 148, description } : undefined;
  }
  if (category === 'egg') {
    const description = eggEffect(creature, tier);
    return description ? { pdf: 148, description } : undefined;
  }
  if (category === 'eye') {
    const sense = eyeSenses.get(creature);
    const description = creature === 'beast' ? `+${rank} к Внимательности.` :
      creature === 'dragon' ? `+${rank} к Запугиванию.` :
        creature === 'monstrosity' ? `Тёмное зрение ${rank * 30} фт. или +${rank * 15} фт. к имеющемуся.` :
          sense ? `${sense}, радиус ${[10, 20, 60, 180][tier]} фт.` : undefined;
    return description ? { pdf: 149, description } : undefined;
  }
  if (category === 'heart' && creature !== 'elemental' && creature !== 'ooze') return {
    pdf: 151, description: `Чувствуете направление, но не расстояние, к живым сердцам существ соответствующего типа (${helianaCreatureTypeLabel(creature)}) в радиусе ${area[tier]} (у нежити — к неживым сердцам). Чувство блокируют 1 фут камня, 1 дюйм обычного металла, тонкий лист свинца либо 3 фута дерева или земли.`,
  };
  if (category === 'liver' && creature !== 'elemental' && creature !== 'undead') return {
    pdf: 151, description: `Существо соответствующего типа (${helianaCreatureTypeLabel(creature)}), попавшее по вам атакой ближнего боя, получает ${die} некротического урона. Повтор возможен после начала вашего следующего хода.`,
  };
  if (category === 'spice') {
    const description = spiceEffect(creature, tier);
    return description ? { pdf: 151, description } : undefined;
  }
  if (category !== 'fat' && category !== 'flesh') return undefined;
  const damage = creature === 'dragon' ? 'тип урона дыхания донора' :
    creature === 'giant' ? 'тип урона, связанный с донором по решению мастера' :
      category === 'flesh' && creature === 'plant' ? 'кислота' :
        category === 'flesh' && creature === 'ooze' ? undefined : damageByCreature.get(creature);
  if (!damage) return undefined;
  const qualifier = creature === 'dragon' || creature === 'giant'
    ? privateTable<string>("src/rulesets/helianaFoodEffects.ts#text@7b3ca1628fdcbfb3") : '';
  return { pdf: 150, description: (category === 'fat'
    ? `Уменьшите входящий урон (${damage}) на ${die} до применения сопротивления.`
    : `Первое попадание атакой за ход наносит ещё ${rank} урона (${damage}).`) + qualifier };
}
