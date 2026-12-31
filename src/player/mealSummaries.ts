import type {KMeal} from './kibblesMeals';
import type {helianaDishes} from '../rulesets/helianaCooking';

// Short labels for the index only. The cards use the full effects and conditions.
const kibbleEffects:Partial<Record<string,string>>={
  common:'Дополнительные Кости Хитов после продолжительного отдыха',
  sea:'Иммунитет к морской болезни и помощь в управлении судном',
  poison:'Сопротивление яду и преимущество на спасброски от отравления',
  element:'Сопротивление холоду, огню или электричеству на 24 ч',
  heroes:'Эффект заклинания «Пир героев»',
  jerky:'Огненное дыхание и защита от магического сна на 10 мин',
  morph:'«Смена обличья» без концентрации',
  mint:'Защита от магического сна и до трёх степеней истощения во время жевания',
  sticks:'Преимущество на Восприятие и распознавание иллюзий',
  quick:'«Ускорение» на 1к4 раунда',
  iron:'Одной порции хватает на день',
  bread:'Восстановление 1 хита и сытость на день',
};
export function kMealSummary(d:KMeal){
  if(['meat','hearty','supermeat','legendmeat'].includes(d.id)){
    return '+'+d.grade+' к проверкам и спасброскам по сильнейшей характеристике донора или его черта';
  }
  if(['enhance','wonder','super','legend'].includes(d.id)){
    return 'Обмен Костей Хитов на временные хиты, ячейку '+d.grade+'-го уровня или вдохновение';
  }
  return kibbleEffects[d.id]??d.effect;
}

type Dish=typeof helianaDishes[number];
// The donor and essence determine the exact effect of each ordinary slot.
const ingredientEffects:Record<Dish['slots'][number],string>={
  eye:'особые чувства или бонус к навыку',
  fat:'снижение входящего урона',
  flesh:'дополнительный урон при попадании',
  blood:'дополнительный урон по существам типа донора',
  bone:'защита от состояний или восстановление хитов',
  egg:'изменение тела или способа передвижения',
  heart:'поиск существ типа донора',
  liver:'ответный урон в ближнем бою',
  brain:'телепатия или бонус к проверкам',
  spice:'магические свойства или дополнительные хиты',
};
const trophyEffects:Partial<Record<string,string>>={
  'Aboleth Ramen':'увеличенная досягаемость оружия',
  'Jello Shot':'сопротивление полученному типу урона',
  'Mushroom Mélange':'обнаружение трупов',
  'Rakoyaki':'защита от заклинаний',
  'Skrapyard Sosig':'временные хиты в начале хода',
  'Tongue Twister Tart':'превращение в предмет мебели',
  'Magnetite Curry':'защита от немагического оружия с железом',
  'Dumpleyengs':'заклинание без компонентов',
  'Suneater Steak and Eggs':'восстановление хитов на солнце',
  'Tar-rasque Marrow Broth':'некротический урон после попадания по вам магией',
};
export function hMealSummary(d:Dish){
  return d.slots.map((slot,i)=>d.boss&&i===0?trophyEffects[d.name]??'особый эффект трофея':ingredientEffects[slot]).join(' · ');
}
