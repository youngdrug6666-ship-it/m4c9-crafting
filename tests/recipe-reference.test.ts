import {beforeAll,it,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
beforeAll(()=>{globalThis.indexedDB=new IDBFactory();installPublicRuntime();});
it('projects dedicated Heliana plans and retains the actual source holds',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records,errors}=await loadPlayerCatalog();
 expect(errors).toEqual([]);
 const recipes=records.filter(r=>r.section==='recipes'&&r.source==='heliana-en-v2');
 const special=recipes.filter(r=>r.id.startsWith('prayer-bead-')||['broodslinger','tome-of-living-memories','flame-tongue'].includes(r.id));
 expect(special).toHaveLength(9);
 for(const recipe of special){
   const plans=recipe.referenceVariants!;
   expect(plans.every(p=>p.status==='supported'&&p.facts.some(f=>f.label==='Время зачарования'))).toBe(true);
   expect(plans.every(p=>p.ingredients[1].id?.startsWith('heliana:essence:')&&p.ingredients[1].quantity===1)).toBe(true);
   if(recipe.id.startsWith('prayer-bead-')){
     expect(plans.map(p=>p.ingredients[0].quantity)).toEqual([3,4,5,6]);
     expect(plans.every(p=>p.conditions.join(' ').includes('Мастер должен подтвердить'))).toBe(true);
   }
   if(recipe.id==='tome-of-living-memories')expect(plans).toHaveLength(6);
   if(recipe.id==='broodslinger')expect(plans).toHaveLength(3);
   if(recipe.id==='flame-tongue')expect(recipe.action).toContain('activity=processing');
 }
 expect(recipes.find(r=>r.id==='adamantine-armor')?.blocked).toBe(true);
 for(const r of recipes)expect(r.referenceVariants!.every(v=>v.status==='blocked'),r.id).toBe(r.blocked);
});
it('projects complete per-variant Heliana ingredient lists without flattening essences and quantities',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records,errors}=await loadPlayerCatalog();expect(errors).toEqual([]);
 const materialIds=new Set(records.filter(row=>row.section==='materials').map(row=>row.id));
 const recipe=records.find(row=>row.section==='recipes'&&row.id==='bracers-of-defense')!;
 const variant=recipe.referenceVariants![0];
 expect(variant.ingredients).toEqual(expect.arrayContaining([
  expect.objectContaining({id:'heliana:monstrosity:chitin',quantity:1,unit:'шт.'}),
  expect.objectContaining({id:'heliana:essence:robust',quantity:1,unit:'шт.'}),
 ]));
 expect(variant.facts).toEqual(expect.arrayContaining([
  expect.objectContaining({value:expect.stringContaining('СЛ 18')}),
  {label:'Время зачарования',value:'80 ч'},
 ]));
 expect(variant.references.map(row=>row.pdfPage)).toContain(112);
 for(const row of records.filter(row=>row.section==='recipes'&&row.source==='heliana-en-v2')){
  expect(row.referenceVariants?.length,row.id).toBeGreaterThan(0);
  for(const entry of row.referenceVariants!){
   expect(entry.references.length).toBeGreaterThan(0);
   if(entry.status==='supported')for(const part of entry.ingredients){
    expect(Number.isFinite(part.quantity),entry.id).toBe(true);
    expect(part.quantity,entry.id).toBeGreaterThan(0);
    expect(materialIds.has(part.id!),entry.id).toBe(true);
   }else expect(entry.blockedReason?.length,entry.id).toBeGreaterThan(0);
  }
 }
});
it('distinguishes ready potion bases from combined manufacturing without altering stock requirements',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records}=await loadPlayerCatalog();
 const item=records.find(row=>row.section==='items'&&row.id==='potion-of-healing')!;
 const plain=item.referenceVariants!.find(row=>!row.id.endsWith(':forging'))!;
 const combined=item.referenceVariants!.find(row=>row.id.endsWith(':forging'))!;
 expect(plain.facts).toContainEqual({label:'Время зачарования',value:'0.5 ч'});
 expect(combined.facts).toContainEqual({label:'Общее время работы',value:'2 ч'});
 expect(combined.facts).toContainEqual({label:'Сырьё основы',value:'2 зм'});
 expect(combined.ingredients).toEqual(plain.ingredients);
 const pair=records.find(row=>row.section==='recipes'&&row.id==='jaw-breakers')!;
 expect(pair.referenceVariants!.flatMap(row=>row.conditions).join(' ')).toContain('две отдельные готовые основы');
});
