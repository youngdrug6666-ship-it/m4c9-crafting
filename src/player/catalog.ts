import {availableHarvestCatalog as loadHarvestCatalog,availableV2Catalog as loadV2Catalog,availableV3HarvestRows as loadV3HarvestRows,availableV3Recipes as loadV3Recipes,availableV3Quests as loadV3Quests,availableHamundRecipes as listHamundRecipes,availableV2Recipes as listV2Recipes,availableHelianaRecipeText as loadHelianaRecipeText,availableHelianaHarvestText as loadHelianaHarvestText} from '../publicData/library';
import {hasRuleData,hasPrivateLibrary} from '../privateRuntime/tables';
import {publicCreatures,publicSrdItems,publicItemIdentity} from '../publicData/catalog';
import { helianaSpecialHuntRecipeLinks, helianaKoboldzillaRecipeLinks, helianaBroodmotherRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { helianaKoboldzillaParts } from '../rulesets/helianaKoboldzilla';
import { planHelianaCatalogEnchantment } from '../rulesets/helianaCrafting';
import { resolveV3Challenges } from '../private/hamundV3Challenges';
import { v3StatblockKind } from '../data/hamundV3StatblockMetadata';
import { helianaHuntEnglish } from '../data/helianaHuntNames';
import { helianaKoboldzillaCr } from '../rulesets/helianaKoboldzilla';

import {v2MaterialId} from '../private/hamundV2Catalog';



import { listAvailableRecipes as listPersonalRecipes } from '../private/recipeBatch';
import {parseHelianaRecipeCatalog,helianaHeldVariantReasons,helianaScrollSchools,helianaSlayingArrowSources} from '../private/helianaRecipeCatalog';
import {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';
import { helianaDisplayName, linkedRecipeDisplayName, linkedRecipeItemInfo } from '../data/dndsu2014';
import { helianaComponentLabel, helianaCreatureTypeLabel } from '../data/helianaLabels';
import { helianaSpecialHunts, helianaSpecialHuntVariants, helianaSpecialHuntTypes } from '../rulesets/helianaSpecialHunts';
import { collections, sourceName, type Section } from '../data/catalog';

export interface PlayerRecord {
  referenceUrl?:string; id: string; section: Section; name: string; aliases?: string; source: string; kind?: string;
  rarity?: string; challenge?: string; blocked?: boolean; note?: string; action?: string;
  ingredients?: { id: string; name: string; quantity?: number; unit?: string }[];
  related?: string[]; unit?: string; searchAliases?: string; facts?: {label:string;value:string}[];
}
export async function loadPlayerCatalog(): Promise<{ records: PlayerRecord[]; errors: string[] }> {
  const records = new Map<string, PlayerRecord>();
  const errors: string[] = [];
  let helianaRows:ReturnType<typeof parseHelianaTypeHarvest>=[];
  let helianaRecipes:ReturnType<typeof parseHelianaRecipeCatalog>=[];
  const add = (r: PlayerRecord) => { const key = `${r.section}:${r.id}`; const old=records.get(key); records.set(key,old?{...old,...r,name:old.section==='items'?old.name:r.name,searchAliases:`${old.searchAliases??old.aliases??''} ${old.name} ${r.aliases??''} ${r.name}`,related:[...new Set([...(old.related??[]),...(r.related??[])])]}:r); };
  for (const [section, rows] of Object.entries(collections)) for (const r of rows.filter(r=>hasPrivateLibrary()||r.origin!=='demo')) add({
    id:r.id, section:section as Section, name:r.name.ru, aliases:r.name.en, source:r.source.bookId,
    kind:'kind' in r ? r.kind : 'category' in r ? r.category : undefined,
    rarity:'rarity' in r ? r.rarity : undefined, challenge:'challenge' in r ? r.challenge : undefined,
    action:`/${section}/${r.id}`, related: 'recipeIds' in r ? r.recipeIds : undefined,
  });
  const read = async <T,>(label: string, fn: () => Promise<T>, apply: (data:T)=>void) => {
    try { apply(await fn()); } catch { errors.push(`Не удалось загрузить ${label}. Повторите открытие раздела.`); }
  };
  const recipe = (r: {id:string;itemId?:string;name:string;bookId?:string;rarity?:string;blockedReason?:string;status?:string;priceGp?:number;hours?:number;dc?:number;tool?:string;requirementOriginal?:string;specialConditions?:readonly string[];ingredients:readonly {materialId:string;name?:string;quantity?:number;unit?:string}[]}, system:string, query:string) => {
    const source=r.bookId ?? 'kibbles-ru';
    const ingredients=r.ingredients.map(i=>({id:i.materialId,name:i.name??i.materialId,quantity:i.quantity,unit:i.unit}));
    const action=`/workshop?${new URLSearchParams({craftSystem:system,[query]:r.id})}`;
    const name=linkedRecipeDisplayName(r.id,r.name);
    const data={name,aliases:`${r.name} ${linkedRecipeItemInfo(r.id)?.englishName??''}`,source,rarity:r.rarity,blocked:!!r.blockedReason||r.status==='blocked',note:[r.blockedReason,r.requirementOriginal,...(r.specialConditions??[])].filter(Boolean).join(' '),facts:[...(r.priceGp!==undefined?[{label:'Стоимость в рецепте',value:`${r.priceGp} зм`}]:[]),...(r.hours!==undefined?[{label:'Время',value:`${r.hours} ч`}]:[]),...(r.dc!==undefined?[{label:'Сложность',value:`СЛ ${r.dc}`}]:[]),...(r.tool?[{label:'Инструменты',value:r.tool}]:[])],ingredients,action};
    add({...data,id:r.id,section:'recipes'});add({...data,id:(!hasRuleData()?publicItemIdentity(r.id):undefined)??r.itemId??r.id,section:'items',related:[r.id]});
    for (const i of ingredients) if(i.name!==i.id) add({id:i.id,section:'materials',name:i.name,source,unit:i.unit});
  };
  await Promise.all([
    ...(hasRuleData()?[read('Хамунда I',loadHarvestCatalog,c=>{if(c){for(const m of c.monsters)add({id:m.id,section:'monsters',name:m.name.ru,source:c.bookId,action:`/harvest?personalMonster=${m.id}`});for(const r of c.harvestEntries)add({id:r.id,section:'materials',name:r.name.ru,source:c.bookId,unit:r.unit,related:[r.monsterId],note:r.conditions});}}),
    read('Хамунда II',loadV2Catalog,c=>{if(c)for(const r of c.records){add({id:r.monsterId,section:'monsters',name:r.monsterName,source:c.bookId,action:`/harvest?hamundVolume=2&personalMonster=${r.monsterId}`});add({id:v2MaterialId(r),section:'materials',name:r.name,source:c.bookId,unit:r.unit,related:[r.monsterId]});}}),
    read('Хамунда III',()=>Promise.all([loadV3HarvestRows(),loadV3Quests()]),([rows,quests])=>{const cr=resolveV3Challenges(rows,quests);for(const r of rows){add({id:r.monsterId,section:'monsters',name:r.monsterName,aliases:r.monsterNameEn,kind:v3StatblockKind(r.monsterId),challenge:cr.get(r.monsterId),source:'hamund-v3-ru',action:`/harvest?hamundVolume=3&personalMonster=${r.monsterId}`});add({id:r.id,section:'materials',name:r.name,source:'hamund-v3-ru',unit:r.unit,related:[r.monsterId]});}}),
    read('рецепты Хамунда I',listHamundRecipes,rows=>rows.forEach(r=>recipe(r,'hamund','hamundRecipe'))),
    read('рецепты Хамунда II',listV2Recipes,rows=>rows.forEach(r=>recipe(r,'hamund2','hamundV2Recipe'))),
    read('рецепты Хамунда III',loadV3Recipes,rows=>rows.forEach(r=>recipe(r,'hamund3','hamundV3Recipe'))),

    read('компоненты Heliana',loadHelianaHarvestText,text=>{if(text){helianaRows=parseHelianaTypeHarvest(text);for(const r of helianaRows)add({id:r.materialId,section:'materials',name:helianaComponentLabel(r.name),aliases:r.name,source:'heliana-en-v2',unit:'шт.',kind:helianaCreatureTypeLabel(r.creatureType),action:`/harvest?${new URLSearchParams({helianaType:r.creatureType,helianaComponent:r.name})}`});}}),
    read('рецепты Heliana',loadHelianaRecipeText,text=>{if(text){helianaRecipes=parseHelianaRecipeCatalog(text);for(const r of helianaRecipes){
      const data={name:helianaDisplayName(r),aliases:`${r.name} ${r.russianName??''} ${r.localizedName??''}`,source:'heliana-en-v2',blocked:r.variants.every(v=>helianaHeldVariantReasons.has(`${r.id}:${v.rarity}`)),kind:r.itemType,rarity:r.variants.map(v=>v.rarity).join(' / '),action:`/workshop?helianaRecipe=${r.id}`};
      add({...data,id:r.id,section:'recipes'});add({...data,id:r.id,section:'items',related:[r.id]});
    }}}),
    ]:[]),
    read('рецепты Кибблза',listPersonalRecipes,rows=>rows.forEach(r=>recipe(r,'kibbles','personalRecipe'))),
  ]);
  if(!hasRuleData())for(const [id,item] of Object.entries(publicSrdItems))if(!records.has('items:'+id))add({id,section:'items',name:helianaDisplayName({id,name:item.name}),aliases:item.name,source:'srd51',note:'Полные свойства доступны в справочнике. Если способ изготовления не указан, готового рецепта в каталоге пока нет.'});
  if(!hasRuleData())for(const m of publicCreatures)add({id:m.id,section:'monsters',name:m.name,aliases:m.englishName,source:'public-reference',referenceUrl:m.url,action:`/harvest?source=gm&creature=${m.id}`,note:'Сведения о существе доступны в справочнике. Состав добычи в открытом режиме задаёт мастер.'});
  if(hasRuleData()){
  for(const [hunt,table] of Object.entries(helianaSpecialHunts))for(const [variantId,v] of Object.entries(helianaSpecialHuntVariants[hunt as keyof typeof helianaSpecialHunts]))add({id:`${hunt}:${variantId}`,section:'monsters',name:`${table.name} · ${v.label}`,aliases:helianaHuntEnglish[hunt as keyof typeof helianaHuntEnglish],source:'heliana-en-v2',kind:helianaCreatureTypeLabel(helianaSpecialHuntTypes[hunt as keyof typeof helianaSpecialHunts]),challenge:String(v.cr),action:`/harvest?helianaHunt=${hunt}&helianaVariant=${variantId}`});
  for(const [hunt,name,levels] of [['broodmother','Праматерь',[5,11,17]],['koboldzilla','Кобольдзилла',[7,14,20]]] as const)for(const level of levels)add({id:`${hunt}:${level}`,section:'monsters',name:`${name} · охота ${level}-го уровня`,aliases:hunt==='broodmother'?'Broodmother Slkvol':'Mecha Koboldzilla',kind:hunt==='broodmother'?'аберрация':'конструкт',challenge:String(hunt==='broodmother'?(level===5?6:16):helianaKoboldzillaCr[level as keyof typeof helianaKoboldzillaCr]),source:'heliana-en-v2',action:`/harvest?helianaHunt=${hunt}&helianaLevel=${level}`});
  const huntParents=(hunt:string)=>[...records.values()].filter(r=>r.section==='monsters'&&r.source==='heliana-en-v2'&&r.id.startsWith(hunt+':')).map(r=>r.id);
  for(const [hunt,table] of Object.entries(helianaSpecialHunts))for(const part of Object.keys(table.parts))add({id:`heliana:${hunt.replaceAll('-','')}:${part}`,section:'materials',name:helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents(hunt),action:`/harvest?${new URLSearchParams({helianaHunt:hunt,helianaPart:part})}`});
  for(const part of ['eye','tentacle','broodling-sac','hide','detached-eye'])add({id:`heliana:broodmother:${part}`,section:'materials',name:part==='detached-eye'?'Отделённый глаз Праматери':helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents('broodmother'),action:'/harvest?helianaHunt=broodmother&helianaLevel=5'});
  for(const part of Object.keys(helianaKoboldzillaParts))add({id:`heliana:koboldzilla:${part}`,section:'materials',name:helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents('koboldzilla'),action:'/harvest?helianaHunt=koboldzilla&helianaLevel=7'});
  for(const r of helianaRecipes){
    const ingredients=new Map<string,{id:string;name:string;quantity?:number;unit?:string}>();
    r.variants.forEach((_,index)=>{
      const plans=r.itemType==='scroll'?Object.entries(helianaScrollSchools).flatMap(([school,type])=>helianaRows.filter(row=>row.creatureType===type).map(row=>planHelianaCatalogEnchantment(r,index,helianaRows,undefined,undefined,{school:school as keyof typeof helianaScrollSchools,materialId:row.materialId}))):r.id==='arrow-of-slaying'?Object.keys(helianaSlayingArrowSources).map(type=>planHelianaCatalogEnchantment(r,index,helianaRows,type as keyof typeof helianaSlayingArrowSources)):r.id==='candle-of-invocation'||r.id==='robe-of-the-archmagi'?(['celestial','humanoid','fiend'] as const).map(type=>planHelianaCatalogEnchantment(r,index,helianaRows,undefined,undefined,undefined,type)):r.attunement==='optional'?(['attunement','non-attunement'] as const).map(time=>planHelianaCatalogEnchantment(r,index,helianaRows,undefined,time)):[planHelianaCatalogEnchantment(r,index,helianaRows)];
      for(const plan of plans)for(const i of plan?.ingredients??[]){const old=ingredients.get(i.materialId);ingredients.set(i.materialId,{id:i.materialId,name:helianaComponentLabel(i.name),quantity:old&&old.quantity!==i.quantity?undefined:i.quantity,unit:'шт.'});}
    });
    if(r.id==='flame-tongue'||r.id.startsWith('prayer-bead-')){
      const materialId=r.id==='flame-tongue'?'heliana:dragon:breath-sac':'heliana:celestial:pouch-of-teeth';
      const material=records.get('materials:'+materialId);if(material)ingredients.set(materialId,{id:materialId,name:material.name,unit:'шт.'});
    }
    const special=helianaSpecialHuntRecipeLinks[r.id];
    if(special)for(const part of [special.part,...(special.additionalParts??[])]){const id=`heliana:${special.hunt.replaceAll('-','')}:${part}`;ingredients.set(id,{id,name:records.get('materials:'+id)?.name??helianaComponentLabel(part.replaceAll('-',' '))});}
    const kobold=(helianaKoboldzillaRecipeLinks as Record<string,{part:string}>)[r.id];
    if(kobold){const id=`heliana:koboldzilla:${kobold.part}`;ingredients.set(id,{id,name:records.get('materials:'+id)?.name??kobold.part});}
    for(const [part,link] of Object.entries(helianaBroodmotherRecipeLinks))if(link.recipeId===r.id){const id=`heliana:broodmother:${part}`;ingredients.set(id,{id,name:records.get('materials:'+id)?.name??part});}
    for(const section of ['items','recipes']){const entry=records.get(`${section}:${r.id}`);if(entry)entry.ingredients=[...ingredients.values()];}
  }
  }
  return {records:[...records.values()],errors};
}
export const playerSourceName = sourceName;
