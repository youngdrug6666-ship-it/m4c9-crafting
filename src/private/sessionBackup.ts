import {currentPrivateRuntime,validatePrivateRuntime,savePrivateRuntime,type PrivateRuntime} from '../privateRuntime/tables';
import { loadHelianaWeaponText, saveHelianaWeaponText } from './helianaWeaponCatalog';
import { parseHelianaWeaponTable } from '../rulesets/helianaManufacturing';
import { loadHelianaGatheringText, parseHelianaGatheringTable, saveHelianaGatheringText } from '../rulesets/helianaMundaneGathering';
import { loadHelianaRecipeText, parseHelianaRecipeCatalog, saveHelianaRecipeText } from './helianaRecipeCatalog';
import { loadHelianaHarvestText, parseHelianaTypeHarvest, saveHelianaHarvestText } from './helianaHarvestCatalog';
import { mergeV3Quests, parseV3Quests, type Quest } from './hamundV3Quests';
import { mergeV3Trinkets,parseV3Trinkets,type TrinketTable } from './hamundV3Trinkets';
import {parseV3Recipes,type VerifiedV3Recipe} from './hamundV3Recipes';
import {loadV3Recipes,mergeV3Recipes,importV3Recipes,loadV3HarvestRows,parseV3HarvestRows,mergeV3HarvestRows,importV3HarvestRows,loadV3Trinkets,importV3Trinkets,loadV3Quests,importV3Quests,type VerifiedV3Row} from './hamundV3Catalog';
import {listV2Recipes,parseV2Recipes,mergeV2Recipes,validateV2RecipeLinks,importV2Recipes,type V2RecipeBatch} from './hamundV2Recipes';
import {loadV2Catalog,parseV2Catalog,mergeV2Catalog,importV2Catalog,type V2Catalog} from './hamundV2Catalog';
import {listHamundRecipes,parseHamundRecipeBatch,mergeHamundRecipes,validateHamundRecipeLinks,importHamundRecipes,type HamundRecipeBatch} from './hamundRecipes';
import {loadWorkspace,parseWorkspace,saveWorkspace} from '../storage/workspace';
import {loadPrivateBooks,parsePrivateBook,savePrivateBook,type PrivateBook} from './bookPages';
import {listPersonalRecipes,parseRecipeBatch,importRecipeBatch,mergeRecipes,recipeRelations,type RecipeBatch} from './recipeBatch';
import {loadHarvestCatalog,parseHarvestBatch,mergeHarvestCatalog,importHarvestBatch,type HarvestCatalog} from './harvestBatch';
import type {WorkspaceState} from '../types/catalog';
import {listDigitalBundles,parseDigitalBundle,importDigitalBundle,mergeDigitalBundles,type DigitalBundle} from './digitalCatalog';
export interface SessionBackup {privateRuntime?:PrivateRuntime;version:1;kind:'m4c9-session-backup';workspace:WorkspaceState;helianaTypeHarvest?:string;helianaRecipes?:string;helianaGathering?:string;helianaWeapons?:string;recipes?:RecipeBatch;harvest?:HarvestCatalog;books:PrivateBook[];digital?:DigitalBundle[];hamundCraft?:HamundRecipeBatch;harvestV2?:V2Catalog;harvestV3?:VerifiedV3Row[];trinketsV3?:TrinketTable[];questsV3?:Quest[];hamundCraftV3?:VerifiedV3Recipe[];hamundCraftV2?:V2RecipeBatch}
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export function parseSession(text:string):SessionBackup {
 const raw=JSON.parse(text);if(raw?.version!==1||raw.kind!=='m4c9-session-backup'||!Array.isArray(raw.books))throw new Error('Неверная резервная копия сессии');
 const helianaWeapons=raw.helianaWeapons;
 if(helianaWeapons!==undefined){if(typeof helianaWeapons!=='string')throw new Error('Повреждена таблица оружия Heliana');parseHelianaWeaponTable(helianaWeapons);}
 const helianaGathering=raw.helianaGathering;
 if(helianaGathering!==undefined&&(typeof helianaGathering!=='string'||!parseHelianaGatheringTable(helianaGathering).length))throw new Error('Повреждена таблица сырья Heliana');
 const helianaRecipes=raw.helianaRecipes;
 if(helianaRecipes!==undefined&&(typeof helianaRecipes!=='string'||!parseHelianaRecipeCatalog(helianaRecipes).length))throw new Error('Повреждён каталог рецептов Heliana');
 const helianaTypeHarvest=raw.helianaTypeHarvest;
 if(helianaTypeHarvest!==undefined&&(typeof helianaTypeHarvest!=='string'||!parseHelianaTypeHarvest(helianaTypeHarvest).length))throw new Error('Повреждён каталог Heliana');
 const harvestV3=raw.harvestV3!==undefined?parseV3HarvestRows(JSON.stringify(raw.harvestV3)):undefined;
 const questsV3=raw.questsV3===undefined?undefined:parseV3Quests(JSON.stringify(raw.questsV3));
 const trinketsV3=raw.trinketsV3===undefined?undefined:parseV3Trinkets(JSON.stringify(raw.trinketsV3));
 const hamundCraftV3=raw.hamundCraftV3!==undefined?parseV3Recipes(JSON.stringify(raw.hamundCraftV3),harvestV3??[]):undefined;
 const hamundCraftV2=raw.hamundCraftV2!==undefined?parseV2Recipes(JSON.stringify(raw.hamundCraftV2)):undefined;
 const harvestV2=raw.harvestV2!==undefined?parseV2Catalog(JSON.stringify(raw.harvestV2)):undefined;
 const hamundCraft=raw.hamundCraft?parseHamundRecipeBatch(JSON.stringify(raw.hamundCraft)):undefined;
 const recipes=raw.recipes?parseRecipeBatch(JSON.stringify(raw.recipes)):undefined;
 if(recipes)recipeRelations(recipes.recipes);
 const books=raw.books.map((b:unknown)=>parsePrivateBook(JSON.stringify(b)));
 if(new Set(books.map((b:PrivateBook)=>b.pages[0].bookId)).size!==books.length)throw new Error('Повтор книги');
 if(raw.digital!==undefined&&!Array.isArray(raw.digital))throw new Error('Повреждённая цифровая библиотека');
 const digital=(raw.digital??[]).map((b:unknown)=>parseDigitalBundle(JSON.stringify(b)));
 if(new Set(digital.map((b:DigitalBundle)=>b.sourceId)).size!==digital.length)throw new Error('Повтор цифрового источника');
 return {...(raw.privateRuntime?{privateRuntime:raw.privateRuntime as PrivateRuntime}:{}),version:1,kind:'m4c9-session-backup',workspace:parseWorkspace(JSON.stringify(raw.workspace)),recipes,...(helianaTypeHarvest?{helianaTypeHarvest}:{}),...(helianaRecipes?{helianaRecipes}:{}),...(helianaWeapons?{helianaWeapons}:{}),...(helianaGathering?{helianaGathering}:{}),harvest:raw.harvest?parseHarvestBatch(JSON.stringify(raw.harvest)):undefined,books,digital,...(hamundCraft?{hamundCraft}:{}),...(harvestV2?{harvestV2}:{}),...(harvestV3?.length?{harvestV3}:{}),...(trinketsV3?.length?{trinketsV3}:{}),...(questsV3?.length?{questsV3}:{}),...(hamundCraftV3?.length?{hamundCraftV3}:{}),...(hamundCraftV2?{hamundCraftV2}:{})};
}
export function mergeWorkspaces(current:WorkspaceState,incoming:WorkspaceState):WorkspaceState {
 const map=new Map(current.campaigns.map(c=>[c.id,c]));for(const c of incoming.campaigns){if(map.has(c.id)&&!same(map.get(c.id),c))throw new Error(`Кампания уже существует с другими запасами или историей: ${c.name}. Восстановите копию в отдельном профиле браузера.`);map.set(c.id,c);}
 return parseWorkspace(JSON.stringify({...current,campaigns:[...map.values()],selectedCampaignId:current.selectedCampaignId??incoming.selectedCampaignId}));
}
export async function captureSession(options?:{includeRuntime?:boolean}):Promise<SessionBackup>{const [workspace,recipes,harvest,books,digital,hamund,harvestV2,craftV2,harvestV3,hamundCraftV3,trinketsV3,questsV3,helianaTypeHarvest,helianaRecipes,helianaGathering,helianaWeapons]=await Promise.all([loadWorkspace(),listPersonalRecipes(),loadHarvestCatalog(),loadPrivateBooks(),listDigitalBundles(),listHamundRecipes(),loadV2Catalog(),listV2Recipes(),loadV3HarvestRows(),loadV3Recipes(),loadV3Trinkets(),loadV3Quests(),loadHelianaHarvestText(),loadHelianaRecipeText(),loadHelianaGatheringText(),loadHelianaWeaponText()]);return {...(options?.includeRuntime?{privateRuntime:currentPrivateRuntime()}:{}),version:1,kind:'m4c9-session-backup',workspace,...(helianaTypeHarvest?{helianaTypeHarvest}:{}),...(helianaRecipes?{helianaRecipes}:{}),...(helianaWeapons?{helianaWeapons}:{}),...(helianaGathering?{helianaGathering}:{}),recipes:recipes.length?{version:1,kind:'verified-recipe-batch',recipes}:undefined,harvest,books,digital,...(hamund.length?{hamundCraft:{version:1 as const,kind:'hamund-verified-craft-batch' as const,recipes:hamund}}:{}),...(harvestV2?{harvestV2}:{}),...(harvestV3?.length?{harvestV3}:{}),...(trinketsV3?.length?{trinketsV3}:{}),...(questsV3?.length?{questsV3}:{}),...(hamundCraftV3?.length?{hamundCraftV3}:{}),...(craftV2.length?{hamundCraftV2:{version:1 as const,kind:'hamund-v2-verified-craft-batch' as const,recipes:craftV2}}:{})};}
export async function restoreSession(backup:SessionBackup):Promise<void>{
 const checked=parseSession(JSON.stringify(backup));if(checked.privateRuntime)await validatePrivateRuntime(checked.privateRuntime);const current=await captureSession();
 if(checked.helianaTypeHarvest&&current.helianaTypeHarvest&&!same(JSON.parse(checked.helianaTypeHarvest.replace(/^\uFEFF/, '')),JSON.parse(current.helianaTypeHarvest.replace(/^\uFEFF/, ''))))throw new Error('Конфликт каталога Heliana');
 if(checked.helianaWeapons&&current.helianaWeapons&&!same(parseHelianaWeaponTable(checked.helianaWeapons),parseHelianaWeaponTable(current.helianaWeapons)))throw new Error('Конфликт таблицы оружия Heliana');
 if(checked.helianaGathering&&current.helianaGathering&&!same(parseHelianaGatheringTable(checked.helianaGathering),parseHelianaGatheringTable(current.helianaGathering)))throw new Error('Конфликт таблицы сырья Heliana');
 if(checked.helianaRecipes&&current.helianaRecipes&&!same(JSON.parse(checked.helianaRecipes.replace(/^\uFEFF/, '')),JSON.parse(current.helianaRecipes.replace(/^\uFEFF/, ''))))throw new Error('Конфликт каталога рецептов Heliana');
 const workspace=mergeWorkspaces(current.workspace,checked.workspace);
 const harvestV2=checked.harvestV2?mergeV2Catalog(current.harvestV2,checked.harvestV2).catalog:current.harvestV2;
 if(checked.hamundCraftV2)validateV2RecipeLinks(mergeV2Recipes(current.hamundCraftV2?.recipes??[],checked.hamundCraftV2.recipes).recipes,harvestV2);
 if(checked.recipes)recipeRelations(mergeRecipes(current.recipes?.recipes??[],checked.recipes.recipes).recipes);
 const mergedHarvest=checked.harvest?mergeHarvestCatalog(current.harvest,checked.harvest).catalog:current.harvest;
 if(checked.hamundCraft){const merged=mergeHamundRecipes(current.hamundCraft?.recipes??[],checked.hamundCraft.recipes);validateHamundRecipeLinks(merged.recipes,mergedHarvest);}
 for(const b of checked.books){const old=current.books.find(x=>x.pages[0].bookId===b.pages[0].bookId);if(old&&!same(old,b))throw new Error('Конфликт личной книги: '+b.title);}
 for(const b of checked.digital??[])mergeDigitalBundles(current.digital?.find(x=>x.sourceId===b.sourceId),b);
 if(checked.hamundCraftV3)mergeV3Recipes(current.hamundCraftV3??[],checked.hamundCraftV3);
 if(checked.harvestV3)mergeV3HarvestRows(current.harvestV3??[],checked.harvestV3);
 if(checked.trinketsV3)mergeV3Trinkets(current.trinketsV3??[],checked.trinketsV3);
 if(checked.questsV3)mergeV3Quests(current.questsV3??[],checked.questsV3);
 // Validate every conflict before writing. Additive/idempotent writes can be resumed after storage failure.
 if(checked.helianaWeapons&&!current.helianaWeapons)await saveHelianaWeaponText(checked.helianaWeapons);
 if(checked.helianaGathering&&!current.helianaGathering)await saveHelianaGatheringText(checked.helianaGathering);
 if(checked.helianaRecipes&&!current.helianaRecipes)await saveHelianaRecipeText(checked.helianaRecipes);
 if(checked.helianaTypeHarvest&&!current.helianaTypeHarvest)await saveHelianaHarvestText(checked.helianaTypeHarvest);
 if(checked.questsV3)await importV3Quests(checked.questsV3);
 if(checked.trinketsV3)await importV3Trinkets(checked.trinketsV3);
 if(checked.harvestV3)await importV3HarvestRows(checked.harvestV3);
 if(checked.hamundCraftV3)await importV3Recipes(JSON.stringify(checked.hamundCraftV3));
 if(checked.harvestV2)await importV2Catalog(checked.harvestV2);
 if(checked.hamundCraftV2)await importV2Recipes(checked.hamundCraftV2,harvestV2);
 if(checked.recipes)await importRecipeBatch(checked.recipes);if(checked.harvest)await importHarvestBatch(checked.harvest);
 if(checked.hamundCraft)await importHamundRecipes(checked.hamundCraft,mergedHarvest);
 for(const b of checked.books)if(!current.books.some(x=>x.pages[0].bookId===b.pages[0].bookId))await savePrivateBook(b);
 for(const b of checked.digital??[])await importDigitalBundle(b);
 if(!same(current.workspace,workspace))await saveWorkspace(workspace);
 if(checked.privateRuntime)await savePrivateRuntime(checked.privateRuntime);
}
const localEndpoint=()=>location.hostname==='127.0.0.1'&&location.port==='4173'?'/m4c9-crafting/local-session':undefined;
export async function saveDiskBackup():Promise<void>{const endpoint=localEndpoint();if(!endpoint)return;const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(await captureSession())});if(!r.ok)throw new Error('Копия на диск не сохранена; используйте экспорт полной копии в библиотеке');}
export async function prepareLocalSession():Promise<void>{
 const endpoint=localEndpoint();if(!endpoint)return;
 const response=await fetch(endpoint);if(!response.ok)throw new Error('Не удалось загрузить локальную базу с диска');
 const disk=parseSession(await response.text());const current=await captureSession();
 // Existing campaigns are authoritative. Disk recovery of campaigns only on a genuinely empty browser.
 await restoreSession({...disk,workspace:current.workspace.campaigns.length?{version:1,campaigns:[]}:disk.workspace,books:disk.books.filter(b=>!current.books.some(old=>old.pages[0].bookId===b.pages[0].bookId))});
 for(const incoming of disk.books){const old=current.books.find(b=>b.pages[0].bookId===incoming.pages[0].bookId);if(old){const pages=new Map(incoming.pages.map(p=>[p.pdfPage,p]));for(const p of old.pages)pages.set(p.pdfPage,p);if(pages.size>old.pages.length)await savePrivateBook({...old,pages:[...pages.values()].sort((a,b)=>a.pdfPage-b.pdfPage)});}}
 await saveDiskBackup();
}
