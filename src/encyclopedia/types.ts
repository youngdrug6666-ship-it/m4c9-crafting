/** Explicit field states distinguish absent extraction from inapplicable book rules. */
export type FieldState<T> =
 | {status:'confirmed';value:T;references:SourceReference[]}
 | {status:'not-applicable';reason:string;references:SourceReference[]}
 | {status:'missing';reason:string}
 | {status:'disputed';reason:string;references:SourceReference[]};
export interface SourceReference {bookId:string;edition:string;pdfPage?:number;printedPage?:number;url?:string;reviewId?:string}
export interface ItemDescription {
 itemId:string;russianName:string;englishName?:string;alternativeNames?:string[];
 itemType:FieldState<string>;rarity:FieldState<string>;
 attunement:FieldState<{required:boolean;restrictions?:string}>;
 summary:string;effects:string[];breathProfiles?:{name:string;traits:string[]}[];artifactCounts?:import('./artifactProperties').ArtifactCounts;creatures?:import('./creatureReferences').CreatureReference[];spells?:import('./spellReferences').SpellReference[];ruleLinks?:{label:string;url:string}[];activation?:string[];charges?:string[];
 savingThrows?:string[];restrictions?:string[];curse?:string[];
 variantIds?:string[];baseArmorProfileIds?:string[];baseWeaponProfileIds?:string[];references:SourceReference[];
 verificationStatus:'confirmed'|'partial'|'awaiting-review';
 publicationStatus:'public'|'personal-only'|'unresolved';
}
export interface MaterialProperties {
 materialId:string;summary:string;independentUses:string[];
 quantityBasis:FieldState<'per-unit'|'whole-yield'|'variable'>;
 priceBasis:FieldState<'per-unit'|'whole-yield'|'variable'>;
 weightBasis:FieldState<'per-unit'|'whole-yield'|'variable'>;
 references:SourceReference[];verificationStatus:'confirmed'|'partial'|'awaiting-review';
}
export interface HarvestRuleReference {
 id:string;system:'hamund'|'heliana'|'kibbles';bookId:string;
 summary:string;checks:string[];proficiency:string[];tools:string[];skillByType?:Record<string,string>;
 difficulty:string;duration:string;durationSummary?:string;tableValues?:string[];outcome:string;failure:string;
 restrictions:string[];supplies:string[];references:SourceReference[];
}
export interface RecipeReferenceVariant {
 catalogChoice?:string;
 potionWork?:{materialsGp:number;manufactureHours:number;enchantHours:number};
 workshopChoice?:{beads:number}|{tier:number;time?:'attunement'|'non-attunement'};
 id:string;label:string;rarity?:string;
 ingredients:{id?:string;name:string;quantity?:number;unit?:string}[];
 base?:string;
 facts:{label:string;value:string}[];
 conditions:string[];references:SourceReference[];
 status:'supported'|'blocked';blockedReason?:string;
}
export function hasCompleteDescription(description:ItemDescription|undefined):boolean {
 return !!description && description.verificationStatus==='confirmed' &&
 description.publicationStatus!=='unresolved' && description.effects.some(effect=>effect.trim().length>0) &&
 description.summary.trim().length>0 && description.references.length>0 &&
 [description.itemType,description.rarity,description.attunement].every(field=>field.status==='confirmed'||field.status==='not-applicable');
}
