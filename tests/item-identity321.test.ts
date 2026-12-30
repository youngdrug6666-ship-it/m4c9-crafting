import {beforeAll,expect,it} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {combinedRecipes,publicItemIdentity,publicRecipes} from '../src/publicData/catalog';
import type {PlayerRecord} from '../src/player/catalog';
import {findItemDescription} from '../src/encyclopedia/descriptions';
import books from '../src/publicData/fiveSystems.json';

let records:PlayerRecord[];
let items:PlayerRecord[];
let recipes:Map<string,PlayerRecord>;

beforeAll(async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadUnifiedCatalog}=await import('../src/player/catalog');
 const catalog=await loadUnifiedCatalog();
 expect(catalog.errors).toEqual([]);
 records=catalog.records;
 items=records.filter(r=>r.section==='items');
 recipes=new Map(records.filter(r=>r.section==='recipes').map(r=>[r.id,r]));
},30000);

it('groups item cards only in the list and keeps every recipe linked to its own addressable output',async()=>{
 const {groupEquivalentItems}=await import('../src/player/itemMatches');
 const {groups,representativeById}=groupEquivalentItems(records);
 const cross=[...groups.values()].filter(g=>new Set(g.map(r=>r.source)).size>1);
 const families=[...groups.values()].filter(g=>!cross.includes(g));
 const index=new Map(items.map(item=>[item.id,item]));
 expect([items.length,index.size]).toEqual([1554,1554]);
 expect([cross.length,cross.flat().length,families.length,families.flat().length]).toEqual([152,313,55,481]);
 expect(new Set(items.map(item=>representativeById.get(item.id)??item.id)).size).toBe(967);
 expect(families.every(g=>g[0].familyId&&g.every(r=>g[0].familyId===r.familyId))).toBe(true);
 const links=items.flatMap(item=>item.related?.filter(id=>recipes.has(id))??[]);
 expect(links.sort()).toEqual([...recipes.keys()].sort());
 expect(items.filter(item=>!item.related?.some(id=>recipes.has(id)))).toHaveLength(5);
 const missing:string[]=[];
 for(const item of items){
  const card=findItemDescription(item.id,item.aliases,item.related);
  if(!card?.summary.trim()||!card.effects.length||!card.references.length)missing.push(item.id);
  for(const id of item.related??[]){
   const method=recipes.get(id);
   if(method&&(method.source!==item.source||findItemDescription(method.id,method.aliases)?.itemId!==card?.itemId))missing.push(id);
  }
  const key=representativeById.get(item.id);
  if(key&&!groups.get(key)?.includes(item))missing.push(item.id);
 }
 expect(missing).toEqual([]);
});

it('preserves all 89 donor methods without pairing the first donor with the last cost or URL',()=>{
 const multi=items.filter(i=>(i.related?.filter(id=>recipes.has(id)).length??0)>1);
 expect(multi).toHaveLength(23);
 const methods=multi.flatMap(item=>{
  expect(item.source).toBe('hamund-v3-ru');
  expect(item.action).toBeUndefined();
  expect(item.ingredients).toBeUndefined();
  return item.related!.map(id=>{
   const recipe=recipes.get(id)!;
   expect(recipe.name.split(' · ')[0]).toBe(item.name);
   expect(item.searchAliases).toContain(recipe.name);
   expect(new URLSearchParams(recipe.action!.split('?')[1]).get('hamundV3Recipe')).toBe(id);
   const original=books.hamundCraftV3.find(row=>row.id===id)!;
   expect(recipe.ingredients!.map(i=>[i.id,i.quantity])).toEqual(original.ingredients.map(i=>[i.materialId,i.quantity]));
   return recipe;
  });
 });
 expect(methods).toHaveLength(89);
 expect(new Set(methods.map(m=>m.id)).size).toBe(89);
});

it('keeps shield rules separate and preserves the SRD fallback without replacing recipe IDs',()=>{
 const cursed='kibbles-enchanting-e3a4a1205057';
 const catching='kibbles-enchanting-99fbe0de7725';
 expect(publicItemIdentity(cursed)).toBe('shield-of-missile-attraction');
 expect(publicItemIdentity(catching)).toBe('arrow-catching-shield');
 expect(publicItemIdentity('constructor')).toBeUndefined();
 expect(findItemDescription(cursed)).toBe(findItemDescription('shield-of-missile-attraction'));
 expect(findItemDescription(catching)).toBe(findItemDescription('arrow-catching-shield'));
 expect(findItemDescription(cursed)!.effects.join(' ')).toContain('Проклятие');
 expect(findItemDescription(catching)!.effects.join(' ')).toContain('+2 к КД');
 for(const id of [cursed,catching])expect(items.find(item=>item.id===id)?.related).toEqual([id]);
});

