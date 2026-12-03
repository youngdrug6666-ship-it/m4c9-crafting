import { privateTable } from "../privateRuntime/tables";
// EN PDF 367 (printed p. 366). The detached eye is a direct reward.
export const helianaBroodmotherRecipeLinks = privateTable<{ readonly hide: { readonly recipeId: "broodmothers-embrace"; readonly quantities: readonly [number, number, number]; }; readonly 'broodling-sac': { readonly recipeId: "broodslinger"; readonly quantities: readonly [number, number, number]; }; readonly eye: { readonly recipeId: "tome-of-living-memories"; readonly quantities: readonly [number, number, number]; }; }>("src/private/helianaHuntRecipeLinks.ts#helianaBroodmotherRecipeLinks@9dfee8ac814e");

// EN PDF 424. The recipe consumes the named Koboldzilla component.
export const helianaKoboldzillaRecipeLinks = privateTable<{ readonly 'dragonmaw-shield': { readonly part: "plating"; readonly base: string; }; readonly gunnspier: { readonly part: "gearing"; readonly base: string; }; readonly 'kobbold-flaymefrower': { readonly part: "arcanothermic-core"; }; readonly 'pneuma-blade': { readonly part: "lifespark"; readonly base: string; }; readonly 'rolly-turrit': { readonly part: "instructions"; }; readonly 'crawly-turrit': { readonly part: "instructions"; }; }>("src/private/helianaHuntRecipeLinks.ts#helianaKoboldzillaRecipeLinks@6a0f3374f7e1");

export const helianaSpecialHuntRecipeLinks: Record<string, {
  hunt: 'suneater' | 'veiled-lady' | 'tar-rasque' | 'tavern-mimic' | 'magnetite-dragon' | 'pygmy-rakshasa' | 'dreamholder' | 'polyhedrooze';
  creatureType: string; pdf: number; part: string; base?: string;
  chargesByRarity?: Readonly<Record<string, number>>;
  basesByRarity?: Readonly<Record<string, string>>;
  additionalParts?: readonly string[];
}> = privateTable<Record<string, {
  hunt: 'suneater' | 'veiled-lady' | 'tar-rasque' | 'tavern-mimic' | 'magnetite-dragon' | 'pygmy-rakshasa' | 'dreamholder' | 'polyhedrooze';
  creatureType: string; pdf: number; part: string; base?: string;
  chargesByRarity?: Readonly<Record<string, number>>;
  basesByRarity?: Readonly<Record<string, string>>;
  additionalParts?: readonly string[];
}>>("src/private/helianaHuntRecipeLinks.ts#helianaSpecialHuntRecipeLinks@48e37c7adcca");
