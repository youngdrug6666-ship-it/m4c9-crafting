import overrides from './baseArmorOverrides.json';
import data from './baseArmorProfiles.json';
import type {SourceReference} from './types';
export interface BaseArmorProfile {
 id:string;name:string;englishName:string;category:'light'|'medium'|'heavy'|'shield';purchasePriceGp:number;armorClass:string;
 strengthForFullSpeed:number|null;stealthDisadvantage:boolean;weightLb:number;don:string;doff:string;references:SourceReference[];
}
export const baseArmorProfiles=data as BaseArmorProfile[];
const byId=new Map(baseArmorProfiles.map(profile=>[profile.id,profile]));
export function findBaseArmorProfiles(ids:readonly string[]=[]):BaseArmorProfile[]{
 return [...new Set(ids)].flatMap(id=>{const profile=byId.get(id);return profile?[profile]:[];});
}

const exactOverrides=overrides as Record<string,string[]>;
/** A known recipe/item subtype outranks a generic official property family. */
export function resolveBaseArmorIds(fallback:readonly string[]=[],identities:readonly string[]=[]):readonly string[]{
 for(const id of identities){const exact=exactOverrides[id];if(exact)return exact.every(profile=>fallback.includes(profile))?exact:[];}
 return fallback;
}