it('resolves all manuals and gives each bead only its own spells and rarity',()=>{
 const manuals=items.filter(r=>r.id.startsWith('manual-of-golems-'));
 expect(manuals).toHaveLength(4);
 for(const row of manuals)expect(findItemDescription(row.id)).toBe(findItemDescription('manual-of-golems'));
 const beads=items.filter(r=>r.id.startsWith('prayer-bead-'));
 expect(beads).toHaveLength(6);
 const full=findItemDescription('necklace-of-prayer-beads')!;
 expect(full.spells).toHaveLength(7);
 const spells=beads.flatMap(row=>{
  const d=findItemDescription(row.id)!;
  expect(d.rarity).toMatchObject({status:'confirmed',value:row.rarity});
  expect(d.attunement).toMatchObject({status:'confirmed',value:{required:true}});
  expect(d.spells).toHaveLength(row.id==='prayer-bead-curing'?2:1);
  return d.spells!;
 });
 expect(spells).toEqual(expect.arrayContaining(full.spells!));
 expect(findItemDescription('prayer-bead-bless')!.spells?.[0].name).toBe('Благословение');
 expect(findItemDescription('prayer-bead-invalid')).toBeUndefined();
});

it('keeps mandatory book conditions in a private overlay without mutating either source',()=>{
 const base=publicRecipes.find(row=>row.specialConditions?.length)!;
 const local={...base,specialConditions:['Личное требование']};
 const overlaid=combinedRecipes([local]).find(r=>r.id===base.id)!;
 expect(overlaid.specialConditions).toEqual([...base.specialConditions!,'Личное требование']);
 expect(combinedRecipes([base]).find(r=>r.id===base.id)!.specialConditions).toEqual(base.specialConditions);
 expect(base.specialConditions).toHaveLength(1);
 expect(local.specialConditions).toEqual(['Личное требование']);
});

it('resolves both old Kaarghaz URLs and all original Tracker identities to one verified card',()=>{
 const monsters=records.filter(x=>x.section==='monsters');
 const kaarghaz=monsters.filter(x=>x.name==='Кааргаз');
 expect(kaarghaz).toHaveLength(1);
 const [card]=kaarghaz;
 expect(card).toMatchObject({aliases:'Kaarghaz',creatureType:'humanoid',size:'medium',challenge:'2',tracker:{book:'TftYP',edition:'2014'}});
 const uids=['Compendium.laaru-dnd5-hw.monsters2.Actor.aSYYCtcXHWjizgiy','Compendium.laaru-dnd5-hw.monsters.Actor.LCaTG1G4CbpE8Gai'];
 expect(card.tracker?.uids).toEqual(uids);
 for(const uid of uids){
  const key='tracker-'+uid.split('.').at(-1);
  expect(monsters.filter(m=>m.id===key||m.tracker?.aliasId===key)).toEqual([card]);
 }
 const shown=monsters.map(r=>r.source+'|'+(r.displayName??r.name).toLowerCase().replaceAll('ё','е'));
 expect(new Set(shown).size).toBe(monsters.length);
});

it('retains a personal hold even on a previously corrected recipe ID',async()=>{
  const {availableHamundRecipes}=await import('../src/publicData/library');
  const {importHamundRecipes,listHamundRecipes}=await import('../src/private/hamundRecipes');
  const corrected=(await availableHamundRecipes()).filter(r=>[
    'hamund-v1-craft-ogre-strength-held','hamund-v1-craft-buoyancy-oil-held',
  ].includes(r.id));
  expect(corrected.map(r=>r.ingredients[0].materialId).sort()).toEqual([
    'hamund-v1-gas-spore-gas','hamund-v1-half-ogre-blood',
  ]);
  const personal=corrected.map(row=>({...row,status:'blocked' as const,ingredients:[],blockedReason:'Решение мастера'}));
  await importHamundRecipes({version:1,kind:'hamund-verified-craft-batch',recipes:personal},undefined);
  expect(await availableHamundRecipes()).toEqual(expect.arrayContaining(personal));
  expect(await listHamundRecipes()).toEqual(personal);
});
