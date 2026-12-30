import {freshFoods} from './kibblesMeals';
import {choiceKey,planOptions} from './helianaChoice';
import {distinguish} from './displayNames';
import {baseFormulas,gemCutting,type GemCutting,type BaseFormula} from '../encyclopedia/kibblesBaseFormulas';
import {marketSource,magicSource,type MarketSource,type MagicSource} from '../encyclopedia/kibblesAcquisition';
import {clarifyHeldHeliana} from '../encyclopedia/helianaHeldReference';
import {hamundHeldVariants} from '../encyclopedia/hamundHeldVariants';
import {scrollGuide} from '../encyclopedia/kibblesScroll';
import {kibblesGatherGuide} from '../encyclopedia/kibblesMaterialSources';
import {pricedComponentGuide,magicMaterialInfo,productionGuide,requirementGuide} from '../encyclopedia/kibblesValuation';
import {basicYieldGuide,specialCoverGuide} from '../encyclopedia/kibblesBasicGuide';
import {resourceGuide,huntGuide,broodGuide} from '../encyclopedia/helianaHuntGuide';
import {helianaComponentGuide,unitTrade,type ComponentGuide} from '../encyclopedia/helianaComponentGuide';
import {creatureContext, type CreatureContext} from '../encyclopedia/creatureContext';
import {corpseFlowerMuskId,ironCobraVenomId} from '../rulesets/hamundVol3';
import {v3DruidHeartKind} from '../rulesets/hamundV3Druid';
import {hamundV2Demon} from '../rulesets/hamundVol2';
import {ingredientLabels} from '../data/helianaCookingLabels';
import {helianaEdibleKind} from '../rulesets/helianaCooking';
import {findItemDescription} from '../encyclopedia/descriptions';
import referenceOnlyItems from '../encyclopedia/referenceOnlyItems.json';
import hamundV1ReferenceHarvest from '../encyclopedia/hamundV1ReferenceHarvest.json';
import hamundV1ReferenceIngredients from '../encyclopedia/hamundV1ReferenceIngredients.json';
import {hamundCraftReference} from './hamundCraftReference';
import type {RecipeReferenceVariant} from '../encyclopedia/types';
import {findCreatureMetadata} from '../encyclopedia/creatures';
import { availableHelianaGatheringText } from '../publicData/library';
import { helianaGatheringStock, helianaGatheringTerms, parseHelianaGatheringTable } from '../rulesets/helianaMundaneGathering';
import { helianaRawMaterialLabel } from '../data/helianaLabels';
import { kibblesWildMaterials, ubiquitousMaterials } from '../rulesets/kibblesGathering';
import { individualTreasureMaterials, hoardMaterials } from '../rulesets/kibblesTreasure';
import { essenceTiers } from '../rulesets/helianaHarvesting';
import { basicMaterials, kibblesMeatGrades, kibblesSturdyCovers, kibblesResistantCovers } from '../rulesets/kibblesBasic';
import { exoticMaterials } from '../rulesets/kibblesExotic';
import { helianaManufacturedBaseIds, helianaCatalogBaseIds, helianaCatalogForgingBase } from '../rulesets/helianaCatalogInventory';
import {availableHarvestCatalog as loadHarvestCatalog,availableV2Catalog as loadV2Catalog,availableV3HarvestRows as loadV3HarvestRows,availableV3Recipes as loadV3Recipes,availableV3Quests as loadV3Quests,availableHamundRecipes as listHamundRecipes,availableV2Recipes as listV2Recipes,availableHelianaRecipeText as loadHelianaRecipeText,availableHelianaHarvestText as loadHelianaHarvestText} from '../publicData/library';
import {hasRuleData,hasPrivateLibrary} from '../privateRuntime/tables';
import {publicCreatures,publicSrdItems,publicItemIdentity} from '../publicData/catalog';
import { helianaSpecialHuntRecipeLinks, helianaKoboldzillaRecipeLinks, helianaBroodmotherRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { helianaKoboldzillaParts } from '../rulesets/helianaKoboldzilla';
import { planHelianaCatalogEnchantment } from '../rulesets/helianaCrafting';
import {specialRecipeOptions} from '../encyclopedia/helianaSpecialRecipes';
import { resolveV3Challenges } from '../private/hamundV3Challenges';
import { hamundV3StatblockMetadata, v3StatblockKind } from '../data/hamundV3StatblockMetadata';
import { helianaHuntEnglish } from '../data/helianaHuntNames';
import { helianaKoboldzillaCr } from '../rulesets/helianaKoboldzilla';

import {v2MaterialId} from '../private/hamundV2Catalog';



import { listAvailableRecipes as listPersonalRecipes } from '../private/recipeBatch';
import {parseHelianaRecipeCatalog,helianaHeldVariantReasons} from '../private/helianaRecipeCatalog';
import {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';
import { helianaDisplayName, linkedRecipeDisplayName, linkedRecipeItemInfo } from '../data/dndsu2014';
import { helianaComponentLabel, helianaCreatureTypeLabel, helianaCheckLabel, helianaEssenceLabel, helianaRarityLabel, helianaToolLabel,helianaMetatagLabel } from '../data/helianaLabels';
import { helianaSpecialHunts, helianaSpecialHuntVariants, helianaSpecialHuntTypes } from '../rulesets/helianaSpecialHunts';
import { collections, sourceName, type Section } from '../data/catalog';

export interface PlayerRecord {
  displayName?:string;
  baseFormulas?:BaseFormula[];
  gemCutting?:GemCutting;
  marketSource?:MarketSource;
  magicSource?:MagicSource;
  creatureContext?: CreatureContext;
  componentGuide?: ComponentGuide;
  tracker?:{aliasId?:string;uids:string[];book?:string;edition?:string;detail?:string};
  familyId?:string;
  recipeVariant?:string;
  recipeRequirement?:string;
  referenceVariants?:RecipeReferenceVariant[];
  referenceUrl?:string; id: string; section: Section; name: string; aliases?: string; source: string; kind?: string;
  rarity?: string; challenge?: string; size?: string; creatureType?: string; blocked?: boolean; note?: string; action?: string;
  ingredients?: { id: string; name: string; quantity?: number; unit?: string }[];
  enchantmentMethods?: string[];
  essences?: {id:string;name:string}[];
  enchantmentStock?: {
    ordinary?:string[];baseIds: string[]; baseCount: number;
    variants: { referenceId?:string; label?:string; ingredients: { id: string; name: string; quantity: number }[] }[];
  };
  harvest?: { dc: number | null; difficultyCondition?: string; quantity: number | null; price?: string; weight?: string; supplies?: string; quantityCondition?: string; uses?: number };
  druidHeart?: boolean;
  cookingIngredient?: ReturnType<typeof helianaEdibleKind>;
  related?: string[]; unit?: string; searchAliases?: string; facts?: {label:string;value:string}[];
}
const hamundIReferences = new Map(publicCreatures.map(reference => [
  'hamund-v1-' + reference.englishName.toLowerCase().replaceAll(' ', '-'),
  reference,
]));
const creatureReferenceName = (name: string) => name.trim().toLocaleLowerCase('ru').replaceAll('ё','е');

function v2HarvestCondition(monsterId:string) {
 if(monsterId==='hamund-v2-kobold-dragonshield')return 'Книга описывает сердце Драконьего Щита, но не указывает СЛ добычи. Его можно съесть действием или дать согласному союзнику. Если съевший сердце испуган или парализован эффектом, который можно завершить спасброском, он может сразу повторить этот спасбросок с преимуществом.';
 if(monsterId==='hamund-v2-flind')return 'Таблица упоминает сердце демонического гнолла для Благословения Йеногу, но описание называет клыка Йеногу. В первом томе сердце действительно указано в таблице клыка Йеногу. Уточните у мастера, допустим ли сбор с флинда. Для рецепта есть подтверждённый вариант с сердцем шусувы.';
 if(monsterId==='hamund-v2-ki-rin')return 'При употреблении части ки-рина или после продолжительного отдыха с настроенным на вас предметом из его части есть 10% шанс стать законопослушно добрым на 24 часа. Высшее восстановление или подобная магия могут вернуть исходное мировоззрение.';
 if(hamundV2Demon(monsterId))return 'Демон должен погибнуть в Бездне. На Материальном плане пригодной туши не остаётся. При употреблении или настройке на предмет из части демона бросьте 1к20. Результат 10 или меньше вызывает демоническое проклятие. Мастер выбирает проклятие или определяет его броском 1к6.';
 if(monsterId==='hamund-v2-yeth-hound')return 'Для разделки нужны посеребрённые или магические инструменты. Это условие сохраняется после смерти существа.';
 return undefined;
}

const v3CollectionPlanes = {abyss:'Бездне','nine-hells':'Девяти Кругах Преисподней',gehenna:'Геенне'} as const;

export async function loadPlayerCatalog(): Promise<{ records: PlayerRecord[]; errors: string[] }> {
  const records = new Map<string, PlayerRecord>();
  const errors: string[] = [];
  let helianaRows:ReturnType<typeof parseHelianaTypeHarvest>=[];
  let helianaRecipes:ReturnType<typeof parseHelianaRecipeCatalog>=[];
  const add = (r: PlayerRecord) => {
    const key = `${r.section}:${r.id}`;
    const old = records.get(key);
    if (!old) { records.set(key,r); return; }
    const related = [...new Set([...(old.related??[]),...(r.related??[])])];
    if (r.section === 'items') {
      // Hamund III has several donor recipes for the same output. Keep only
      // common properties here. Every method owns its own ingredients and URL.
      const names = [old.name,r.name].map(name=>name.split(' · ')[0]);
      const searchAliases = [...new Set([
        ...(old.searchAliases?.split(' | ')??[]), old.aliases, old.name, r.aliases, r.searchAliases, r.name,
      ].filter(Boolean))].join(' | ');
      records.set(key,{
        id:old.id, section:'items', source:old.source, name:names[0]===names[1]?names[0]:old.name,
        related, searchAliases, aliases:old.aliases??r.aliases, familyId:old.familyId, kind:old.kind,
        rarity:old.rarity===r.rarity?old.rarity:undefined, blocked:!!old.blocked&&!!r.blocked,
        note:old.note===r.note?old.note:undefined,
        facts:JSON.stringify(old.facts)===JSON.stringify(r.facts)?old.facts:undefined,
      });
      return;
    }
    const searchAliases = `${old.searchAliases??old.aliases??''} ${old.name} ${r.searchAliases??''} ${r.aliases??''} ${r.name}`;
    records.set(key,{...old,...r,searchAliases,related});
  };
  for (const [section, rows] of Object.entries(collections)) for (const r of rows.filter(r=>hasPrivateLibrary()||r.origin!=='demo')) add({
    id:r.id, section:section as Section, name:r.name.ru, aliases:r.name.en, source:r.source.bookId,
    kind:'kind' in r ? r.kind : 'category' in r ? r.category : undefined,
    rarity:'rarity' in r ? r.rarity : undefined, challenge:'challenge' in r ? r.challenge : undefined,
    action:`/${section}/${r.id}`, related: 'recipeIds' in r ? r.recipeIds : undefined,
  });
  const read = async <T,>(label: string, fn: () => Promise<T>, apply: (data:T)=>void) => {
    try { apply(await fn()); } catch { errors.push(`Не удалось загрузить ${label}. Повторите открытие раздела.`); }
  };
  const recipe = (r: {id:string;itemId?:string;variant?:string;itemChoice?:{condition:string};familyId?:string;name:string;bookId?:string;rarity?:string;kind?:string;profession?:string;blockedReason?:string;status?:string;priceGp?:number;continuous?:boolean;hours?:number;dc?:number;tool?:string;requirementOriginal?:string;specialConditions?:readonly string[];ingredients:readonly {materialId:string;name?:string;quantity?:number;unit?:string}[]}, system:string, query:string) => {
    const source=r.bookId ?? 'kibbles-ru';
    const ingredients=r.ingredients.map(i=>({id:i.materialId,name:i.name??i.materialId,quantity:i.quantity,unit:i.unit}));
    const action=`/workshop?${new URLSearchParams({craftSystem:system,[query]:r.id})}`;
    const name=linkedRecipeDisplayName(r.id,r.name);
    const data={name,familyId:r.familyId,aliases:linkedRecipeItemInfo(r.id)?.englishName, searchAliases:r.name,source,rarity:r.rarity,blocked:!!r.blockedReason||r.status==='blocked',note:[r.blockedReason,r.requirementOriginal,...(r.specialConditions??[])].filter(Boolean).join(' '),facts:[...hamundCraftReference(r),...(r.priceGp!==undefined?[{label:'Стоимость в рецепте',value:`${r.priceGp} зм`}]:[]),...(r.hours!==undefined?[{label:'Время',value:`${r.hours} ч`}]:[]),...(system==='kibbles'&&r.hours!==undefined&&r.hours>0&&r.hours%2===0?[{label:'Успешные проверки',value:String(r.hours/2)+(r.continuous?' · за один сеанс':'')}]:[]),...(r.dc!==undefined?[{label:'Сложность',value:`СЛ ${r.dc}`}]:[]),...(r.tool?[{label:system==='kibbles'&&r.tool.startsWith('Интеллект (')?'Характеристика и навык':'Инструменты',value:r.tool}]:[])],ingredients,action};
    const held=hamundHeldVariants(r);
    const display=held?{...data,referenceVariants:held,rarity:held.map(v=>v.rarity).join('/'),note:undefined,
      facts:held.length===1?held[0].facts:[]}:data;
    add({...display,id:r.id,section:'recipes',recipeVariant:r.variant,recipeRequirement:r.itemChoice?.condition});
    // The thin reference viewer can use an SRD fallback. A loaded library
    // always uses its own output ID, including specific family variants.
    const itemId = r.itemId ?? (!hasRuleData()?publicItemIdentity(r.id):undefined) ?? r.id;
    add({...display,id:itemId,section:'items',related:[r.id]});
    for (const i of ingredients) if(i.name!==i.id) add({id:i.id,section:'materials',name:i.name,source,unit:i.unit});
  };
  await Promise.all([
    ...(hasRuleData()?[read('Хамунда I',loadHarvestCatalog,c=>{if(c){for (const m of c.monsters) {
      const reference = hamundIReferences.get(m.id);
      const matched = reference && creatureReferenceName(reference.name) === creatureReferenceName(m.name.ru) ? reference : undefined;
      add({id:m.id,section:'monsters',name:m.name.ru,aliases:matched?.englishName,referenceUrl:matched?.url,challenge:matched?.challenge,
        note:m.id==='hamund-v1-flesh-golem'?'Книга описывает мясо голема, но в графе цены указаны фунты. Съевший не менее 1 фунта мяса впадает в ярость на минуту. Каждый ход он атакует ближайшее видимое существо, а если не может добраться до него — случайный предмет, предпочитая предметы меньше себя. Существо, которому он доверяет, может прекратить ярость успешной проверкой Харизмы (Убеждение) СЛ 15.':undefined,
        source:c.bookId,action:`/harvest?personalMonster=${m.id}`});
    }
    for (const reference of hamundV1ReferenceHarvest) {
      if (!c.monsters.some(monster => monster.id === reference.id)) {
        add({id:reference.id, section:'monsters', name:reference.name, aliases:reference.aliases,
          challenge:reference.challenge??undefined, source:c.bookId, note:reference.note});
      }
      for (const material of reference.materials) {
        const id = reference.id+'-'+material.key;
        if (c.harvestEntries.some(row => row.id === id)) continue;
        add({id, section:'materials', name:material.name, source:c.bookId, unit:material.unit,
          related:[reference.id], note:material.note,
          harvest:{dc:material.dc, difficultyCondition:material.difficultyCondition??undefined,
            quantity:material.quantity, price:material.price, weight:material.weight+' фнт', supplies:material.supplies??undefined}});
      }
    }
    for(const r of c.harvestEntries)add({id:r.id,section:'materials',name:r.name.ru,source:c.bookId,unit:r.unit,related:[r.monsterId],note:r.conditions,harvest:{dc:r.dc,quantity:r.quantity,price:r.price && r.price.amount+" "+r.price.currency,weight:r.weight && r.weight.amount+" "+r.weight.unit}});}}),
    read('Хамунда II',loadV2Catalog,c=>{if(c)for(const r of c.records){add({id:r.monsterId,section:'monsters',name:r.monsterName,source:c.bookId,note:v2HarvestCondition(r.monsterId),action:`/harvest?hamundVolume=2&personalMonster=${r.monsterId}`});add({harvest:{dc:r.dc,quantity:r.quantity,quantityCondition:r.id==='hamund-v2-flail-snail-flail'?'По числу сохранившихся цепов':undefined,price:r.priceGp===null?undefined:r.priceGp+" зм",weight:r.weightLb===null?undefined:r.weightLb+" фнт",supplies:r.spiritPaperRequired?"Духовная бумага":r.enchantedVialRequired?"Зачарованный флакон":undefined},id:v2MaterialId(r),section:'materials',name:r.name,source:c.bookId,unit:r.unit,related:[r.monsterId],
      note:[
        r.enchantedVialRequired&&'Для сбора в зачарованный флакон нужно начать в течение минуты после смерти.',
        r.spiritPaperRequired&&'Сбор на духовную бумагу нужно начать в течение минуты после смерти.',
        ...(r.id===v2MaterialId(r)&&Array.isArray(r.sourceNotes)?r.sourceNotes.filter((note):note is string=>typeof note==='string'):[]),
      ].filter(Boolean).join(' ')||undefined});}}),
    read('Хамунда III',()=>Promise.all([loadV3HarvestRows(),loadV3Quests()]),([rows,quests])=>{const cr=resolveV3Challenges(rows,quests);for(const r of rows){add({id:r.monsterId,section:'monsters',name:r.monsterName,aliases:r.monsterNameEn,kind:v3StatblockKind(r.monsterId),creatureType:v3StatblockKind(r.monsterId),size:hamundV3StatblockMetadata[r.monsterId]?.size,challenge:cr.get(r.monsterId),source:'hamund-v3-ru',action:`/harvest?hamundVolume=3&hamundV3Monster=${r.monsterId}`});add({harvest:{dc:r.dc,quantity:r.quantity,uses:r.uses,price:r.priceGp===null?undefined:r.priceGp+' зм',weight:r.weightLb===null?undefined:r.weightLb+' фнт',supplies:r.container==='enchanted-vial'?'Зачарованный флакон':r.container==='spirit-paper'?'Духовная бумага':undefined},id:r.id,section:'materials',name:r.name,source:'hamund-v3-ru',unit:r.unit,related:[r.monsterId],druidHeart:!!v3DruidHeartKind(r),note:[
      r.collectionPlane&&('Существо должно погибнуть в '+v3CollectionPlanes[r.collectionPlane]+'.'),
      r.requiresPhoenixInvestigation&&'Для поиска осколка нужна проверка Интеллекта (Анализ) СЛ 15.',
      r.requiresLightningDischarge&&'В момент гибели существа его разряд молнии должен быть доступен.',
      r.repeatSpiritCollection&&'При повторном сборе духа СЛ проверки Религии увеличивается на 2 после каждого успеха. Первый провал завершает сбор.',
      r.container==='spirit-paper'&&'Начните сбор на духовную бумагу в первую минуту после гибели. Сбор занимает 10 минут.',
      r.container==='enchanted-vial'&&'Начните сбор в зачарованный флакон в первую минуту после гибели.',
      r.monsterId==='hamund-v3-star-spawn-larva-mage'&&'Сначала уничтожьте рой, оставшийся после превращения личиночного мага.',
      r.id==='hamund-v3-eidolon-enchanted-rubble'&&'Нужна разрушенная священная статуя, в которую эйдолон вселялся в течение последнего часа.',
      r.id==='hamund-v3-steel-predator-target-spoor'&&'Корпус Стального Хищника должен уцелеть. Мастер указывает найденный предмет.',
      r.id===corpseFlowerMuskId&&'Мускус сохраняет свойства 2к4 игровых дня с гибели Трупного Цветка.',
      r.id===ironCobraVenomId&&'Вид добытого яда определяется случайным результатом от 1 до 3.',
    ].filter(Boolean).join(' ')||undefined});}}),
    read('рецепты Хамунда I',listHamundRecipes,rows=>rows.forEach(r=>recipe(r,'hamund','hamundRecipe'))),
    read('рецепты Хамунда II',listV2Recipes,rows=>rows.forEach(r=>recipe(r,'hamund2','hamundV2Recipe'))),
    read('рецепты Хамунда III',loadV3Recipes,rows=>rows.forEach(r=>recipe(r,'hamund3','hamundV3Recipe'))),

    read('сырьё Хелианы', availableHelianaGatheringText, source => {
      if (!source) return;
      for (const row of parseHelianaGatheringTable(source)) {
        const {raw, refined} = helianaGatheringStock(row);
        const terms = helianaGatheringTerms(row, 'mountain');
        const action = '/workshop?' + new URLSearchParams({activity:'processing', helianaResource:row.name});
        for (const [line, processed] of [[raw, false], [refined, true]] as const) {
          add({id:line.materialId, section:'materials', name:helianaRawMaterialLabel(line.materialId, line.materialName),
            aliases:line.materialName, source:line.sourceBookId, unit:line.unit, action,
            kind:processed ? 'Обработанное сырьё' : 'Сырьё', related:[processed ? raw.materialId : refined.materialId],
            facts:[{label:'Вес единицы',value:(processed ? row.refinedLb : row.rawLb) + ' фнт'},
              {label:'Стоимость единицы', value:(processed ? row.refinedCp : row.refinedCp / 2) + ' мм'},
              {label:processed ? 'Оборудование' : 'Инструмент', value:processed ? terms.machinery : terms.tool}],
            componentGuide:resourceGuide(row.dc,helianaRawMaterialLabel(raw.materialId,raw.materialName),
              helianaRawMaterialLabel(refined.materialId,refined.materialName),processed)});
        }
      }
    }),
    read('компоненты Heliana',loadHelianaHarvestText,text=>{if(text){helianaRows=parseHelianaTypeHarvest(text);for(const r of helianaRows){const cookingIngredient=helianaEdibleKind(r);add({id:r.materialId,section:'materials',componentGuide:helianaComponentGuide(r),name:helianaComponentLabel(r.name),aliases:r.name,source:'heliana-en-v2',unit:'шт.',kind:helianaCreatureTypeLabel(r.creatureType),creatureType:r.creatureType,cookingIngredient,searchAliases:cookingIngredient?[cookingIngredient,ingredientLabels[cookingIngredient]].join(' '):undefined,facts:[{label:'Сложность добычи',value:'СЛ '+r.componentDc}],note:'Требуется подходящая анатомия существа. Мастер подтверждает наличие компонента и состояние туши.',action:`/harvest?${new URLSearchParams({helianaType:r.creatureType,helianaComponent:r.name})}`});}}}),
    read('рецепты Heliana',loadHelianaRecipeText,text=>{if(text){helianaRecipes=parseHelianaRecipeCatalog(text);for(const r of helianaRecipes){
      const data={name:helianaDisplayName(r),aliases:r.name, searchAliases:[r.russianName,r.localizedName].filter(Boolean).join(' '),source:'heliana-en-v2',blocked:r.variants.every(v=>helianaHeldVariantReasons.has(`${r.id}:${v.rarity}`)),kind:r.itemType,rarity:r.variants.map(v=>v.rarity).join(' / '),action:`/workshop?helianaRecipe=${r.id}`};
      if(r.id==='flame-tongue')data.action+='&activity=processing';
      add({...data,id:r.id,section:'recipes'});add({...data,id:r.id,section:'items',related:[r.id]});
    }}}),
    ]:[]),
    read('рецепты Кибблза',listPersonalRecipes,rows=>rows.forEach(r=>recipe(r,'kibbles','personalRecipe'))),
  ]);
  for(const [id,item] of Object.entries(publicSrdItems))if(!records.has('items:'+id))add({id,section:'items',name:helianaDisplayName({id,name:item.name}),aliases:item.name,source:'srd51',note:findItemDescription(id)?'Если способ изготовления не указан, готового рецепта в каталоге пока нет.':'Свойства этого предмета пока не представлены полностью. Если способ изготовления не указан, готового рецепта в каталоге пока нет.'});
  if(!hasRuleData())for(const m of publicCreatures)add({id:m.id,section:'monsters',name:m.name,aliases:m.englishName,source:'public-reference',referenceUrl:m.url,challenge:m.challenge,action:`/harvest?source=gm&creature=${m.id}`,note:'Сведения о существе доступны в справочнике. Состав добычи в открытом режиме задаёт мастер.'});
  if(hasRuleData()){
  for (const [index,tier] of essenceTiers.entries()) {
    const upper = essenceTiers[index-1]?.minimumCr;
    const range = upper === undefined ? 'от '+tier.minimumCr : tier.minimumCr+'–'+(upper-1);
    add({id:'heliana:essence:'+tier.tier, section:'materials', name:helianaEssenceLabel(tier.tier),
      aliases:tier.tier+' essence', kind:'Эссенция', unit:'шт.', source:'heliana-en-v2', rarity:tier.rarity,
      facts:[{label:'Показатель опасности',value:range},{label:'Сложность компонента',value:'СЛ '+tier.componentDc}],
      componentGuide:{trade:unitTrade(tier.componentDc,tier.tier),pages:[98],summary:`Эта эссенция доступна при ПО ${range}. У существа только одна эссенция. Заменять её более слабой нельзя. Если активирована мифическая черта с повышенным ПО, используйте его. Для ремесла важна редкость эссенции, а не вид донора.`},
      action:'/harvest?source=heliana&helianaCr='+tier.minimumCr+'&helianaEssence='+tier.tier});
  }
  for(const [hunt,table] of Object.entries(helianaSpecialHunts))for(const [variantId,v] of Object.entries(helianaSpecialHuntVariants[hunt as keyof typeof helianaSpecialHunts]))add({id:`${hunt}:${variantId}`,section:'monsters',name:`${table.name} · ${v.label}`,aliases:helianaHuntEnglish[hunt as keyof typeof helianaHuntEnglish],source:'heliana-en-v2',kind:helianaCreatureTypeLabel(helianaSpecialHuntTypes[hunt as keyof typeof helianaSpecialHunts]),creatureType:helianaSpecialHuntTypes[hunt as keyof typeof helianaSpecialHunts],size:v.size,challenge:String(v.cr),action:`/harvest?helianaHunt=${hunt}&helianaVariant=${variantId}`});
  // Heliana v2.01, PDF 365, 367, 530, 532. Use the stat block for display only.
  for(const level of [5,11,17] as const){
    const variant = level===5 ? 'Lesser Aboleth Broodmother' : 'Aboleth Broodmother';
    const rating = level===5
      ? 'В характеристиках младшей Праматери указан ПО 6, в описании охоты — ПО 8. Из-за расхождения эссенция недоступна.'
      : level===17 ? 'Базовый ПО 16, при активации мифической формы — 22.' : 'ПО 16, без мифической формы.';
    add({id:`broodmother:${level}`,section:'monsters',name:`Праматерь · охота ${level}-го уровня`,
      aliases:'Broodmother Slkvol',searchAliases:variant,kind:'аберрация',creatureType:'aberration',
      size:'large',challenge:level===5?'6':'16',source:'heliana-en-v2',
      note:`${rating} Первое тело уже разложилось. Разделать можно только свежие останки возрождённой Праматери. Каждый участник, включая помощников, проверяет Ловкость (Ловкость рук). При контакте со слизью нужен спасбросок Телосложения. Один глаз уже отделился (СЛ 0), ещё три доступны при разделке. Щупальце используется в кулинарии как плоть.`,
      action:`/harvest?helianaHunt=broodmother&helianaLevel=${level}`});
  }
  // Heliana v2.01, PDF 422, 424, 564–566. Separate hunt levels from the boss's CR.
  for(const level of [7,14,20] as const){
    add({id:`koboldzilla:${level}`,section:'monsters',name:`Кобольдзилла · охота ${level}-го уровня`,
      aliases:'Mecha Koboldzilla',searchAliases:level===7?'Janky Koboldzilla':level===20?'Tuned Koboldzilla':'Koboldzilla',
      kind:'конструкт',creatureType:'construct',size:'gargantuan',challenge:String(helianaKoboldzillaCr[level]),
      source:'heliana-en-v2',action:`/harvest?helianaHunt=koboldzilla&helianaLevel=${level}`,
      note:'Показатель опасности соответствует мифической форме третьей волны. Особая добыча дополняет обычные компоненты конструкта. Трубки считаются плотью для особого блюда. Внутри также сохранилась банка волшебного масла.'});
  }
  const huntParents=(hunt:string)=>[...records.values()].filter(r=>r.section==='monsters'&&r.source==='heliana-en-v2'&&r.id.startsWith(hunt+':')).map(r=>r.id);
  for(const [hunt,table] of Object.entries(helianaSpecialHunts))for(const part of Object.keys(table.parts))add({id:`heliana:${hunt.replaceAll('-','')}:${part}`,section:'materials',name:helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents(hunt),componentGuide:huntGuide(table.name,table.pdf,...(table.parts as Record<string,[number,number|null]>)[part],part),action:`/harvest?${new URLSearchParams({helianaHunt:hunt,helianaPart:part})}`});
  for(const part of ['eye','tentacle','broodling-sac','hide','detached-eye'])add({id:`heliana:broodmother:${part}`,section:'materials',name:part==='detached-eye'?'Отделённый глаз Праматери':helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents('broodmother'),componentGuide:broodGuide(part),action:'/harvest?helianaHunt=broodmother&helianaLevel=5&helianaPart='+encodeURIComponent(part)});
  for(const part of Object.keys(helianaKoboldzillaParts))add({id:`heliana:koboldzilla:${part}`,section:'materials',name:helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents('koboldzilla'),componentGuide:huntGuide('Кобольдзилла',424,helianaKoboldzillaParts[part as keyof typeof helianaKoboldzillaParts].dc,helianaKoboldzillaParts[part as keyof typeof helianaKoboldzillaParts].maximum,part),action:'/harvest?helianaHunt=koboldzilla&helianaLevel=7&helianaPart='+encodeURIComponent(part)});
  const donorTypes = new Map(helianaRows.map(row => [row.materialId, row.creatureType]));
  for(const r of helianaRecipes){
    const referenceVariants:RecipeReferenceVariant[]=[];
    const ingredients=new Map<string,{id:string;name:string;quantity?:number;unit?:string}>();
    const methods = new Set<string>();
    const requiredEssences = new Map<string,string>();
    const stockVariants = new Map<string, NonNullable<PlayerRecord['enchantmentStock']>['variants'][number]>();
    const potionBase = r.itemType === "potion" ? helianaCatalogForgingBase(r) : undefined;
    r.variants.forEach((variant,index)=>{
      const options=planOptions(r,helianaRows);
      const plans=options.map(o=>planHelianaCatalogEnchantment(r,index,helianaRows,o.target,o.time,o.scroll,o.donor));
      let supportedPlans=0;
      for (const [planIndex,plan] of plans.entries()) {
        if (!plan || helianaHeldVariantReasons.has(r.id + ':' + variant.rarity)) continue;
        supportedPlans++;
        const requirements = plan.ingredients.map(ingredient => ({
          id: ingredient.materialId, name: helianaComponentLabel(ingredient.name), quantity: ingredient.quantity,
        }));
        if (plan.essence !== 'none') {
          const id = 'heliana:essence:' + plan.essence;
          const name = helianaEssenceLabel(plan.essence);
          requirements.push({ id,name,quantity:1 });
          requiredEssences.set(id,name);
        }
        const base = plan.baseHint ?? (r.itemType === 'potion' ? 'Немагическая основа зелья' : 'Готовая немагическая основа соответствующего предмета; пригодность подтверждает мастер.');
        const alternativeLabel=plans.length>1&&r.attunement!=='optional'?' · '+plan.ingredients.map(part=>{
          const type=donorTypes.get(part.materialId);
          return helianaComponentLabel(part.name)+(type?' ('+helianaCreatureTypeLabel(type)+')':'');
        }).join(', '):'';
        referenceVariants.push({
          catalogChoice:choiceKey(index,options[planIndex]),id:`${r.id}:${index}:${planIndex}`,label:helianaRarityLabel(variant.rarity)+
            (r.attunement==='optional'?(planIndex===0?' · с настройкой':' · без настройки'):alternativeLabel),
          rarity:variant.rarity,ingredients:requirements.map(part=>({...part,unit:'шт.'})),base,
          facts:[{label:'Проверка зачарования',value:'СЛ '+plan.dc+' · '+helianaCheckLabel(plan.skill)},
            {label:'Время зачарования',value:plan.hours+' ч'},
            ...(variant.retailGp!==null?[{label:r.retailBasis==='added to base armour'?'Цена сверх стоимости основы':'Цена готового предмета',value:variant.retailGp+' зм'}]:[])],
          conditions:[
            ...(plan.fixedCharges!==undefined?['Готовый предмет: '+plan.fixedCharges+' зарядов.']:[]),
            ...(plan.initialCharges?['Начальные заряды: '+plan.initialCharges.formula+'.']:[]),
            ...(plan.requiredProvenance?['Происхождение компонента: '+helianaMetatagLabel(plan.requiredProvenance)+'. Требуется подтверждение мастера.']:[]),
            ...(!plan.huntPdfPage&&r.recommendedMetatag?['Подтвердите происхождение компонента: '+helianaMetatagLabel(r.recommendedMetatag)+'.']:[]),
            ...(!plan.huntPdfPage&&!plan.requiredProvenance&&r.optionalMetatag?['Дополнительное правило метатегов: '+helianaMetatagLabel(r.optionalMetatag)+'. Применение или отказ от этого правила подтверждает мастер.']:[]),
            ...(r.id==='jaw-breakers'?['Для зачарования пары необходимы две отдельные готовые основы. Совмещённое изготовление пары не имеет подтверждённого общего расчёта.']:[]),
            ...(r.id.startsWith('prayer-bead-')?['Это одна бусина для набора, а не готовое ожерелье. Для изготовления выберите 3–6 бусин; эссенция и сложность определяются самой редкой бусиной, цена — суммой выбранных бусин. Расход одного мешочка зубов на бусину требует отдельного решения мастера.']:[]),
            ...(/^ammunition-plus-(one|two|three)$/.test(r.id)?['Одна эссенция и одна проверка зачаровывают до 1к4 + 2 отдельных боеприпасов. Число имеющихся готовых основ проверяется отдельно.']:[]),
            ...(plan.candleType?['Мастер указывает конкретного донора компонента и его мировоззрение.']:[]),
            ...(plan.robeAlignment?['Мировоззрение одеяния: '+plan.robeAlignment+'.']:[]),
            ...(plan.dailyGallons!==undefined?['Объём воды за день: '+(plan.dailyGallons==='unlimited'?'без ограничения':plan.dailyGallons+' галлонов')+'.']:[]),
            ...(plan.maxBeads!==undefined?['Не более '+plan.maxBeads+' бусин.']:[]),
          ],
          references:[{bookId:'heliana-en-v2',edition:'v2.01',pdfPage:r.pdfPage},
            {bookId:'heliana-en-v2',edition:'v2.01',pdfPage:112}],status:'supported',
        });
        const enchanting=referenceVariants[referenceVariants.length-1];
        // Equal inputs can have several timings. Keep the first supported book choice.
        const stockKey=JSON.stringify(requirements);
        if (!r.id.startsWith('prayer-bead-')&&!stockVariants.has(stockKey)) {
          stockVariants.set(stockKey,{ingredients:requirements,referenceId:enchanting.id,label:enchanting.label});
        }
        if(potionBase){
          referenceVariants.push({...enchanting,catalogChoice:choiceKey(index,options[planIndex],true),id:enchanting.id+':forging',label:enchanting.label+' · изготовление основы и зачарование',
            base:'Немагическая основа изготавливается в ходе работы.',
            potionWork:{materialsGp:potionBase.materialsGp,manufactureHours:potionBase.hours,enchantHours:plan.hours},
            facts:[{label:'Сырьё основы',value:potionBase.materialsGp+' зм'},
              {label:'Проверка изготовления',value:'СЛ '+potionBase.dc},
              {label:'Инструменты на выбор',value:potionBase.tools.map(helianaToolLabel).join(', ')},
              ...enchanting.facts.filter(fact=>fact.label!=='Время зачарования'),
              {label:'Общее время работы',value:Math.max(potionBase.hours,plan.hours)+' ч'}],
            references:[...enchanting.references,{bookId:'heliana-en-v2',edition:'v2.01',pdfPage:113}]});
        }
        methods.add([
          helianaRarityLabel(variant.rarity) + (potionBase ? ' · зачарование готовой основы' : ''),
          base && 'Основа: ' + base,
          plan.essence === 'none' ? 'Эссенция не требуется' : helianaEssenceLabel(plan.essence) + ' · 1 шт.',
          'СЛ ' + plan.dc + ' (' + helianaCheckLabel(plan.skill) + ')',
          plan.hours + ' ч',
          variant.retailGp !== undefined && variant.retailGp !== null
            ? variant.retailGp + ' зм' + (r.retailBasis === 'added to base armour' ? ' сверх цены основы' : ' · цена предмета')
            : undefined,
        ].filter(Boolean).join(' · '));
        if (potionBase) methods.add([
          helianaRarityLabel(variant.rarity) + ' · совмещённое изготовление',
          'Сырьё основы: ' + potionBase.materialsGp + ' зм',
          'Изготовление: СЛ ' + potionBase.dc,
          'Зачарование: СЛ ' + plan.dc + ' (' + helianaCheckLabel(plan.skill) + ')',
          'Общее время: ' + Math.max(potionBase.hours, plan.hours) + ' ч',
          'Инструменты на выбор: ' + potionBase.tools.map(helianaToolLabel).join(', '),
        ].join(' · '));
        for (const i of plan.ingredients) {
          const old = ingredients.get(i.materialId);
          const donor = donorTypes.get(i.materialId);
          const name = helianaComponentLabel(i.name) + (donor ? ' (' + helianaCreatureTypeLabel(donor) + ')' : '');
          ingredients.set(i.materialId, { id:i.materialId, name, quantity:old && old.quantity !== i.quantity ? undefined : i.quantity, unit:'шт.' });
        }
      }
      if(!supportedPlans&&!helianaHeldVariantReasons.has(r.id+':'+variant.rarity)){
        const options=specialRecipeOptions(r,index,id=>records.get('materials:'+id)?.name);
        for(const option of options){
          referenceVariants.push(option);
          const parts=option.ingredients.flatMap(i=>i.id&&i.quantity&&i.unit==='шт.'?[{id:i.id,name:i.name,quantity:i.quantity}]:[]);
          if(parts.length&&parts.length===option.ingredients.length&&option.status==='supported'){
            stockVariants.set(JSON.stringify(parts),{ingredients:parts,label:option.label,referenceId:option.id});
          }
          const essence=option.ingredients[1];
          if(essence.id)requiredEssences.set(essence.id,essence.name);
        }
        if(options.length)return;
      }
      if(!supportedPlans)referenceVariants.push({id:`${r.id}:${index}:held`,label:helianaRarityLabel(variant.rarity),
        rarity:variant.rarity,ingredients:r.ingredientNames.map(name=>({name:helianaComponentLabel(name),quantity:variant.componentQuantity})),
        facts:variant.retailGp===null?[]:[{label:'Цена готового предмета',value:variant.retailGp+' зм'}],conditions:[],
        references:[{bookId:'heliana-en-v2',edition:'v2.01',pdfPage:r.pdfPage}],status:'blocked',
        blockedReason:helianaHeldVariantReasons.get(r.id+':'+variant.rarity)??'Особая процедура этого варианта пока не представлена в справочном расчёте. Известные компоненты показаны без подстановки недостающих требований.'});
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
    // Link a held ingredient only to a trophy already mapped to this recipe.
    const trophyCards=[...ingredients.keys()].flatMap(id=>{
      const card=records.get('materials:'+id);
      return card&&id.startsWith('heliana:')?[card]:[];
    });

    for(const variant of referenceVariants){
      if(variant.status!=='blocked')continue;
      clarifyHeldHeliana(r,variant,id=>records.has('materials:'+id));
      variant.ingredients=variant.ingredients.map(ingredient=>{
        if(ingredient.id)return ingredient;
        const matching=trophyCards.filter(card=>card.name===ingredient.name);
        return matching.length===1?{...ingredient,id:matching[0].id}:ingredient;
      });
    }
    for(const section of ['items','recipes']){const entry=records.get(`${section}:${r.id}`);if(entry){entry.referenceVariants=referenceVariants;entry.ingredients=[...ingredients.values()];entry.enchantmentMethods=[...methods];entry.essences=[...requiredEssences].map(([id,name])=>({id,name}));entry.enchantmentStock={ordinary:r.id==='flame-tongue'?['heliana:base:steel-longsword']:helianaManufacturedBaseIds(r),baseIds:r.id==='flame-tongue'?['heliana:base:steel-longsword']:helianaCatalogBaseIds(r),baseCount:r.id==='jaw-breakers'?2:1,variants:[...stockVariants.values()]};}}
  }
  }
  for (const part of kibblesResistantCovers) add({id:part.id,name:part.name,section:'materials',
    source:'kibbles-ru',unit:'шт',kind:'Особый покров',action:'/harvest?'+new URLSearchParams({source:'kibbles',method:'basic',material:part.id}),
    note:part.kind==='dragon' ? 'ПО от 14, чешуя дракона, сложность +8. Заменяет до половины покрова. Доспех получает +1 к КД и соответствующее сопротивление.' :
      'ПО от 8, у существа есть соответствующее сопротивление стихии, сложность +5. Заменяет до половины покрова. Доспех получает соответствующее сопротивление.'});
  for (const part of kibblesSturdyCovers) add({id:part.id, name:part.name, section:'materials',
    source:'kibbles-ru',unit:'шт',kind:'Особый покров',
    action:'/harvest?'+new URLSearchParams({source:'kibbles',method:'basic',material:part.id}),
    note:'ПО существа от 8, КД от 16, сложность разделки +4. Заменяет до половины покрова. При неудаче остаётся обычный материал. Доспех из прочного материала получает +1 к КД.'});
  for (const part of [...exoticMaterials, ...Object.values(basicMaterials), ...kibblesMeatGrades, ...individualTreasureMaterials, ...hoardMaterials, ...kibblesWildMaterials, ...ubiquitousMaterials]) if (!records.has('materials:'+part.id)) {
    add({id:part.id,name:part.name,section:'materials',source:'kibbles-ru',unit:'шт'});
  }
  for(const record of records.values()){
    if(record.section==='materials'&&record.source==='kibbles-ru'){
      const scroll=scrollGuide(record.id,record.name);
      if(scroll){record.kind='Свиток заклинания';record.componentGuide=scroll;continue;}
      const routes=baseFormulas(record.id,record.name);
      if(routes.length)record.baseFormulas=routes;
      const cutting=gemCutting(record.id,record.name);
      if(cutting)record.gemCutting=cutting;
      record.marketSource=marketSource(record.id,record.name);
      const magic=record.magicSource=magicSource(record.id,record.name);
      if(magic){
        record.facts=[...(record.facts??[]),{label:'Тип',value:magic.subtype},
          {label:'Ориентировочный вес',value:magic.kind==='essence'?'1 фнт':'0,2 фнт'}];
      }
      const info=magicMaterialInfo(record.id,record.name);
      if(info){
        record.rarity??=info.rarity;
        record.facts=[...(record.facts??[]),{label:'Цена по категории',value:info.price.toLocaleString('ru-RU')+' зм'}];
      }
      const production=productionGuide(record.id,record.name);
      const guide=basicYieldGuide(record.id)??specialCoverGuide(record.id)??pricedComponentGuide(record.id,record.name)
        ??info?.guide??(production&&records.has('recipes:'+production.productionId)?production:undefined)??requirementGuide(record.id,record.name);
      const gathering=kibblesGatherGuide(record.id);
      if(guide&&gathering)record.componentGuide={pages:[...new Set([...guide.pages,...gathering.pages])],summary:guide.summary+' '+gathering.summary};
      else if(guide||gathering)record.componentGuide=guide??gathering;
    }
  }
  for(const food of freshFoods)add(food);
  for (const reference of publicCreatures) {
    if (reference.id === 'reference-gnome') continue;
    const id = reference.id.replace(/^reference-/, 'hamund-v1-');
    const monster = records.get('monsters:'+id);
    if (monster) {
      monster.aliases ??= reference.englishName;
      monster.referenceUrl ??= reference.url;
    }
  }
  for(const record of records.values()) if(record.section==='materials' && record.source==='kibbles-ru' && !record.kind) {
    if(/эссенци|essence/i.test(record.name)) record.kind='Эссенция';
    else if(/реагент|reagent/i.test(record.name)) record.kind='Реагент';
  }
  for(const record of records.values())if(record.section==='monsters'){
    const context=creatureContext(record.id);
    if(context){
      record.creatureContext=context;
      record.aliases??=context.aliases;
      record.size??=context.size;
      record.creatureType??=context.creatureType;
      record.note=[record.note,context.note].filter(Boolean).join(' ');
      continue;
    }
    const metadata=findCreatureMetadata(record.id,record.aliases);
    if(metadata){record.size??=metadata.size;record.creatureType??=metadata.creatureType;record.challenge??=metadata.challenge;record.aliases??=metadata.englishName;
      if(metadata.contextNote)record.note=[record.note,metadata.contextNote].filter(Boolean).join(' ');
      if(record.aliases!==metadata.englishName)record.searchAliases=[record.searchAliases,metadata.englishName].filter(Boolean).join(' ');}
  }
  for(const reference of referenceOnlyItems){
    if(!records.has('items:'+reference.id)&&[...records.values()].some(row=>row.section==='items'&&row.source===reference.source)){
      add({...reference,section:'items'});
      for(const id of reference.related){const material=records.get('materials:'+id);if(material)material.related=[...new Set([...(material.related??[]),reference.id])];}
    }
  }
  const lichCenser=records.get('recipes:hamund-v1-craft-lich-censer-held');
  if (lichCenser?.blocked&&!lichCenser.referenceVariants?.length) {
    lichCenser.note='Крафт у чудотворца требует 1 флакон дыма лича. Таблица разделки даёт прах лича и указывает, что из него делают это кадило. Подготовка дыма из праха и их взаимозаменяемость пока не подтверждены.';
  }
  for (const reference of hamundV1ReferenceIngredients) {
    const recipe=records.get('recipes:'+reference.recipeId);
    const material=records.get('materials:'+reference.materialId);
    if (!recipe?.blocked || !material || recipe.ingredients?.length) continue;
    recipe.ingredients=[{id:material.id,name:reference.name,quantity:reference.quantity,unit:reference.unit}];
    const facts=hamundCraftReference({...reference,id:recipe.id,bookId:recipe.source});
    const shownLabels=new Set(recipe.facts?.map(fact=>fact.label));
    recipe.facts=[...(recipe.facts??[]),...facts.filter(fact=>!shownLabels.has(fact.label))];
  }
  // Resolve unnamed ingredients only after all material tables have loaded.
  for (const card of records.values()) {
    if (!card.ingredients?.some(i => i.name === i.id || !i.name.trim())) continue;
    card.ingredients = card.ingredients.map(i => {
      if (i.name !== i.id && i.name.trim()) return i;
      const material = records.get('materials:' + i.id);
      if (material?.source !== card.source || !material?.name.trim() || material.name === i.id) return i;
      return {...i, name: material.name};
    });
  }
  return {records:[...records.values()],errors};
}
export const playerSourceName = sourceName;


// Keep book-only inventories, recipe validation and private exports independent of tracker data.
export async function loadUnifiedCatalog(){
 const [catalog,{default:species}]=await Promise.all([loadPlayerCatalog(),import('../encyclopedia/trackerSpecies.json')]);
 const index=new Map(catalog.records.filter(r=>r.section==='monsters').map(r=>[r.id,r]));
 const fractions:Record<number,string>={0.125:'1/8',0.25:'1/4',0.5:'1/2'};
 for(const entry of species){
  const {id,uids,name,aliases,book,edition,detail,cr,size,type,match}=entry;
  const previous=match?index.get(match):undefined;
  // A grouped tracker row can have an older independent card URL.
  const aliasId=!previous&&uids.length===2?'tracker-'+uids[1].split('.').at(-1):id;
  const tracker={aliasId,uids,book,edition,detail};
  const searchAliases=[previous?.searchAliases,name,...aliases,book,detail].filter(Boolean).join(' ');
  if(previous){
   previous.tracker=tracker;
   previous.searchAliases=searchAliases;
   continue;
  }
  catalog.records.push({id,section:'monsters',name,source:'tracker',aliases:aliases[0],searchAliases,
   challenge:typeof cr==='number'?fractions[cr]??String(cr):undefined,size,creatureType:type,tracker});
 }
 distinguish(catalog.records);
 return catalog;
}
