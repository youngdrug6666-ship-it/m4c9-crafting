import { books, harvestEntries, items, materials, monsters, recipes } from './demo';
import type { HarvestEntry, Item, Material, Monster, Recipe } from '../types/catalog';

export type Section = 'items' | 'monsters' | 'materials' | 'recipes';
export type CatalogRecord = Item | Monster | Material | Recipe;
export const collections = { items, monsters, materials, recipes };
export const normalize = (value: string) => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
export const sourceName = (bookId: string) => books.find(x => x.id === bookId)?.name.ru ?? ({ 'tracker':'Combat Tracker', 'kibbles-casting': 'Kibbles’ Casting Compendium', 'hamund-v1-ru': 'Хамунд · том 1', 'hamund-v2-ru': 'Хамунд · том 2', 'hamund-v3-ru': 'Хамунд · том 3', 'hamund-v3-en': 'Хамунд · том 3', 'kibbles-ru': 'Кибблз', 'heliana-en-v2': 'Heliana · v2.01' }[bookId] ?? (bookId==='public-reference'?'M4C9 · справочник существ':bookId==='user-created'?'По решению мастера':bookId==='srd51'?'SRD 5.1':'Неизвестный источник'));
export const byId = {
  item: (id: string) => items.find(x => x.id === id),
  monster: (id: string) => monsters.find(x => x.id === id),
  material: (id: string) => materials.find(x => x.id === id),
  recipe: (id: string) => recipes.find(x => x.id === id),
  harvest: (id: string) => harvestEntries.find(x => x.id === id),
};
export function recipesForItem(itemId: string): Recipe[] { return recipes.filter(x => x.itemId === itemId); }
export function recipesForMaterial(materialId: string): Recipe[] { return recipes.filter(x => x.ingredients.some(i => i.materialId === materialId)); }
export function harvestForMonster(monsterId: string): HarvestEntry[] { return harvestEntries.filter(x => x.monsterId === monsterId); }
export function harvestForMaterial(materialId: string): HarvestEntry[] { return harvestEntries.filter(x => x.materialId === materialId); }
export function materialsForMonster(monsterId: string): Material[] { return harvestForMonster(monsterId).flatMap(x => byId.material(x.materialId) ?? []); }
export function itemsForMonster(monsterId: string): Item[] {
  const materialIds = new Set(materialsForMonster(monsterId).map(x => x.id));
  const itemIds = new Set(recipes.filter(x => x.ingredients.some(i => materialIds.has(i.materialId))).map(x => x.itemId));
  return items.filter(x => itemIds.has(x.id));
}
export function validateCatalog() {
  const errors: string[] = [];
  const all = [...items, ...monsters, ...materials, ...recipes, ...harvestEntries];
  if (new Set(all.map(x => x.id)).size !== all.length) errors.push('Повторяются ID записей');
  for (const record of all) {
    if (!books.some(x => x.id === record.source.bookId)) errors.push(`Неизвестный источник: ${record.id}`);
    if (record.origin !== 'demo') errors.push(`Запись без DEMO: ${record.id}`);
  }
  for (const item of items) for (const id of item.recipeIds) if (!byId.recipe(id) || byId.recipe(id)?.itemId !== item.id) errors.push(`Битая связь предмета: ${item.id} → ${id}`);
  for (const recipe of recipes) {
    if (!byId.item(recipe.itemId)) errors.push(`Нет предмета для рецепта: ${recipe.id}`);
    for (const ingredient of recipe.ingredients) if (!byId.material(ingredient.materialId) || ingredient.quantity <= 0) errors.push(`Некорректный ингредиент: ${recipe.id} → ${ingredient.materialId}`);
  }
  for (const material of materials) {
    for (const id of material.recipeIds) if (!byId.recipe(id) || !byId.recipe(id)?.ingredients.some(x => x.materialId === material.id)) errors.push(`Битая связь материала с рецептом: ${material.id} → ${id}`);
    for (const id of material.harvestEntryIds) if (!byId.harvest(id) || byId.harvest(id)?.materialId !== material.id) errors.push(`Битая связь материала с добычей: ${material.id} → ${id}`);
  }
  for (const monster of monsters) for (const id of monster.harvestEntryIds) if (!byId.harvest(id) || byId.harvest(id)?.monsterId !== monster.id) errors.push(`Битая связь монстра: ${monster.id} → ${id}`);
  for (const harvest of harvestEntries) if (!byId.monster(harvest.monsterId) || !byId.material(harvest.materialId)) errors.push(`Битая связь добычи: ${harvest.id}`);
  return errors;
}
