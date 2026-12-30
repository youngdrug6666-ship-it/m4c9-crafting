import { privateTable } from "../privateRuntime/tables";
const dndsuDonors=privateTable<{ ankheg: { name: string; url: string; edition: string; }; "hell hound": { name: string; url: string; edition: string; }; aboleth: { name: string; url: string; edition: string; }; "bearded devil": { name: string; url: string; edition: string; }; balor: { name: string; url: string; edition: string; }; wolf: { name: string; url: string; edition: string; }; "water elemental": { name: string; url: string; edition: string; }; "air elemental": { name: string; url: string; edition: string; }; vrock: { name: string; url: string; edition: string; }; vampire: { name: string; url: string; edition: string; }; gnome: { name: string; url: string; edition: string; }; "giant spider": { name: string; url: string; edition: string; }; griffon: { name: string; url: string; edition: string; }; gorgon: { name: string; url: string; edition: string; }; "clay golem": { name: string; url: string; edition: string; }; dryad: { name: string; url: string; edition: string; }; duergar: { name: string; url: string; edition: string; }; djinni: { name: string; url: string; edition: string; }; unicorn: { name: string; url: string; edition: string; }; "iron golem": { name: string; url: string; edition: string; }; "earth elemental": { name: string; url: string; edition: string; }; "phase spider": { name: string; url: string; edition: string; }; efreeti: { name: string; url: string; edition: string; }; "pit fiend": { name: string; url: string; edition: string; }; goat: { name: string; url: string; edition: string; }; cat: { name: string; url: string; edition: string; }; cultist: { name: string; url: string; edition: string; }; couatl: { name: string; url: string; edition: string; }; "stone golem": { name: string; url: string; edition: string; }; kraken: { name: string; url: string; edition: string; }; bat: { name: string; url: string; edition: string; }; "flying sword": { name: string; url: string; edition: string; }; "ice mephit": { name: string; url: string; edition: string; }; lion: { name: string; url: string; edition: string; }; "ice devil": { name: string; url: string; edition: string; }; lich: { name: string; url: string; edition: string; }; "magma mephit": { name: string; url: string; edition: string; }; mimic: { name: string; url: string; edition: string; }; mummy: { name: string; url: string; edition: string; }; "flesh golem": { name: string; url: string; edition: string; }; mammoth: { name: string; url: string; edition: string; }; rhinoceros: { name: string; url: string; edition: string; }; "invisible stalker": { name: string; url: string; edition: string; }; eagle: { name: string; url: string; edition: string; }; ogre: { name: string; url: string; edition: string; }; "fire elemental": { name: string; url: string; edition: string; }; spider: { name: string; url: string; edition: string; }; "awakened tree": { name: string; url: string; edition: string; }; ghost: { name: string; url: string; edition: string; }; bulette: { name: string; url: string; edition: string; }; "shambling mound": { name: string; url: string; edition: string; }; wraith: { name: string; url: string; edition: string; }; planetar: { name: string; url: string; edition: string; }; rakshasa: { name: string; url: string; edition: string; }; owl: { name: string; url: string; edition: string; }; sprite: { name: string; url: string; edition: string; }; elephant: { name: string; url: string; edition: string; }; salamander: { name: string; url: string; edition: string; }; solar: { name: string; url: string; edition: string; }; troll: { name: string; url: string; edition: string; }; treant: { name: string; url: string; edition: string; }; wight: { name: string; url: string; edition: string; }; "black pudding": { name: string; url: string; edition: string; }; "shield guardian": { name: string; url: string; edition: string; }; }>("src/data/dndsu2014Donors.json");

const creatureTypes: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#creatureTypes@4ea29935545c");

const rarities: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#rarities@9e26c7864120");

export const helianaCreatureTypeLabel = (type: string) => creatureTypes[type] ?? type;
export const helianaRarityLabel = (rarity: string) => rarity.split('/').map(value=>{
 const key=value.trim().toLowerCase().replaceAll('-',' ');
 return rarities[key] ?? ({artifact:'артефакт',nonmagical:'немагическая','requires attunement':'требует настройки','very rare':'очень редкая'} as Record<string,string>)[key] ?? value.trim();
}).join(' / ');

const weapons: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#weapons@4a608c4a89d0");
export const helianaWeaponLabel = (id: string, original: string) => weapons[id] ? `${weapons[id]} (${original})` : original;

const itemTypes: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#itemTypes@f141c2fce9fe");
export const helianaItemTypeLabel = (type: string) => itemTypes[type] ?? type;

const rawMaterials: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#rawMaterials@f09369340c7a");
export function helianaRawMaterialLabel(id: string, fallback: string = id) {
  const refined = /^heliana:refined:(.+)-(cloth|ingots|timber)$/.exec(id);
  const raw = /^heliana:raw:(.+?)(?:-ore)?$/.exec(id);
  const name = rawMaterials[refined?.[1] ?? raw?.[1] ?? ''];
  if (!name) return fallback;
  const product = refined ? ({ cloth: 'Ткань', ingots: 'Слитки', timber: 'Древесина' } as Record<string, string>)[refined[2]] : 'Сырьё';
  return `${product}: ${name}`;
}

const components = privateTable<Map<string, string>>("src/data/helianaLabels.ts#components@64d8b312f774");

export const helianaComponentLabel = (name: string) => {
  const key = name.toLowerCase();
  return components.get(key) ?? (key.endsWith(' essence') ? essences[key.slice(0, -8)] : undefined) ?? name;
};

const checks: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#checks@5dc7b897ce3f");
const schools: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#schools@60287505d638");
const essences: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#essences@17c5ca8c5695");
export const helianaCheckLabel = (name: string) => checks[name] ?? name;
export const helianaSchoolLabel = (name: string) => schools[name] ?? name;
export const helianaEssenceLabel = (name: string) => essences[name] ?? name;

const sizes: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#sizes@c7e3e60102c5");
export const helianaSizeLabel = (size: string) => sizes[size] ?? size;

const tools: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#tools@fe7eab11dd48");
const abilities: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#abilities@7009a6c72c29");
export const helianaToolLabel = (tool: string) => tools[tool] ?? tool;
export const helianaAbilityLabel = (ability: string) => abilities[ability] ?? ability;

const donorAbilities: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#donorAbilities@f4e570b22b3e");
const metatagNames: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#metatagNames@b59daf993546");
const damageLabels: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/data/helianaLabels.ts#damageLabels@9611ae25ebd0");
export function helianaMetatagLabel(tag: string) {
  const score = /^(Str|Dex|Con|Int|Wis|Cha)\s*≥\s*(\d+)\*?$/.exec(tag);
  if (score) return `${donorAbilities[score[1]]} существа-донора ≥ ${score[2]}`;
  const dragon = /^Dragon with resistance or immunity to (\w+)$/.exec(tag);
  if (dragon && damageLabels[dragon[1]]) return `Дракон с сопротивлением или иммунитетом к ${damageLabels[dragon[1]]}`;
  const official = (dndsuDonors as Record<string, { name: string }>)[tag.toLowerCase()];
  const name = official?.name ?? metatagNames[tag.toLowerCase()];
  return name ? `${name} (${tag})` : tag;
}
