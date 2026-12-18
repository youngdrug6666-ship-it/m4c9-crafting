import { privateTable } from "../privateRuntime/tables";

type System = "kibbles" | "hamund2" | "hamund3";
export const matches: Readonly<Partial<Record<string, Partial<Record<System, readonly string[]>>>>> = privateTable<Readonly<Partial<Record<string, Partial<Record<System, readonly string[]>>>>>>("src/components/HelianaAlternativeRecipes.tsx#matches@e4caa1a29b48");

import type { PlayerRecord } from './catalog';

// These links describe families or recipes with a materially different result.
const separateVariants = new Set([
  'armor-plus-one','armor-plus-two','helm-of-brilliance','iron-flask','bag-of-tricks-any','philter-of-love',
]);

export function groupEquivalentItems(records: readonly PlayerRecord[]) {
  const groups = new Map<string, PlayerRecord[]>();
  const representativeById = new Map<string,string>();
  const overlap = new Map<string,number>();
  const items = records.filter(record => record.section === 'items');
  const itemsByRecipe = new Map<string,PlayerRecord[]>();
  for (const item of items) for (const id of new Set([item.id,...(item.related ?? [])])) {
    const linked = itemsByRecipe.get(id) ?? [];
    linked.push(item);
    itemsByRecipe.set(id,linked);
  }
  for (const [id, systems] of Object.entries(matches)) {
    if (separateVariants.has(id)) continue;
    const canonical = items.find(item => item.id === id && item.source === 'heliana-en-v2');
    if (!canonical) continue;
    const expectedSources = {kibbles:'kibbles-ru',hamund2:'hamund-v2-ru',hamund3:'hamund-v3-ru'} as const;
    const equivalents = new Set<PlayerRecord>();
    for (const system of Object.keys(expectedSources) as System[]) for (const recipe of systems?.[system] ?? []) {
      for (const item of itemsByRecipe.get(recipe) ?? []) if (item.source === expectedSources[system]) equivalents.add(item);
    }
    if (!equivalents.size) continue;
    const group = [canonical,...equivalents];
    groups.set(id,group);
    for (const item of group) overlap.set(item.id,(overlap.get(item.id) ?? 0)+1);
  }
  for (const [id,group] of groups) {
    const unambiguous = group.filter(item => overlap.get(item.id) === 1);
    if (unambiguous[0]?.id !== id || unambiguous.length < 2) {
      groups.delete(id);
      continue;
    }
    groups.set(id,unambiguous);
    for (const item of unambiguous) representativeById.set(item.id,id);
  }
  // Source-defined recipe families are presentation variants. Never infer them
  // from similar names or join through an existing cross-book identity group.
  const families=new Map<string,PlayerRecord[]>();
  for(const item of items)if(item.familyId){
    const key=item.source+'\0'+item.familyId;
    families.set(key,[...(families.get(key)??[]),item]);
  }
  for(const family of families.values()){
    if(family.length<2||family.some(item=>representativeById.has(item.id)))continue;
    const id=family[0].id;groups.set(id,family);
    for(const item of family)representativeById.set(item.id,id);
  }
  return { groups, representativeById };
}
