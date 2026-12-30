import {inExample} from '../player/exampleMode';
import data from './fiveSystems.json';
import {restoreStockRecipe} from '../rulesets/hamundStockCraft';
import {loadHarvestCatalog,parseHarvestBatch} from '../private/harvestBatch';
import {listHamundRecipes,parseHamundRecipeBatch,type HamundRecipe} from '../private/hamundRecipes';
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
export async function availableHarvestCatalog(){const own=inExample?undefined:await loadHarvestCatalog();return own?{...h1,...own,monsters:byId(h1.monsters,own.monsters),harvestEntries:byId(h1.harvestEntries,own.harvestEntries)}:h1;}
// Library 204 predates the confirmed half-ogre blood and gas spore drops.
// Ignore only the two exact superseded rows at read time. Other personal
// holds, even on the same IDs, and the original export remain untouched.
const legacyHolds=new Map([
 ['hamund-v1-craft-ogre-strength-held','59c0496bf5827c33f38c86bc68b0f4ac00ada4379fdd99883af73d59e8f09d36'],
 ['hamund-v1-craft-buoyancy-oil-held','f6d50e42de02f3b2f000910f4d05555e8737970aff55558ae582441cff686eae'],
]);
async function supersededHold(row:HamundRecipe){
 const expected=legacyHolds.get(row.id);
 if(!expected||row.status!=='blocked'||row.ingredients.length||!globalThis.crypto?.subtle)return false;
 const bytes=new TextEncoder().encode(JSON.stringify(row,Object.keys(row).sort()));
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')===expected;
}
export async function availableHamundRecipes(){
 const personal=inExample?[]:await listHamundRecipes();
 const overrides:HamundRecipe[]=[];
 for(const row of personal)if(!legacyHolds.has(row.id)||!await supersededHold(row))overrides.push(row);
 const merged=byId(craft1,overrides);
 return merged.map(restoreStockRecipe);
}
export async function availableV2Catalog(){const own=inExample?undefined:await loadV2Catalog();return own?{...h2,...own,records:byId(h2.records,own.records)}:h2;}
export async function availableV2Recipes(){return byId(craft2,inExample?[]:await listV2Recipes());}
export async function availableV3HarvestRows(){return byId(h3,inExample?[]:await loadV3HarvestRows());}
export async function availableV3Recipes(){return byId(craft3,inExample?[]:await loadV3Recipes());}
export async function availableV3Quests(){return overlay(quests,inExample?[]:await loadV3Quests(),r=>`${r.pdfPage}:${r.column}:${r.ordinal}`);}
export async function availableV3Trinkets(){return overlay(trinkets,inExample?[]:await loadV3Trinkets(),r=>`${r.pdfPage}:${r.group}`);}
type RawPack={version:1;source:string;records:({id:string}&Record<string,unknown>)[]};
export async function availableHelianaRecipeText(){const own=inExample?undefined:await loadHelianaRecipeText();if(!own)return recipeText;parseHelianaRecipeCatalog(own);
 const packs=JSON.parse(own);const personal=(Array.isArray(packs)?packs:[packs]) as RawPack[];
 const baseline=data.helianaRecipes as unknown as RawPack[];
 return JSON.stringify([{version:1,source:'heliana-en-v2',records:byId(baseline.flatMap(p=>p.records),personal.flatMap(p=>p.records))}]);}
export async function availableHelianaHarvestText(){const own=inExample?undefined:await loadHelianaHarvestText();if(!own)return typeText;parseHelianaTypeHarvest(own);const personal=JSON.parse(own);
 return JSON.stringify({...data.helianaTypeHarvest,...personal,tables:overlay(data.helianaTypeHarvest.tables as unknown[][],personal.tables as unknown[][],r=>String(r[0]))});}
export async function availableHelianaGatheringText(){const own=inExample?undefined:await loadHelianaGatheringText();return own??gatheringText;}
export async function availableHelianaWeaponText(){const own=inExample?undefined:await loadHelianaWeaponText();return own??weaponText;}
