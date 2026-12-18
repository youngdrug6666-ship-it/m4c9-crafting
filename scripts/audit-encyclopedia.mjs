import {materialRoute} from './material-route.mjs';
import {descriptionReviewQueue,spellMentionReview} from './encyclopedia-review.mjs';
import {createServer} from 'vite';
import {catalogLinks,classifyCard} from './catalog-links.mjs';
import {auditWorkshop} from './catalog-workshop.mjs';
import {IDBFactory} from 'fake-indexeddb';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
globalThis.indexedDB=new IDBFactory();
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true},appType:'custom'});
try {
 const runtime=await server.ssrLoadModule('/src/privateRuntime/tables.ts');runtime.installPublicRuntime();
 const {loadPlayerCatalog}=await server.ssrLoadModule('/src/player/catalog.ts');
 const {findItemDescription,itemDescriptions}=await server.ssrLoadModule('/src/encyclopedia/descriptions.ts');
 const {findBaseWeaponProfiles,resolveBaseWeaponIds}=await server.ssrLoadModule('/src/encyclopedia/baseWeapon.ts');
 const {findBaseArmorProfiles,resolveBaseArmorIds}=await server.ssrLoadModule('/src/encyclopedia/baseArmor.ts');
 const {hasCompleteDescription}=await server.ssrLoadModule('/src/encyclopedia/types.ts');
 const {omissionPage,sourceFinding,translationFinding,translatedEffect}=await server.ssrLoadModule('/src/encyclopedia/itemLimitations.ts');
 const {findMaterialProperties,harvestValueBasis}=await server.ssrLoadModule('/src/encyclopedia/materials.ts');
 const {hamundV3MaterialUse}=await server.ssrLoadModule('/src/encyclopedia/hamundV3MaterialUses.ts');
 const {default:hamundV1ReferenceHarvest}=await server.ssrLoadModule('/src/encyclopedia/hamundV1ReferenceHarvest.json');
 const referenceMaterialNotes=new Map(hamundV1ReferenceHarvest.flatMap(group=>
  group.materials.map(material=>[group.id+'-'+material.key,material.note])));
 const {helianaDishes}=await server.ssrLoadModule('/src/rulesets/helianaCooking.ts');
 const trophies=new Set(helianaDishes.flatMap(dish=>dish.boss?[dish.boss]:[]));
 const {default:harvestRules}=await server.ssrLoadModule('/src/encyclopedia/harvestRules.json');
 const {dndsu2014Item,linkedRecipeItemInfo}=await server.ssrLoadModule('/src/data/dndsu2014.ts');
 const {kibblesMaterialSources}=await server.ssrLoadModule('/src/encyclopedia/kibblesMaterialSources.ts');
 const {requiresGiant}=await server.ssrLoadModule('/src/encyclopedia/kibblesAcquisition.ts');
 const {basicYieldGuide,specialCoverGuide}=await server.ssrLoadModule('/src/encyclopedia/kibblesBasicGuide.ts');
 function kibblesOrigin(r){
  if(r.section!=='materials'||r.source!=='kibbles-ru')return;
  const guide=r.componentGuide;
  const routes=kibblesMaterialSources(r.id);
  if(guide?.productionId)return records.some(x=>x.section==='recipes'&&x.id===guide.productionId&&x.source===r.source)?'production':'broken-production';
  if(guide?.sourceFormula)return 'formula-reference';
  if(guide?.scroll)return 'writing-reference';
  if(specialCoverGuide(r.id)||Object.values(routes).some(x=>Array.isArray(x)?x.length>0:x))return 'loot';
  if(basicYieldGuide(r.id))return 'basic';
  if(r.marketSource?.sufficient)return r.marketSource.kind==='treasure'?'treasure-reference':'equipment';
  if(r.baseFormulas?.length||r.gemCutting)return 'manual-craft';
  if(r.magicSource?.inkOptions?.length===3)return 'ink-choice';
  if(requiresGiant(r.id,r.name))return 'giant-only';
  if(r.marketSource)return 'insufficient-example';
  return 'unconfirmed';
 }
 const {records,errors}=await loadPlayerCatalog();
 const {anatomyEvidence,harvestType}=await server.ssrLoadModule('/src/encyclopedia/anatomy.ts');
 const {huntLoot}=await server.ssrLoadModule('/src/encyclopedia/huntLoot.ts');
 const huntCards=new Map(records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2').map(r=>[r.id,r]));
 const monsters=records.filter(r=>r.section==='monsters');
 const anatomy=records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2'&&r.creatureType).map(entry=>{
  const candidates=monsters.filter(r=>/^hamund-v[123]-ru$/.test(r.source)&&harvestType(r.creatureType)===entry.creatureType);
  const proof=anatomyEvidence(entry,candidates,records);
  return {component:entry.id,evidence:[...proof].map(([id,row])=>({monster:id,material:row.id})),typeOnly:candidates.length-proof.size};
 });
 const checkLinks=catalogLinks(records);
 const materialIds=new Set(records.filter(record=>record.section==='materials').map(record=>record.source+':'+record.id));
 const rows=records.map(record=>{
  const reference=dndsu2014Item(record.id)??linkedRecipeItemInfo(record.id);
  const properties=findItemDescription(record.id,reference?.englishName,record.related);
  const missing=[];
  const baseWeaponProfileIds=resolveBaseWeaponIds(properties?.baseWeaponProfileIds,[record.id,...record.related??[]]);
  const baseWeaponProfiles=findBaseWeaponProfiles(baseWeaponProfileIds);
  if(properties?.baseWeaponProfileIds?.length&&(!baseWeaponProfileIds.length||baseWeaponProfiles.length!==baseWeaponProfileIds.length))missing.push('missing-base-weapon-reference');
  const baseArmorProfileIds=resolveBaseArmorIds(properties?.baseArmorProfileIds,[record.id,...record.related??[]]);
  const baseArmorProfiles=findBaseArmorProfiles(baseArmorProfileIds);
  if(properties?.baseArmorProfileIds?.length&&(!baseArmorProfileIds.length||baseArmorProfiles.length!==baseArmorProfileIds.length))missing.push('missing-base-armor-reference');
  if(record.section==='items'&&!hasCompleteDescription(properties)){
    if(!properties?.summary?.trim()||!properties.effects.some(effect=>effect.trim()))missing.push('missing-game-description');
    else if(translationFinding(properties.itemId)){
      const notes=[...new Set([properties.summary,...properties.effects])].filter(effect=>translatedEffect(properties.itemId,effect)?.text);
      if(notes.length!==1)missing.push('translation-note-count:'+notes.length);
    }else if(!sourceFinding(properties.itemId))missing.push('pending-description-review');
  }
  if(record.section==='monsters')for(const field of ['aliases','creatureType','size','challenge'])if(record[field]==null||record[field]==='')missing.push('missing-'+field);
  if(record.section==='monsters'&&record.creatureType&&!harvestType(record.creatureType))missing.push('unrecognized-harvest-type');
  const generalHarvestReference=record.section==='monsters'&&(record.source==='heliana-en-v2'||harvestRules.some(rule=>rule.bookId===record.source));
  if(record.section==='monsters'&&!generalHarvestReference)missing.push('missing-general-harvest-reference');
  const allVariantsNamed=!!record.referenceVariants?.length&&record.referenceVariants.every(v=>v.ingredients.length&&v.ingredients.every(i=>i.name?.trim()));
  const referenceOnlyIngredients=record.section==='recipes'&&record.blocked&&!record.ingredients?.length&&allVariantsNamed;
  if(record.section==='recipes'&&!record.ingredients?.length&&!referenceOnlyIngredients)missing.push('ingredients-not-projected');
  const material=record.section==='materials'?findMaterialProperties(record.id):undefined;
  const specialMaterialReference=record.section==='materials'&&record.source==='hamund-v3-ru'&&
   (!!record.druidHeart||!!hamundV3MaterialUse(record.id));
  const cookingMaterialReference=record.section==='materials'&&record.source==='heliana-en-v2'&&
   (!!record.cookingIngredient||trophies.has(record.id));
  const referenceMaterialNote=record.section==='materials'&&record.source==='hamund-v1-ru'&&
   !!record.note?.trim()&&record.note===referenceMaterialNotes.get(record.id);
  const componentGuide=!!record.componentGuide?.summary?.trim() && !!record.componentGuide?.pages?.length;
  if(record.section==='materials'&&!material&&!referenceMaterialNote&&!componentGuide)missing.push('missing-material-description');
  const knownValueBasis=!!record.harvest&&['price','weight'].every(field=>harvestValueBasis(record.source,field).status==='confirmed');
  if(record.harvest&&!knownValueBasis)missing.push('harvest-value-basis-not-reviewed');
  const {broken,issues}=checkLinks(record);
  missing.push(...issues);
  const creatureLinks=(properties?.creatures??[]).flatMap(c=>c.monsterId?[c.monsterId]:[]);
  for(const id of creatureLinks)if(!monsters.some(m=>m.id===id))broken.push(id);
  const hunt=huntLoot(record);
  if(record.section==='monsters'&&record.source==='heliana-en-v2'){
   if(!hunt?.parts.length)missing.push('missing-hunt-table');
   if(hunt){
    for(const part of [...hunt.parts,...hunt.essences]){
     if(!huntCards.has(part.id))broken.push(part.id);
     if(!Number.isInteger(part.dc)||part.dc<0||part.limit!==null&&(!Number.isInteger(part.limit)||part.limit<1))missing.push('invalid-hunt-rule:'+part.id);
    }
    for(const part of hunt.parts)if(!huntCards.get(part.id)?.related?.includes(record.id))missing.push('missing-hunt-backlink:'+part.id);
    for(const card of huntCards.values())if(card.related?.includes(record.id)&&!hunt.parts.some(p=>p.id===card.id))missing.push('unlisted-hunt-component:'+card.id);
    if(!hunt.essences.length&&!hunt.warning)missing.push('missing-hunt-essence');
   }
  }
  const ingredientsWithoutMaterialCard=[...new Set([...(record.ingredients??[]),...(record.essences??[])]
   .map(ingredient=>ingredient.id).filter(id=>!materialIds.has(record.source+':'+id)))];
  if ([...(record.ingredients??[]), ...(record.essences??[]),
       ...(record.referenceVariants??[]).flatMap(v=>v.ingredients)]
      .some(i=>!i.name?.trim() || i.name===i.id)) missing.push('ingredient-display-name');
  const namedVariantIngredients=[...new Set((record.referenceVariants??[])
   .flatMap(variant=>variant.ingredients).flatMap(ingredient=>ingredient.id?[]:[ingredient.name]))];
  const variantIngredientsWithoutMaterialCard=[...new Set((record.referenceVariants??[])
   .flatMap(variant=>variant.ingredients).flatMap(ingredient=>ingredient.id&&!materialIds.has(record.source+':'+ingredient.id)?[ingredient.id]:[]))];
  return {id:record.id,materialRoute:record.section==="materials"?(kibblesOrigin(record)??materialRoute(record,monsters)):undefined,creatureLinks,hunt,referenceOnlyIngredients,section:record.section,kibblesOrigin:kibblesOrigin(record),variableStats:record.creatureContext?.source,source:record.source,name:record.name,description:hasCompleteDescription(properties),descriptionId:properties?.itemId,descriptionReview:properties?.verificationStatus,descriptionFieldsMissing:properties?['itemType','rarity','attunement'].filter(field=>properties[field].status==='missing'||properties[field].status==='disputed'):[],baseWeaponProfileIds,baseWeaponReference:baseWeaponProfiles.length>0,baseArmorProfileIds,baseArmorReference:baseArmorProfiles.length>0,materialDescription:!!material||referenceMaterialNote||componentGuide,componentGuide,referenceMaterialNote,specialMaterialReference,cookingMaterialReference,cookingIngredient:record.cookingIngredient,harvestConditionShown:!!record.harvest&&!!(record.note||record.harvest.supplies||record.harvest.quantityCondition),independentMaterialUse:!!material?.independentUses.length,knownValueBasis,generalHarvestReference,referenceVariantCount:record.referenceVariants?.length??0,referenceVariantHolds:record.referenceVariants?.filter(row=>row.status==='blocked').length??0,missing,broken,ingredientsWithoutMaterialCard,variantIngredientsWithoutMaterialCard,namedVariantIngredients,blocked:!!record.blocked};
 });
 const sources=[...new Set(rows.map(r=>r.source))];
 const summary=sources.map(source=>{const list=rows.filter(r=>r.source===source);return {source,...(source==='kibbles-ru'?{materialOrigins:Object.fromEntries(['production','broken-production','writing-reference','loot','basic','equipment','manual-craft','ink-choice','giant-only','unconfirmed'].map(key=>[key,list.filter(r=>r.kibblesOrigin===key).length]))}:{}),items:list.filter(r=>r.section==='items').length,itemsWithDescriptions:list.filter(r=>r.section==='items'&&r.description).length,itemsWithPartialDescriptions:list.filter(r=>r.section==='items'&&!r.description&&r.descriptionReview==='partial').length,itemsWithoutDescriptions:list.filter(r=>r.section==='items'&&!r.descriptionId).length,itemsWithBaseWeaponReference:list.filter(r=>r.section==='items'&&r.baseWeaponReference).length,itemsWithBaseArmorReference:list.filter(r=>r.section==='items'&&r.baseArmorReference).length,recipes:list.filter(r=>r.section==='recipes').length,recipesWithReferenceOnlyIngredients:list.filter(r=>r.referenceOnlyIngredients).length,recipesWithProjectedIngredients:list.filter(r=>r.section==='recipes'&&!r.referenceOnlyIngredients&&!r.missing.includes('ingredients-not-projected')).length,monsters:list.filter(r=>r.section==='monsters').length,monstersWithVariableStats:list.filter(r=>r.section==='monsters'&&r.variableStats).length,monstersWithCoreMetadata:list.filter(r=>r.section==='monsters'&&!r.missing.some(field=>['missing-aliases','missing-creatureType','missing-size','missing-challenge'].includes(field))).length,monstersWithGeneralHarvestReference:list.filter(r=>r.generalHarvestReference).length,materials:list.filter(r=>r.section==='materials').length,materialsWithDescriptions:list.filter(r=>r.section==='materials'&&r.materialDescription).length,materialsWithIndependentUses:list.filter(r=>r.section==='materials'&&r.independentMaterialUse).length,materialsWithSpecialReference:list.filter(r=>r.specialMaterialReference).length,materialsWithCookingReference:list.filter(r=>r.cookingMaterialReference).length,materialsWithCookingCategory:list.filter(r=>r.section==='materials'&&r.cookingIngredient).length,harvestRecordsWithConditions:list.filter(r=>r.harvestConditionShown).length,harvestRecordsWithKnownValueBasis:list.filter(r=>r.knownValueBasis).length,recipesWithReferenceVariants:list.filter(r=>r.section==='recipes'&&r.referenceVariantCount>0).length,referenceVariants:list.filter(r=>r.section==='recipes').reduce((n,r)=>n+r.referenceVariantCount,0),heldReferenceVariants:list.filter(r=>r.section==='recipes').reduce((n,r)=>n+r.referenceVariantHolds,0),recipesWithIngredientsWithoutMaterialCard:list.filter(r=>r.section==='recipes'&&(r.ingredientsWithoutMaterialCard.length>0||r.variantIngredientsWithoutMaterialCard.length>0)).length,recordsWithGaps:list.filter(r=>r.missing.length||r.broken.length).length};});
 for (const entry of summary) {
   const subset=rows.filter(row=>row.source===entry.source);
   if(entry.materialOrigins){
     for(const kind of ['insufficient-example','treasure-reference','formula-reference'])
       entry.materialOrigins[kind]=subset.filter(row=>row.kibblesOrigin===kind).length;
     if(Object.values(entry.materialOrigins).reduce((a,b)=>a+b,0)!==subset.filter(row=>row.section==='materials').length)
       throw Error('Unclassified acquisition route');
   }
   const materials=subset.filter(r=>r.section==='materials');
   entry.routes=Object.fromEntries(Object.entries(Object.groupBy(materials,r=>r.materialRoute)).map(([key,group])=>[key,group.length]));
   entry.missingRoutes=materials.filter(r=>!r.materialRoute||r.materialRoute==='missing'||r.materialRoute==='broken-production').map(r=>r.id);
   const findings=subset.map(row=>({id:row.id,section:row.section,...classifyCard(row)}));
   entry.unresolvedCards=findings.filter(f=>f.needsReview);
   entry.acquisitionReview=findings.filter(f=>f.acquisitionReview).map(({id,acquisitionReview})=>({id,cause:acquisitionReview}));
   entry.fixedStatExemptions=findings.filter(f=>f.contextual.length).length;
   entry.cardsWithStructuralIssues=entry.unresolvedCards.length;
   entry.originalOmissions=subset.filter(row=>row.section==='items'&&omissionPage(row.descriptionId))
     .map(row=>({id:row.id,bookId:row.source==='hamund-v3-ru'?'hamund-v3-en':row.source,pdfPage:omissionPage(row.descriptionId)}));
   entry.contextualStats=subset.filter(row=>row.section==='monsters'&&row.variableStats)
     .map(row=>({id:row.id,source:row.variableStats,
       fields:row.missing.filter(issue=>/^missing-(challenge|size|creatureType)$/.test(issue))}));
   entry.monstersWithoutContextOrStats=subset.filter(row=>row.section==='monsters'&&!row.variableStats&&
     row.missing.some(issue=>/^missing-(challenge|size|creatureType)$/.test(issue))).length;
 }
 const referencedDescriptions=new Set(rows.filter(row=>row.section==='items'&&row.descriptionId).map(row=>row.descriptionId));
 const allReferenced=new Set(referencedDescriptions);
 const descriptionsById=new Map(itemDescriptions.map(row=>[row.itemId,row]));
 const frontier=[...referencedDescriptions];while(frontier.length){const id=frontier.pop();for(const variant of descriptionsById.get(id)?.variantIds??[])if(descriptionsById.has(variant)&&!allReferenced.has(variant)){allReferenced.add(variant);frontier.push(variant);}}
 const descriptionCoverage={totalIdentities:itemDescriptions.length,referencedInItems:referencedDescriptions.size,referencedAsVariant:allReferenced.size-referencedDescriptions.size,notReferencedInCurrentItems:itemDescriptions.filter(row=>!allReferenced.has(row.itemId)).map(row=>({id:row.itemId,name:row.russianName,status:row.verificationStatus})),scope:'Unreferenced is a projection finding, not proof of missing source data or permission to create a recipe.'};
 const {spellReferences}=await server.ssrLoadModule('/src/encyclopedia/spellReferences.ts');
 const report={schemaVersion:2,spellMentionReview:spellMentionReview(rows,itemDescriptions,spellReferences),descriptionReviewQueue:descriptionReviewQueue(rows,itemDescriptions),anatomy,descriptionCoverage,scope:'Current public projection, not source verification. Recipe ingredient presence does not prove complete requirements; missing projection does not prove source absence.',errors,summary,rows};
 report.workshop=await auditWorkshop(server,records);
 report.reviewByCause=Object.groupBy(report.descriptionReviewQueue,task=>{
   if(sourceFinding(task.id))return sourceFinding(task.id);
   if(translationFinding(task.id))return translationFinding(task.id);
   if(task.category==='reference')return 'reference-check';
   if(['hamund-v1-ru','hamund-v2-ru','kibbles-ru'].includes(task.source?.bookId))return 'translation-check';
   return 'rule-check';
 });
 for(const [cause,tasks] of Object.entries(report.reviewByCause)){
   report.reviewByCause[cause]=tasks.map(task=>task.id);
 }
 report.pendingOriginalChecks=report.descriptionReviewQueue.filter(task=>translationFinding(task.id))
   .map(({id,source,reason,cards})=>({id,source,reason,affectedCards:cards.length,cause:translationFinding(id)}));
 const destination=process.argv[2];if(!destination)throw Error('Provide an output path outside the public source tree');
 await writeFile(resolve(destination),JSON.stringify(report,null,2));
 console.log(JSON.stringify(summary,null,2));
}finally{await server.close();}
