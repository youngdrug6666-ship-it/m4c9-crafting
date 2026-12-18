// Compare the runtime input to the rendered catalogue model, without importing a campaign.
export async function auditWorkshop(server,records){
 const library=await server.ssrLoadModule('/src/publicData/library.ts');
 const {listAvailableRecipes}=await server.ssrLoadModule('/src/private/recipeBatch.ts');
 const {parseHelianaRecipeCatalog,helianaHeldVariantReasons}=await server.ssrLoadModule('/src/private/helianaRecipeCatalog.ts');
 const inputs=[
  ['hamund-v1-ru','hamundRecipe','hamund',await library.availableHamundRecipes()],
  ['hamund-v2-ru','hamundV2Recipe','hamund2',await library.availableV2Recipes()],
  ['hamund-v3-ru','hamundV3Recipe','hamund3',await library.availableV3Recipes()],
  ['heliana-en-v2','helianaRecipe',null,parseHelianaRecipeCatalog(await library.availableHelianaRecipeText())],
  ['kibbles-ru','personalRecipe','kibbles',await listAvailableRecipes()]
 ];
 return inputs.map(([source,param,system,recipes])=>{
  const cards=records.filter(r=>r.source===source&&r.section==='recipes');
  const index=new Map(cards.map(r=>[r.id,r]));
  const seen=new Set(),issues=[],families=new Map();
  for(const recipe of recipes){
   const {id}=recipe;
   const flag=reason=>issues.push({id,reason});
   if(seen.has(id))flag('duplicate-input');
   seen.add(id);
   const card=index.get(id);
   if(!card){flag('missing-card');continue}
   const href=new URL(card.action??'','https://local.invalid/');
   if(href.pathname!=='/workshop'||href.searchParams.get(param)!==id||
      (system&&href.searchParams.get('craftSystem')!==system))flag('workshop-route');
   if(card.familyId)families.set(card.familyId,1+(families.get(card.familyId)??0));
   if(source==='heliana-en-v2'){
    const options=card.referenceVariants??[];
    for(const variant of recipe.variants){
     const byRarity=options.filter(v=>v.rarity===variant.rarity);
     if(!byRarity.length)flag('missing-rarity:'+variant.rarity);
     else if(helianaHeldVariantReasons.has(id+':'+variant.rarity)!==byRarity.every(v=>v.status==='blocked'))flag('variant-status:'+variant.rarity);
    }
    if(new Set(options.map(v=>v.id)).size!==options.length)flag('duplicate-variant');
    if(options.some(v=>v.status!=='blocked'&&(!v.ingredients.length||v.ingredients.some(i=>!i.id||!(i.quantity>0)))))flag('variant-ingredient');
    if(card.blocked!==options.every(v=>v.status==='blocked'))flag('recipe-status');
   }else{
    if(card.blocked!==Boolean(recipe.blockedReason||recipe.status==='blocked'))flag('recipe-status');
    if(!card.blocked||recipe.ingredients.length){
     const expected=recipe.ingredients.map(i=>[i.materialId,i.quantity,i.unit]);
     const actual=(card.ingredients??[]).map(i=>[i.id,i.quantity,i.unit]);
     if(JSON.stringify(expected)!==JSON.stringify(actual))flag('ingredient-quantity-unit');
    }
   }
  }
  for(const {id} of cards)if(!seen.has(id))issues.push({id,reason:'missing-input'});
  const groups=[...families.values()].filter(n=>n>1);
  return {source,input:recipes.length,cards:cards.length,available:cards.filter(r=>!r.blocked).length,
   blocked:cards.filter(r=>r.blocked).length,groupCount:groups.length,groupedCards:groups.reduce((a,b)=>a+b,0),issues};
 });
}
