import { privateTable } from "../privateRuntime/tables";
/** Hamund III PDF103 supplies the component; D&D 2014 supplies the downtime formula. */
const armorMarketValues = privateTable<Map<string, number>>("src/rulesets/hamundV3Mundane.ts#armorMarketValues@b754d84fe17f");

export const basicCrafting2014Source = 'https://www.dndbeyond.com/sources/dnd/basic-rules-2014/adventuring#Crafting';

export function v3MundaneArmorTerms(recipeId: string) {
  const marketGp = armorMarketValues.get(recipeId);
  if (marketGp === undefined) return undefined;
  return { marketGp, rawMaterialsGp: marketGp / 2, workdays: marketGp / 5 };
}
