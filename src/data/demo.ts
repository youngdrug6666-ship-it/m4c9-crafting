import type { HarvestEntry, Item, Material, Monster, Recipe, SourceBook } from '../types/catalog';
export const books: SourceBook[] = [
  { id: 'demo-field', name: { ru: 'DEMO · Полевой атлас' }, status: 'demo' },
  { id: 'demo-workshop', name: { ru: 'DEMO · Записки мастерской' }, status: 'demo' },
];
const field = { source: { bookId: 'demo-field' }, origin: 'demo' as const };
const workshop = { source: { bookId: 'demo-workshop' }, origin: 'demo' as const };
export const items: Item[] = [
  { ...workshop, id: 'demo-item-bow', name: { ru: 'Лунный лук', en: 'Moonbow' }, kind: 'Оружие', rarity: 'Редкий', attunement: true, recipeIds: ['demo-recipe-bow'] },
  { ...workshop, id: 'demo-item-potion', name: { ru: 'Эликсир искры', en: 'Spark Elixir' }, kind: 'Зелье', rarity: 'Необычный', recipeIds: ['demo-recipe-potion'] },
  { ...field, id: 'demo-item-cloak', name: { ru: 'Плащ тумана', en: 'Mist Cloak' }, kind: 'Чудесный предмет', rarity: 'Необычный', recipeIds: ['demo-recipe-cloak'] },
  { ...workshop, id: 'demo-item-shield', name: { ru: 'Щит виверны', en: 'Wyvern Shield' }, kind: 'Доспех', rarity: 'Очень редкий', recipeIds: ['demo-recipe-shield'] },
  { ...field, id: 'demo-item-charm', name: { ru: 'Подвеска прилива', en: 'Tide Charm' }, kind: 'Чудесный предмет', rarity: 'Обычный', recipeIds: ['demo-recipe-charm'] },
  { ...field, id: 'demo-item-lantern', name: { ru: 'Фонарь путника', en: 'Wayfarer Lantern' }, kind: 'Чудесный предмет', recipeIds: [] },
];
export const monsters: Monster[] = [
  { ...field, id: 'demo-monster-wyvern', name: { ru: 'Сумеречная виверна', en: 'Dusk Wyvern' }, kind: 'Дракон', challenge: '6', harvestEntryIds: ['demo-h-scale', 'demo-h-fang'] },
  { ...field, id: 'demo-monster-moth', name: { ru: 'Лунный мотылёк', en: 'Moon Moth' }, kind: 'Фея', challenge: '1', harvestEntryIds: ['demo-h-dust', 'demo-h-silk'] },
  { ...field, id: 'demo-monster-salamander', name: { ru: 'Искровая саламандра', en: 'Spark Salamander' }, kind: 'Элементаль', challenge: '3', harvestEntryIds: ['demo-h-ember'] },
  { ...workshop, id: 'demo-monster-heron', name: { ru: 'Туманная цапля', en: 'Mist Heron' }, kind: 'Зверь', challenge: '1/2', harvestEntryIds: ['demo-h-feather'] },
  { ...workshop, id: 'demo-monster-turtle', name: { ru: 'Приливная черепаха', en: 'Tide Turtle' }, kind: 'Зверь', challenge: '2', harvestEntryIds: ['demo-h-pearl', 'demo-h-shell'] },
];
export const materials: Material[] = [
  { ...field, id: 'demo-mat-scale', name: { ru: 'Сумеречная чешуя', en: 'Dusk Scale' }, category: 'Чешуя', rarity: 'Редкий', harvestEntryIds: ['demo-h-scale'], recipeIds: ['demo-recipe-bow', 'demo-recipe-shield'] },
  { ...field, id: 'demo-mat-fang', name: { ru: 'Клык виверны', en: 'Wyvern Fang' }, category: 'Кость', rarity: 'Необычный', harvestEntryIds: ['demo-h-fang'], recipeIds: ['demo-recipe-shield'] },
  { ...field, id: 'demo-mat-dust', name: { ru: 'Лунная пыльца', en: 'Moon Dust' }, category: 'Эссенция', rarity: 'Необычный', harvestEntryIds: ['demo-h-dust'], recipeIds: ['demo-recipe-bow', 'demo-recipe-potion'] },
  { ...field, id: 'demo-mat-silk', name: { ru: 'Лунный шёлк', en: 'Moon Silk' }, category: 'Волокно', rarity: 'Необычный', harvestEntryIds: ['demo-h-silk'], recipeIds: ['demo-recipe-cloak'] },
  { ...field, id: 'demo-mat-ember', name: { ru: 'Живой уголёк', en: 'Living Ember' }, category: 'Орган', rarity: 'Необычный', harvestEntryIds: ['demo-h-ember'], recipeIds: ['demo-recipe-potion'] },
  { ...workshop, id: 'demo-mat-feather', name: { ru: 'Туманное перо', en: 'Mist Feather' }, category: 'Перо', rarity: 'Обычный', harvestEntryIds: ['demo-h-feather'], recipeIds: ['demo-recipe-cloak'] },
  { ...workshop, id: 'demo-mat-pearl', name: { ru: 'Приливная жемчужина', en: 'Tide Pearl' }, category: 'Самоцвет', rarity: 'Редкий', harvestEntryIds: ['demo-h-pearl'], recipeIds: ['demo-recipe-charm'] },
  { ...workshop, id: 'demo-mat-shell', name: { ru: 'Панцирная пластина', en: 'Shell Plate' }, category: 'Панцирь', rarity: 'Обычный', harvestEntryIds: ['demo-h-shell'], recipeIds: [] },
];
export const recipes: Recipe[] = [
  { ...workshop, id: 'demo-recipe-bow', name: { ru: 'Лунный лук' }, itemId: 'demo-item-bow', ruleSetId: 'demo', ingredients: [{ materialId: 'demo-mat-scale', quantity: 2, unit: 'шт.' }, { materialId: 'demo-mat-dust', quantity: 1, unit: 'порция' }], tools: ['Инструменты резчика'], checks: [{ skill: 'Ловкость рук', dc: 14 }], duration: '3 дня' },
  { ...workshop, id: 'demo-recipe-potion', name: { ru: 'Эликсир искры' }, itemId: 'demo-item-potion', ruleSetId: 'demo', ingredients: [{ materialId: 'demo-mat-dust', quantity: 1, unit: 'порция' }, { materialId: 'demo-mat-ember', quantity: 1, unit: 'шт.' }], tools: ['Инструменты алхимика'], checks: [{ skill: 'Интеллект', dc: 12 }], duration: '1 день' },
  { ...field, id: 'demo-recipe-cloak', name: { ru: 'Плащ тумана' }, itemId: 'demo-item-cloak', ruleSetId: 'demo', ingredients: [{ materialId: 'demo-mat-silk', quantity: 2, unit: 'моток' }, { materialId: 'demo-mat-feather', quantity: 3, unit: 'шт.' }], tools: ['Инструменты ткача'], checks: [], duration: '2 дня' },
  { ...workshop, id: 'demo-recipe-shield', name: { ru: 'Щит виверны' }, itemId: 'demo-item-shield', ruleSetId: 'demo', ingredients: [{ materialId: 'demo-mat-scale', quantity: 3, unit: 'шт.' }, { materialId: 'demo-mat-fang', quantity: 1, unit: 'шт.' }], tools: ['Инструменты кузнеца'], checks: [{ skill: 'Сила', dc: 16 }], duration: '5 дней' },
  { ...field, id: 'demo-recipe-charm', name: { ru: 'Подвеска прилива' }, itemId: 'demo-item-charm', ruleSetId: 'demo', ingredients: [{ materialId: 'demo-mat-pearl', quantity: 1, unit: 'шт.' }], tools: ['Инструменты ювелира'], checks: [], duration: '1 день' },
];
export const harvestEntries: HarvestEntry[] = [
  { ...field, id: 'demo-h-scale', name: { ru: 'Чешуя виверны' }, monsterId: 'demo-monster-wyvern', materialId: 'demo-mat-scale', ruleSetId: 'demo', quantity: 3, unit: 'шт.', conditions: 'DEMO: после победы над существом', check: { skill: 'Разделка DEMO', dc: 12 } },
  { ...field, id: 'demo-h-fang', name: { ru: 'Клык виверны' }, monsterId: 'demo-monster-wyvern', materialId: 'demo-mat-fang', ruleSetId: 'demo', quantity: 1, unit: 'шт.', conditions: 'DEMO: при целой голове', check: { skill: 'Разделка DEMO', dc: 14 } },
  { ...field, id: 'demo-h-dust', name: { ru: 'Лунная пыльца' }, monsterId: 'demo-monster-moth', materialId: 'demo-mat-dust', ruleSetId: 'demo', quantity: 2, unit: 'порция', conditions: 'DEMO: бережный сбор', check: { skill: 'Разделка DEMO', dc: 11 } },
  { ...field, id: 'demo-h-silk', name: { ru: 'Лунный шёлк' }, monsterId: 'demo-monster-moth', materialId: 'demo-mat-silk', ruleSetId: 'demo', quantity: 2, unit: 'моток', conditions: 'DEMO: целые крылья', check: { skill: 'Разделка DEMO', dc: 13 } },
  { ...field, id: 'demo-h-ember', name: { ru: 'Живой уголёк' }, monsterId: 'demo-monster-salamander', materialId: 'demo-mat-ember', ruleSetId: 'demo', quantity: 1, unit: 'шт.', conditions: 'DEMO: огнеупорный сосуд', check: { skill: 'Разделка DEMO', dc: 15 } },
  { ...workshop, id: 'demo-h-feather', name: { ru: 'Туманное перо' }, monsterId: 'demo-monster-heron', materialId: 'demo-mat-feather', ruleSetId: 'demo', quantity: 4, unit: 'шт.', conditions: 'DEMO: неповреждённое оперение', check: { skill: 'Разделка DEMO', dc: 10 } },
  { ...workshop, id: 'demo-h-pearl', name: { ru: 'Приливная жемчужина' }, monsterId: 'demo-monster-turtle', materialId: 'demo-mat-pearl', ruleSetId: 'demo', quantity: 1, unit: 'шт.', conditions: 'DEMO: осмотр панциря', check: { skill: 'Разделка DEMO', dc: 12 } },
  { ...workshop, id: 'demo-h-shell', name: { ru: 'Панцирная пластина' }, monsterId: 'demo-monster-turtle', materialId: 'demo-mat-shell', ruleSetId: 'demo', quantity: 2, unit: 'шт.', conditions: 'DEMO: целый панцирь', check: { skill: 'Разделка DEMO', dc: 11 } },
];
