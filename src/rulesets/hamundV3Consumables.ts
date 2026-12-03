import { privateTable } from "../privateRuntime/tables";
// EN PDF 77 halves both entries for consumables. These recipes describe application that uses up the material.
const consumableRecipePages = privateTable<Map<string, number>>("src/rulesets/hamundV3Consumables.ts#consumableRecipePages@51496da907bd");

export function v3ConsumablePage(recipeId: string): number | undefined {
  return consumableRecipePages.get(recipeId);
}
