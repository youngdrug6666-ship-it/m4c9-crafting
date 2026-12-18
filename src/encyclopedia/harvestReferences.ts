import data from './harvestRules.json';
import type {HarvestRuleReference} from './types';
export const harvestRuleReferences=data as HarvestRuleReference[];
export const findHarvestRule=(bookId:string)=>harvestRuleReferences.find(rule=>rule.bookId===bookId);
const typeAliases:Record<string,string>={аберрант:'aberration',аберрация:'aberration',зверь:'beast',небожитель:'celestial',конструкт:'construct',дракон:'dragon',элементаль:'elemental',фея:'fey',исчадие:'fiend',великан:'giant',гуманоид:'humanoid',монстр:'monstrosity',слизь:'ooze',растение:'plant',нежить:'undead'};
export function harvestSkill(bookId:string,creatureType?:string):string|undefined {
 const key=creatureType?.trim().toLocaleLowerCase('ru');if(!key)return undefined;
 return findHarvestRule(bookId)?.skillByType?.[typeAliases[key]??key];
}
