import { privateTable } from "../privateRuntime/tables";
import type { HamundProfession, HamundRarity } from '../rulesets/hamundCrafting';
import type { VerifiedV3Row } from './hamundV3Catalog';
import { v3MundaneArmorTerms } from '../rulesets/hamundV3Mundane';

export const philterOfLoveRecipeId = 'hamund-v3-craft-philter-of-love';
export const philterOfLoveSourceNote = privateTable<string>("src/private/hamundV3Recipes.ts#text@c5ba25b1fefa1c91");

export interface VerifiedV3Recipe {
  id: string;
  itemId: string;
  bookId: 'hamund-v3-ru';
  name: string;
  pdfPage: number;
  printedPage: number;
  sourceEdition?: 'en';
  rarity: HamundRarity | 'artifact' | 'nonmagical';
  profession?: HamundProfession;
  kind: 'potion' | 'scroll' | 'oil' | 'poison' | 'other';
  ingredients: { materialId: string; quantity: number; unit: string; sourcePdfPage: number }[];
  status: 'visual-recipe-reviewed';
  notes: string[];
  itemChoices?: string[];
}

export function parseV3Recipes(text: string, harvest: readonly VerifiedV3Row[]): VerifiedV3Recipe[] {
  const recipes = JSON.parse(text) as VerifiedV3Recipe[];
  if (!Array.isArray(recipes) || !recipes.length) throw new Error('Пустой пакет рецептов тома III');
  const ids = new Set<string>();
  const materials = new Map(harvest.map(row => [row.id, row]));
  for (const recipe of recipes) {
    if (!recipe || recipe.status !== 'visual-recipe-reviewed' || recipe.bookId !== 'hamund-v3-ru' ||
        !/^hamund-v3-craft-[a-z0-9-]+$/.test(recipe.id) ||
        !/^hamund-v3-item-[a-z0-9-]+$/.test(recipe.itemId) || ids.has(recipe.id) ||
        typeof recipe.name !== 'string' || !recipe.name.trim() ||
        !Number.isInteger(recipe.pdfPage) ||
        (recipe.sourceEdition === 'en'
          ? recipe.pdfPage < 81 || recipe.pdfPage > 101
          : recipe.sourceEdition !== undefined || recipe.pdfPage < 103 || recipe.pdfPage > 132) ||
        recipe.printedPage !== recipe.pdfPage - 1 ||
        (Boolean(v3MundaneArmorTerms(recipe.id)) !== (recipe.rarity === 'nonmagical')) ||
        (recipe.rarity === 'nonmagical'
          ? recipe.pdfPage !== 103 || recipe.profession !== 'smith' || recipe.kind !== 'other' ||
            recipe.itemChoices !== undefined || recipe.ingredients?.length !== 1 ||
            recipe.ingredients[0]?.materialId !== 'hamund-v3-bronze-scout-quartz-plate' ||
            recipe.ingredients[0]?.quantity !== 1
          : recipe.rarity === 'artifact'
          ? recipe.pdfPage < 126 || recipe.profession !== undefined || recipe.kind !== 'other'
          : recipe.pdfPage >= 126 ||
            !['common', 'uncommon', 'rare', 'very-rare', 'legendary'].includes(recipe.rarity) ||
            !recipe.profession || !['alchemist', 'artificer', 'tinker', 'leatherworker', 'smith', 'wonderworker'].includes(recipe.profession)) ||
        !['potion', 'scroll', 'oil', 'poison', 'other'].includes(recipe.kind) ||
        (recipe.itemChoices !== undefined && (recipe.rarity === 'artifact' ||
          !Array.isArray(recipe.itemChoices) || !recipe.itemChoices.length ||
          !recipe.itemChoices.every(choice => typeof choice === 'string' && !!choice.trim() && choice.length <= 120) ||
          new Set(recipe.itemChoices).size !== recipe.itemChoices.length)) ||
        !Array.isArray(recipe.notes) || !recipe.notes.every(note => typeof note === 'string') ||
        !Array.isArray(recipe.ingredients) || !recipe.ingredients.length) {
      throw new Error('Повреждённый или непроверенный рецепт тома III');
    }
    const ingredientIds = new Set<string>();
    if (recipe.id === philterOfLoveRecipeId && (
      recipe.itemId !== 'hamund-v3-item-philter-of-love' || recipe.pdfPage !== 103 ||
      recipe.rarity !== 'uncommon' || recipe.profession !== 'alchemist' || recipe.kind !== 'potion' ||
      recipe.itemChoices !== undefined || recipe.ingredients.length !== 1 ||
      recipe.ingredients[0]?.materialId !== 'hamund-v3-gray-render-brain' ||
      recipe.ingredients[0]?.quantity !== 1 || recipe.ingredients[0]?.unit !== 'шт' ||
      recipe.ingredients[0]?.sourcePdfPage !== 74
    )) throw new Error('Не подтверждены требования Любовного зелья');
    for (const ingredient of recipe.ingredients) {
      const row = ingredient && materials.get(ingredient.materialId);
      if (!row || row.unit !== ingredient.unit || row.source.pdfPage !== ingredient.sourcePdfPage ||
          !Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0 ||
          ingredientIds.has(ingredient.materialId)) {
        throw new Error('Не подтверждён источник ингредиента: ' + recipe.id);
      }
      ingredientIds.add(ingredient.materialId);
    }
    ids.add(recipe.id);
  }
  return recipes.map(correctV3RecipeQuantity);
}

export function correctV3RecipeQuantity(recipe: VerifiedV3Recipe): VerifiedV3Recipe {
  const ingredient = recipe.ingredients[0];
  // English PDF 88 names an artificer for the Dragonreign Crown.
  if (recipe.id === 'hamund-v3-craft-crown-of-draconic-dominion' && recipe.pdfPage === 112 &&
      recipe.profession === 'tinker' && recipe.ingredients.length === 1 &&
      ingredient.materialId === 'hamund-v3-red-abishai-horn' && ingredient.quantity === 1) {
    return {...recipe, profession:'artificer'};
  }
  if (recipe.id === 'hamund-v3-craft-antimagic-crystal-dreadnought' && recipe.pdfPage === 105 &&
      recipe.ingredients.length === 1 && ingredient.materialId === 'hamund-v3-astral-dreadnought-eye' &&
      ingredient.quantity === 1) {
    return {...recipe, ingredients: [{...ingredient, quantity: 1 / 3}]};
  }
  // The English crafting index requires one claw. Two is the harvest yield.
  if (recipe.id === 'hamund-v3-craft-weapon-plus-two-wastrilith' && recipe.pdfPage === 103 &&
      recipe.ingredients.length === 1 && ingredient.materialId === 'hamund-v3-wastrilith-claw' &&
      ingredient.quantity === 2) {
    return {...recipe, ingredients: [{...ingredient, quantity: 1}]};
  }
  return recipe;
}
