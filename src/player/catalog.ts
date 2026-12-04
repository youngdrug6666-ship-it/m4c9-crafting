import {hamundCraftReference} from './hamundCraftReference';
import { availableHelianaGatheringText } from '../publicData/library';
import { helianaGatheringStock, helianaGatheringTerms, parseHelianaGatheringTable } from '../rulesets/helianaMundaneGathering';
import { helianaRawMaterialLabel } from '../data/helianaLabels';
import { kibblesWildMaterials, ubiquitousMaterials } from '../rulesets/kibblesGathering';
import { individualTreasureMaterials, hoardMaterials } from '../rulesets/kibblesTreasure';
import { essenceTiers } from '../rulesets/helianaHarvesting';
import { basicMaterials, kibblesMeatGrades, kibblesSturdyCovers, kibblesResistantCovers } from '../rulesets/kibblesBasic';
import { exoticMaterials } from '../rulesets/kibblesExotic';
import { helianaCatalogBaseIds, helianaCatalogForgingBase } from '../rulesets/helianaCatalogInventory';
import {availableHarvestCatalog as loadHarvestCatalog,availableV2Catalog as loadV2Catalog,availableV3HarvestRows as loadV3HarvestRows,availableV3Recipes as loadV3Recipes,availableV3Quests as loadV3Quests,availableHamundRecipes as listHamundRecipes,availableV2Recipes as listV2Recipes,availableHelianaRecipeText as loadHelianaRecipeText,availableHelianaHarvestText as loadHelianaHarvestText} from '../publicData/library';
import {hasRuleData,hasPrivateLibrary} from '../privateRuntime/tables';
import {publicCreatures,publicSrdItems,publicItemIdentity} from '../publicData/catalog';
import { helianaSpecialHuntRecipeLinks, helianaKoboldzillaRecipeLinks, helianaBroodmotherRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { helianaKoboldzillaParts } from '../rulesets/helianaKoboldzilla';
import { planHelianaCatalogEnchantment } from '../rulesets/helianaCrafting';
import { resolveV3Challenges } from '../private/hamundV3Challenges';
import { hamundV3StatblockMetadata, v3StatblockKind } from '../data/hamundV3StatblockMetadata';
import { helianaHuntEnglish } from '../data/helianaHuntNames';
import { helianaKoboldzillaCr } from '../rulesets/helianaKoboldzilla';

import {v2MaterialId} from '../private/hamundV2Catalog';



import { listAvailableRecipes as listPersonalRecipes } from '../private/recipeBatch';
import {parseHelianaRecipeCatalog,helianaHeldVariantReasons,helianaScrollSchools,helianaSlayingArrowSources} from '../private/helianaRecipeCatalog';
import {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';
import { helianaDisplayName, linkedRecipeDisplayName, linkedRecipeItemInfo } from '../data/dndsu2014';
import { helianaComponentLabel, helianaCreatureTypeLabel, helianaCheckLabel, helianaEssenceLabel, helianaRarityLabel, helianaToolLabel } from '../data/helianaLabels';
import { helianaSpecialHunts, helianaSpecialHuntVariants, helianaSpecialHuntTypes } from '../rulesets/helianaSpecialHunts';
import { collections, sourceName, type Section } from '../data/catalog';

export interface PlayerRecord {
  referenceUrl?:string; id: string; section: Section; name: string; aliases?: string; source: string; kind?: string;
  rarity?: string; challenge?: string; size?: string; creatureType?: string; blocked?: boolean; note?: string; action?: string;
  ingredients?: { id: string; name: string; quantity?: number; unit?: string }[];
  enchantmentMethods?: string[];
  essences?: {id:string;name:string}[];
  enchantmentStock?: {
    baseIds: string[]; baseCount: number;
    variants: { ingredients: { id: string; name: string; quantity: number }[] }[];
  };
  harvest?: { dc: number | null; quantity: number | null; price?: string; weight?: string; supplies?: string };
  related?: string[]; unit?: string; searchAliases?: string; facts?: {label:string;value:string}[];
}
const hamundIReferences = new Map(publicCreatures.map(reference => [
  'hamund-v1-' + reference.englishName.toLowerCase().replaceAll(' ', '-'),
  reference,
]));
const creatureReferenceName = (name: string) => name.trim().toLocaleLowerCase('ru').replaceAll('ё','е');

export async function loadPlayerCatalog(): Promise<{ records: PlayerRecord[]; errors: string[] }> {
  const records = new Map<string, PlayerRecord>();
  const errors: string[] = [];
  let helianaRows:ReturnType<typeof parseHelianaTypeHarvest>=[];
  let helianaRecipes:ReturnType<typeof parseHelianaRecipeCatalog>=[];
  const add = (r: PlayerRecord) => { const key = `${r.section}:${r.id}`; const old=records.get(key); records.set(key,old?{...old,...r,name:old.section==='items'?old.name:r.name,searchAliases:`${old.searchAliases??old.aliases??''} ${old.name} ${r.searchAliases??''} ${r.aliases??''} ${r.name}`,related:[...new Set([...(old.related??[]),...(r.related??[])])]}:r); };
  for (const [section, rows] of Object.entries(collections)) for (const r of rows.filter(r=>hasPrivateLibrary()||r.origin!=='demo')) add({
    id:r.id, section:section as Section, name:r.name.ru, aliases:r.name.en, source:r.source.bookId,
    kind:'kind' in r ? r.kind : 'category' in r ? r.category : undefined,
    rarity:'rarity' in r ? r.rarity : undefined, challenge:'challenge' in r ? r.challenge : undefined,
    action:`/${section}/${r.id}`, related: 'recipeIds' in r ? r.recipeIds : undefined,
  });
  const read = async <T,>(label: string, fn: () => Promise<T>, apply: (data:T)=>void) => {
    try { apply(await fn()); } catch { errors.push(`Не удалось загрузить ${label}. Повторите открытие раздела.`); }
  };
  const recipe = (r: {id:string;itemId?:string;name:string;bookId?:string;rarity?:string;kind?:string;profession?:string;blockedReason?:string;status?:string;priceGp?:number;hours?:number;dc?:number;tool?:string;requirementOriginal?:string;specialConditions?:readonly string[];ingredients:readonly {materialId:string;name?:string;quantity?:number;unit?:string}[]}, system:string, query:string) => {
    const source=r.bookId ?? 'kibbles-ru';
    const ingredients=r.ingredients.map(i=>({id:i.materialId,name:i.name??i.materialId,quantity:i.quantity,unit:i.unit}));
    const action=`/workshop?${new URLSearchParams({craftSystem:system,[query]:r.id})}`;
    const name=linkedRecipeDisplayName(r.id,r.name);
    const data={name,aliases:linkedRecipeItemInfo(r.id)?.englishName, searchAliases:r.name,source,rarity:r.rarity,blocked:!!r.blockedReason||r.status==='blocked',note:[r.blockedReason,r.requirementOriginal,...(r.specialConditions??[])].filter(Boolean).join(' '),facts:[...hamundCraftReference(r),...(r.priceGp!==undefined?[{label:'Стоимость в рецепте',value:`${r.priceGp} зм`}]:[]),...(r.hours!==undefined?[{label:'Время',value:`${r.hours} ч`}]:[]),...(r.dc!==undefined?[{label:'Сложность',value:`СЛ ${r.dc}`}]:[]),...(r.tool?[{label:'Инструменты',value:r.tool}]:[])],ingredients,action};
    add({...data,id:r.id,section:'recipes'});add({...data,id:(!hasRuleData()?publicItemIdentity(r.id):undefined)??r.itemId??r.id,section:'items',related:[r.id]});
    for (const i of ingredients) if(i.name!==i.id) add({id:i.id,section:'materials',name:i.name,source,unit:i.unit});
  };
  await Promise.all([
    ...(hasRuleData()?[read('Хамунда I',loadHarvestCatalog,c=>{if(c){for (const m of c.monsters) {
      const reference = hamundIReferences.get(m.id);
      const matched = reference && creatureReferenceName(reference.name) === creatureReferenceName(m.name.ru) ? reference : undefined;
      add({id:m.id,section:'monsters',name:m.name.ru,aliases:matched?.englishName,referenceUrl:matched?.url,challenge:matched?.challenge,
        source:c.bookId,action:`/harvest?personalMonster=${m.id}`});
    }for(const r of c.harvestEntries)add({id:r.id,section:'materials',name:r.name.ru,source:c.bookId,unit:r.unit,related:[r.monsterId],note:r.conditions,harvest:{dc:r.dc,quantity:r.quantity,price:r.price && r.price.amount+" "+r.price.currency,weight:r.weight && r.weight.amount+" "+r.weight.unit}});}}),
    read('Хамунда II',loadV2Catalog,c=>{if(c)for(const r of c.records){add({id:r.monsterId,section:'monsters',name:r.monsterName,source:c.bookId,action:`/harvest?hamundVolume=2&personalMonster=${r.monsterId}`});add({harvest:{dc:r.dc,quantity:r.quantity,price:r.priceGp===null?undefined:r.priceGp+" зм",weight:r.weightLb===null?undefined:r.weightLb+" фнт",supplies:r.spiritPaperRequired?"Духовная бумага":r.enchantedVialRequired?"Зачарованный флакон":undefined},id:v2MaterialId(r),section:'materials',name:r.name,source:c.bookId,unit:r.unit,related:[r.monsterId]});}}),
    read('Хамунда III',()=>Promise.all([loadV3HarvestRows(),loadV3Quests()]),([rows,quests])=>{const cr=resolveV3Challenges(rows,quests);for(const r of rows){add({id:r.monsterId,section:'monsters',name:r.monsterName,aliases:r.monsterNameEn,kind:v3StatblockKind(r.monsterId),creatureType:v3StatblockKind(r.monsterId),size:hamundV3StatblockMetadata[r.monsterId]?.size,challenge:cr.get(r.monsterId),source:'hamund-v3-ru',action:`/harvest?hamundVolume=3&hamundV3Monster=${r.monsterId}`});add({harvest:{dc:r.dc,quantity:r.quantity,price:r.priceGp===null?undefined:r.priceGp+' зм',weight:r.weightLb===null?undefined:r.weightLb+' фнт',supplies:r.container==='enchanted-vial'?'Зачарованный флакон':r.container==='spirit-paper'?'Духовная бумага':undefined},id:r.id,section:'materials',name:r.name,source:'hamund-v3-ru',unit:r.unit,related:[r.monsterId]});}}),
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
            note:processed ? 'Получается обработкой соответствующего сырья: одна единица сырья даёт одну единицу продукта.' :
              'Сбор занимает 8 часов. Сложность зависит от местности.'});
        }
      }
    }),
    read('компоненты Heliana',loadHelianaHarvestText,text=>{if(text){helianaRows=parseHelianaTypeHarvest(text);for(const r of helianaRows)add({id:r.materialId,section:'materials',name:helianaComponentLabel(r.name),aliases:r.name,source:'heliana-en-v2',unit:'шт.',kind:helianaCreatureTypeLabel(r.creatureType),creatureType:r.creatureType,facts:[{label:'Сложность добычи',value:'СЛ '+r.componentDc}],note:'Требуется подходящая анатомия существа. Мастер подтверждает наличие компонента и состояние туши.',action:`/harvest?${new URLSearchParams({helianaType:r.creatureType,helianaComponent:r.name})}`});}}),
    read('рецепты Heliana',loadHelianaRecipeText,text=>{if(text){helianaRecipes=parseHelianaRecipeCatalog(text);for(const r of helianaRecipes){
      const data={name:helianaDisplayName(r),aliases:r.name, searchAliases:[r.russianName,r.localizedName].filter(Boolean).join(' '),source:'heliana-en-v2',blocked:r.variants.every(v=>helianaHeldVariantReasons.has(`${r.id}:${v.rarity}`)),kind:r.itemType,rarity:r.variants.map(v=>v.rarity).join(' / '),action:`/workshop?helianaRecipe=${r.id}`};
      add({...data,id:r.id,section:'recipes'});add({...data,id:r.id,section:'items',related:[r.id]});
    }}}),
    ]:[]),
    read('рецепты Кибблза',listPersonalRecipes,rows=>rows.forEach(r=>recipe(r,'kibbles','personalRecipe'))),
  ]);
  if(!hasRuleData())for(const [id,item] of Object.entries(publicSrdItems))if(!records.has('items:'+id))add({id,section:'items',name:helianaDisplayName({id,name:item.name}),aliases:item.name,source:'srd51',note:'Полные свойства доступны в справочнике. Если способ изготовления не указан, готового рецепта в каталоге пока нет.'});
  if(!hasRuleData())for(const m of publicCreatures)add({id:m.id,section:'monsters',name:m.name,aliases:m.englishName,source:'public-reference',referenceUrl:m.url,challenge:m.challenge,action:`/harvest?source=gm&creature=${m.id}`,note:'Сведения о существе доступны в справочнике. Состав добычи в открытом режиме задаёт мастер.'});
  if(hasRuleData()){
  for (const [index,tier] of essenceTiers.entries()) {
    const upper = essenceTiers[index-1]?.minimumCr;
    const range = upper === undefined ? 'от '+tier.minimumCr : tier.minimumCr+'–'+(upper-1);
    add({id:'heliana:essence:'+tier.tier, section:'materials', name:helianaEssenceLabel(tier.tier),
      aliases:tier.tier+' essence', kind:'Эссенция', unit:'шт.', source:'heliana-en-v2', rarity:tier.rarity,
      facts:[{label:'Показатель опасности',value:range},{label:'Сложность компонента',value:'СЛ '+tier.componentDc}],
      note:'Уровень эссенции определяет ПО существа. Применяйте повышенное ПО, если мифическая черта была активирована.',
      action:'/harvest?source=heliana&helianaCr='+tier.minimumCr+'&helianaEssence='+tier.tier});
  }
  for(const [hunt,table] of Object.entries(helianaSpecialHunts))for(const [variantId,v] of Object.entries(helianaSpecialHuntVariants[hunt as keyof typeof helianaSpecialHunts]))add({id:`${hunt}:${variantId}`,section:'monsters',name:`${table.name} · ${v.label}`,aliases:helianaHuntEnglish[hunt as keyof typeof helianaHuntEnglish],source:'heliana-en-v2',kind:helianaCreatureTypeLabel(helianaSpecialHuntTypes[hunt as keyof typeof helianaSpecialHunts]),challenge:String(v.cr),action:`/harvest?helianaHunt=${hunt}&helianaVariant=${variantId}`});
  for(const [hunt,name,levels] of [['broodmother','Праматерь',[5,11,17]],['koboldzilla','Кобольдзилла',[7,14,20]]] as const)for(const level of levels)add({id:`${hunt}:${level}`,section:'monsters',name:`${name} · охота ${level}-го уровня`,aliases:hunt==='broodmother'?'Broodmother Slkvol':'Mecha Koboldzilla',kind:hunt==='broodmother'?'аберрация':'конструкт',challenge:String(hunt==='broodmother'?(level===5?6:16):helianaKoboldzillaCr[level as keyof typeof helianaKoboldzillaCr]),source:'heliana-en-v2',action:`/harvest?helianaHunt=${hunt}&helianaLevel=${level}`});
  const huntParents=(hunt:string)=>[...records.values()].filter(r=>r.section==='monsters'&&r.source==='heliana-en-v2'&&r.id.startsWith(hunt+':')).map(r=>r.id);
  for(const [hunt,table] of Object.entries(helianaSpecialHunts))for(const part of Object.keys(table.parts))add({id:`heliana:${hunt.replaceAll('-','')}:${part}`,section:'materials',name:helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents(hunt),action:`/harvest?${new URLSearchParams({helianaHunt:hunt,helianaPart:part})}`});
  for(const part of ['eye','tentacle','broodling-sac','hide','detached-eye'])add({id:`heliana:broodmother:${part}`,section:'materials',name:part==='detached-eye'?'Отделённый глаз Праматери':helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents('broodmother'),action:'/harvest?helianaHunt=broodmother&helianaLevel=5'});
  for(const part of Object.keys(helianaKoboldzillaParts))add({id:`heliana:koboldzilla:${part}`,section:'materials',name:helianaComponentLabel(part.replaceAll('-',' ')),source:'heliana-en-v2',unit:'шт.',related:huntParents('koboldzilla'),action:'/harvest?helianaHunt=koboldzilla&helianaLevel=7'});
  const donorTypes = new Map(helianaRows.map(row => [row.materialId, row.creatureType]));
  for(const r of helianaRecipes){
    const ingredients=new Map<string,{id:string;name:string;quantity?:number;unit?:string}>();
    const methods = new Set<string>();
    const requiredEssences = new Map<string,string>();
    const stockVariants = new Map<string, NonNullable<PlayerRecord['enchantmentStock']>['variants'][number]>();
    const potionBase = r.itemType === "potion" ? helianaCatalogForgingBase(r) : undefined;
    r.variants.forEach((variant,index)=>{
      const plans=r.itemType==='scroll'?Object.entries(helianaScrollSchools).flatMap(([school,type])=>helianaRows.filter(row=>row.creatureType===type).map(row=>planHelianaCatalogEnchantment(r,index,helianaRows,undefined,undefined,{school:school as keyof typeof helianaScrollSchools,materialId:row.materialId}))):r.id==='arrow-of-slaying'?Object.keys(helianaSlayingArrowSources).map(type=>planHelianaCatalogEnchantment(r,index,helianaRows,type as keyof typeof helianaSlayingArrowSources)):r.id==='candle-of-invocation'||r.id==='robe-of-the-archmagi'?(['celestial','humanoid','fiend'] as const).map(type=>planHelianaCatalogEnchantment(r,index,helianaRows,undefined,undefined,undefined,type)):r.attunement==='optional'?(['attunement','non-attunement'] as const).map(time=>planHelianaCatalogEnchantment(r,index,helianaRows,undefined,time)):[planHelianaCatalogEnchantment(r,index,helianaRows)];
      for (const plan of plans) {
        if (!plan || helianaHeldVariantReasons.has(r.id + ':' + variant.rarity)) continue;
        const requirements = plan.ingredients.map(ingredient => ({
          id: ingredient.materialId, name: helianaComponentLabel(ingredient.name), quantity: ingredient.quantity,
        }));
        if (plan.essence !== 'none') {
          const id = 'heliana:essence:' + plan.essence;
          const name = helianaEssenceLabel(plan.essence);
          requirements.push({ id,name,quantity:1 });
          requiredEssences.set(id,name);
        }
        if (!['frost-brand', 'necklace-of-fireballs'].includes(r.id) && !r.id.startsWith('prayer-bead-')) {
          stockVariants.set(JSON.stringify(requirements), { ingredients: requirements });
        }
        const base = plan.baseHint ?? (r.itemType === 'potion' ? 'Немагическая основа зелья' : undefined);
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
    for(const section of ['items','recipes']){const entry=records.get(`${section}:${r.id}`);if(entry){entry.ingredients=[...ingredients.values()];entry.enchantmentMethods=[...methods];entry.essences=[...requiredEssences].map(([id,name])=>({id,name}));entry.enchantmentStock={baseIds:helianaCatalogBaseIds(r),baseCount:r.id==='jaw-breakers'?2:1,variants:[...stockVariants.values()]};}}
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
  return {records:[...records.values()],errors};
}
export const playerSourceName = sourceName;
