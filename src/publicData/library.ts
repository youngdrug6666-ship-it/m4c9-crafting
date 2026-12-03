import data from './fiveSystems.json';
import {loadHarvestCatalog,parseHarvestBatch} from '../private/harvestBatch';
import {listHamundRecipes,parseHamundRecipeBatch} from '../private/hamundRecipes';
import {loadV2Catalog,parseV2Catalog} from '../private/hamundV2Catalog';
import {listV2Recipes,parseV2Recipes} from '../private/hamundV2Recipes';
import {loadV3HarvestRows,parseV3HarvestRows,loadV3Recipes,loadV3Quests,loadV3Trinkets} from '../private/hamundV3Catalog';
import {parseV3Recipes} from '../private/hamundV3Recipes';
import {parseV3Quests} from '../private/hamundV3Quests';
import {parseV3Trinkets} from '../private/hamundV3Trinkets';
import {loadHelianaRecipeText,parseHelianaRecipeCatalog} from '../private/helianaRecipeCatalog';
import {loadHelianaHarvestText,parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';
import {loadHelianaGatheringText,parseHelianaGatheringTable} from '../rulesets/helianaMundaneGathering';
import {loadHelianaWeaponText} from '../private/helianaWeaponCatalog';
import {parseHelianaWeaponTable} from '../rulesets/helianaManufacturing';

/** Built-ins are read-only. Never writes campaigns, history, imports or source databases. */
export function overlay<T>(base:readonly T[],personal:readonly T[],key:(row:T)=>string):T[]{
 const rows=new Map(base.map(row=>[key(row),row]));
 for(const row of personal){const prior=rows.get(key(row));
  if(prior&&typeof prior==='object'&&'blockedReason' in prior&&prior.blockedReason){rows.set(key(row),{...row,blockedReason:prior.blockedReason,...('status' in prior?{status:prior.status}:{})});}
  else rows.set(key(row),row);
 }return [...rows.values()];
}
const byId=<T extends {id:string}>(a:readonly T[],b:readonly T[])=>overlay(a,b,r=>r.id);
const h1=parseHarvestBatch(JSON.stringify(data.harvest));
const craft1=parseHamundRecipeBatch(JSON.stringify(data.hamundCraft)).recipes;
const h2=parseV2Catalog(JSON.stringify(data.harvestV2));
const craft2=parseV2Recipes(JSON.stringify(data.hamundCraftV2)).recipes;
const h3=parseV3HarvestRows(JSON.stringify(data.harvestV3));
const craft3=parseV3Recipes(JSON.stringify(data.hamundCraftV3),h3);
const quests=parseV3Quests(JSON.stringify(data.questsV3));
const trinkets=parseV3Trinkets(JSON.stringify(data.trinketsV3));
const typeText=JSON.stringify(data.helianaTypeHarvest),recipeText=JSON.stringify(data.helianaRecipes),gatheringText=JSON.stringify(data.helianaGathering),weaponText=JSON.stringify(data.helianaWeapons);
parseHelianaTypeHarvest(typeText);parseHelianaRecipeCatalog(recipeText);parseHelianaGatheringTable(gatheringText);parseHelianaWeaponTable(weaponText);
export async function availableHarvestCatalog(){const own=await loadHarvestCatalog();return own?{...h1,...own,monsters:byId(h1.monsters,own.monsters),harvestEntries:byId(h1.harvestEntries,own.harvestEntries)}:h1;}
export async function availableHamundRecipes(){return byId(craft1,await listHamundRecipes());}
export async function availableV2Catalog(){const own=await loadV2Catalog();return own?{...h2,...own,records:byId(h2.records,own.records)}:h2;}
export async function availableV2Recipes(){return byId(craft2,await listV2Recipes());}
export async function availableV3HarvestRows(){return byId(h3,await loadV3HarvestRows());}
export async function availableV3Recipes(){return byId(craft3,await loadV3Recipes());}
export async function availableV3Quests(){return overlay(quests,await loadV3Quests(),r=>`${r.pdfPage}:${r.column}:${r.ordinal}`);}
export async function availableV3Trinkets(){return overlay(trinkets,await loadV3Trinkets(),r=>`${r.pdfPage}:${r.group}`);}
type RawPack={version:1;source:string;records:({id:string}&Record<string,unknown>)[]};
export async function availableHelianaRecipeText(){const own=await loadHelianaRecipeText();if(!own)return recipeText;parseHelianaRecipeCatalog(own);
 const packs=JSON.parse(own);const personal=(Array.isArray(packs)?packs:[packs]) as RawPack[];
 const baseline=data.helianaRecipes as unknown as RawPack[];
 return JSON.stringify([{version:1,source:'heliana-en-v2',records:byId(baseline.flatMap(p=>p.records),personal.flatMap(p=>p.records))}]);}
export async function availableHelianaHarvestText(){const own=await loadHelianaHarvestText();if(!own)return typeText;parseHelianaTypeHarvest(own);const personal=JSON.parse(own);
 return JSON.stringify({...data.helianaTypeHarvest,...personal,tables:overlay(data.helianaTypeHarvest.tables as unknown[][],personal.tables as unknown[][],r=>String(r[0]))});}
export async function availableHelianaGatheringText(){const own=await loadHelianaGatheringText();return own??gatheringText;}
export async function availableHelianaWeaponText(){const own=await loadHelianaWeaponText();return own??weaponText;}
