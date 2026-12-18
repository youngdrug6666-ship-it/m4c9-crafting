import { resolveKibblesCoverModifier } from '../src/rulesets/kibblesBasic';
import {beforeEach,beforeAll,it,expect,vi} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import data from '../src/publicData/fiveSystems.json';
beforeAll(()=>installPublicRuntime());
beforeEach(()=>{globalThis.indexedDB=new IDBFactory();});
it('loads exact five-system counts without importing or seeding personal stores',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records,errors}=await loadPlayerCatalog();expect(errors).toEqual([]);
 expect(records.find(row=>row.section==='monsters' && row.id==='hamund-v1-zombie')?.challenge).toBe('1/4');
 const expected:Record<string,number[]>={'hamund-v1-ru':[483,304,958,483],'hamund-v2-ru':[281,96,224,276],'hamund-v3-ru':[160,139,363,226],'heliana-en-v2':[420,30,300,420],'kibbles-ru':[210,0,398,210]};
 for(const [source,counts] of Object.entries(expected))expect(['items','monsters','materials','recipes'].map(section=>records.filter(r=>r.source===source&&r.section===section).length)).toEqual(counts);
 expect(new Set(records.map(r=>r.section+':'+r.id)).size).toBe(records.length);
 const {captureSession}=await import('../src/private/sessionBackup');const saved=await captureSession();
 expect(saved.workspace.campaigns).toEqual([]);expect(saved.harvest).toBeUndefined();expect(saved.harvestV2).toBeUndefined();expect(saved.harvestV3).toBeUndefined();expect(saved.hamundCraftV3).toBeUndefined();expect(saved.helianaRecipes).toBeUndefined();
});
it('keeps personal overlays, repeated imports and unrelated campaigns intact',async()=>{
 const {availableV2Catalog}=await import('../src/publicData/library');const {importV2Catalog,parseV2Catalog,loadV2Catalog}=await import('../src/private/hamundV2Catalog');
 const base=parseV2Catalog(JSON.stringify(data.harvestV2));const personal=structuredClone(base);personal.records[0].sourceNotes=['Заметка мастера'];
 await importV2Catalog(personal);await importV2Catalog(personal);
 expect((await availableV2Catalog()).records).toHaveLength(base.records.length);expect((await availableV2Catalog()).records[0].sourceNotes).toEqual(['Заметка мастера']);
 expect(await loadV2Catalog()).toEqual(personal);
 const {loadWorkspace}=await import('../src/storage/workspace');expect((await loadWorkspace()).campaigns).toEqual([]);
});
it('retains explicit source holds even if an old personal row predates a hold',async()=>{
 const {overlay}=await import('../src/publicData/library');const held={id:'same',blockedReason:'Требуется уточнение источника'};
 expect(overlay([held],[{id:'same'}],r=>r.id)[0]).toMatchObject(held);
});
it('contains no campaign, OCR or source-book prose payload',()=>{
 expect(Object.keys(data)).not.toEqual(expect.arrayContaining(['workspace','books','digital']));
 const text=JSON.stringify(data);expect(text).not.toContain('"sourceOriginal"');expect(text).not.toContain('"craftReferenceOriginal"');expect(text).not.toContain('"previousSignature"');
});

it('opens the matching harvest form from each Hamund volume and exposes the myrmidon loot', async () => {
  const {loadPlayerCatalog} = await import('../src/player/catalog');
  const {records} = await loadPlayerCatalog();
  const referenceMonsters=new Set(['tarrasque','green-hag','sea-hag','night-hag','ochre-jelly','gelatinous-cube',
    'gray-ooze','black-pudding','troll','empyrean','balor','lich','mephit'].map(id=>'hamund-v1-'+id));
  for (const [volume, key] of [[1, 'personalMonster'], [2, 'personalMonster'], [3, 'hamundV3Monster']] as const) {
    const monsters = records.filter(record => record.section === 'monsters' && record.source === 'hamund-v'+volume+'-ru');
    expect(monsters.length).toBeGreaterThan(0);
    for (const monster of monsters) {
      if (referenceMonsters.has(monster.id)) {
        expect(monster.action).toBeUndefined();
        expect(records.some(row=>row.section==='materials'&&row.related?.includes(monster.id))).toBe(true);
        continue;
      }
      const url = new URL(monster.action!, 'https://example.test');
      expect(url.pathname).toBe('/harvest');
      expect(url.searchParams.get(key)).toBe(monster.id);
      expect(url.searchParams.get('hamundVolume') ?? '1').toBe(String(volume));
    }
  }
  const loot = records.filter(record => record.section === 'materials' && record.related?.includes('hamund-v3-air-myrmidon'));
  expect(loot).toEqual(expect.arrayContaining([
    expect.objectContaining({id:'hamund-v3-air-myrmidon-air-mote', harvest:expect.objectContaining({dc:15, price:'100 зм', weight:'1 фнт', supplies:'Зачарованный флакон'})}),
    expect.objectContaining({id:'hamund-v3-air-myrmidon-shackles', harvest:expect.objectContaining({dc:20, price:'285 зм', weight:'6 фнт'})}),
  ]));
});

it('shows the book enchantment checks and typed ingredients on public item cards', async () => {
  const {loadPlayerCatalog} = await import('../src/player/catalog');
  const {records} = await loadPlayerCatalog();
  for (const [id, dc, hours, ingredient] of [
    ['oathbow', 21, 320, 'heliana:fey:tongue'],
    ['bracers-of-defense', 18, 80, 'heliana:monstrosity:chitin'],
  ] as const) {
    const item = records.find(record => record.section === 'items' && record.id === id);
    expect(item?.enchantmentMethods?.some(method => method.includes('СЛ '+dc) && method.includes(hours+' ч'))).toBe(true);
    expect(item?.ingredients).toEqual(expect.arrayContaining([expect.objectContaining({id:ingredient, quantity:1})]));
  }
});

it('shows both ways of making a healing potion and links to beast fat', async () => {
  const {loadPlayerCatalog} = await import('../src/player/catalog');
  const {records} = await loadPlayerCatalog();
  const potion = records.find(record => record.section === 'items' && record.id === 'potion-of-healing');
  expect(potion?.enchantmentMethods).toEqual(expect.arrayContaining([
    expect.stringMatching(/Эссенция не требуется.*СЛ 12.*0\.5 ч/),
    expect.stringMatching(/Сырьё основы: 2 зм.*СЛ 15.*СЛ 12.*2 ч/),
  ]));
  expect(potion?.ingredients?.map(i => i.id)).toContain('heliana:beast:fat');
  expect(records.find(record => record.id === 'heliana:beast:fat')?.facts).toContainEqual({label:'Сложность добычи',value:'СЛ 10'});
});

it('transfers stock between characters without losing provenance or replaying a transfer', async () => {
  const {transferStock} = await import('../src/features/characterStock');
  const {lineKey} = await import('../src/features/engine');
  const {parseWorkspace, exportWorkspace} = await import('../src/storage/workspace');
  const item = {materialId:'hamund-v1-zombie-juice',materialName:'Сок зомби',sourceBookId:'hamund-v1-ru',ruleSetId:'hamund-v1',unit:'флакон',quantity:4};
  const original = {id:'campaign',name:'Кампания',entries:[item],history:[],characters:[{id:'first',name:'Лира',entries:[]},{id:'second',name:'Оррин',entries:[]}]};
  const request = {id:'transfer-one',from:'',to:'first',key:lineKey(item),quantity:2,now:'2026-12-03T00:00:00Z'};
  const allocated = transferStock(original,request);
  expect(transferStock(allocated,request)).toBe(allocated);
  const moved = transferStock(allocated,{...request,id:'transfer-two',from:'first',to:'second',quantity:1});
  expect(moved.entries[0].quantity).toBe(2);
  expect(moved.characters?.map(character=>character.entries[0])).toEqual([{...item,quantity:1},{...item,quantity:1}]);
  expect(parseWorkspace(exportWorkspace({version:1,campaigns:[moved]})).campaigns[0]).toEqual(moved);
  expect(()=>transferStock(moved,{...request,id:'overspend',from:'first',to:'second'})).toThrow();
});

it('ranks book recipes by same-system stock and does not count character supplies', async () => {
  const {rankBookIngredients} = await import('../src/player/recipeReadiness');
  const {loadPlayerCatalog} = await import('../src/player/catalog');
  const {records} = await loadPlayerCatalog();
  const recipe = records.find(row => row.section === 'recipes' && row.id === 'kibbles-greater-healing')!;
  const entries = recipe.ingredients!.map(i=>({materialId:i.id,unit:i.unit!,quantity:i.quantity!,ruleSetId:'kibbles',sourceBookId:'kibbles-ru'}));
  const campaign = {id:'qa',name:'Тест',entries,history:[]};
  expect(rankBookIngredients([recipe],campaign).ready).toHaveLength(1);
  const alternate = {...entries[0],ruleSetId:'hamund-v1',sourceBookId:'hamund-v1-ru'};
  const result = rankBookIngredients([recipe],{
    ...campaign, entries:[alternate,...entries.slice(1)],
    characters:[{id:'pc',name:'Лира',entries:[entries[0]]}],
  });
  expect(result.ready).toHaveLength(0);
  expect(result.almost[0]?.missing[0]?.quantity).toBe(entries[0].quantity);
});

it('requires both a registered mundane potion base and beast fat for stock readiness', async () => {
  const {rankBookIngredients} = await import('../src/player/recipeReadiness');
  const {loadPlayerCatalog} = await import('../src/player/catalog');
  const {records} = await loadPlayerCatalog();
  const potion = records.find(record => record.section === 'recipes' && record.id === 'potion-of-healing')!;
  const fat = {materialId:'heliana:beast:fat', quantity:1, unit:'шт.', ruleSetId:'heliana', sourceBookId:'heliana-en-v2'};
  const base = {...fat, materialId:'heliana:base:mundane-potion-base', instance:{id:'base',charges:0}};
  const campaign = {id:'qa',name:'Тест',entries:[fat],history:[]};
  expect(rankBookIngredients([potion],campaign).almost[0]?.missing[0]?.name).toBe('Подходящая готовая основа');
  expect(rankBookIngredients([potion],{...campaign,entries:[fat,base]}).ready).toHaveLength(1);
});

it('credits Kibbles essence once and connects it to an existing recipe', async () => {
  const {kibblesRemains, confirmKibblesRemains} = await import('../src/rulesets/kibblesRemains');
  const {loadPlayerCatalog} = await import('../src/player/catalog');
  const {parseWorkspace, exportWorkspace} = await import('../src/storage/workspace');
  expect(kibblesRemains('Исчадие','low',80)?.name).toMatch(/реактивный реагент/);
  const essence = kibblesRemains('Исчадие','low',81)!;
  expect(essence.name).toMatch(/мистическая эссенция/);
  expect(kibblesRemains('Исчадие','low',96)?.id).not.toBe(essence.id);
  const original = {version:1 as const,campaigns:[{id:'qa',name:'Тест',entries:[],history:[]}]};
  const apply = (state: Parameters<typeof confirmKibblesRemains>[0]) => confirmKibblesRemains(state,'qa','corpse','Исчадие','low',81,'2026-12-03T00:00:00Z');
  const saved = apply(original);
  expect(apply(saved)).toBe(saved);
  expect(parseWorkspace(exportWorkspace(saved)).campaigns[0].entries[0]).toMatchObject({materialId:essence.id,quantity:1,ruleSetId:'kibbles'});
  expect((await loadPlayerCatalog()).records.some(row=>row.section==='recipes'&&row.ingredients?.some(i=>i.id===essence.id))).toBe(true);
});

it('connects every Kibbles remains result to a material and preserves high-tier boundaries', async () => {
  const {kibblesRemains, kibblesRemainsSources, remainsTypes} = await import('../src/rulesets/kibblesRemains');
  const {records} = await (await import('../src/player/catalog')).loadPlayerCatalog();
  const materials = new Set(records.filter(record => record.section === 'materials').map(record=>record.id));
  for (const band of ['low','mid','high','epic'] as const) for (const type of remainsTypes) {
    for (let roll=1; roll<=100; roll++) {
      const result = kibblesRemains(type,band,roll);
      if (!result) continue;
      expect(materials.has(result.id)).toBe(true);
      expect(kibblesRemainsSources(result.id).some(source => source.type===type && source.band===band && source.minimum<=roll && source.maximum>=roll)).toBe(true);
    }
  }
  expect(kibblesRemains('Элементаль','high',80)?.name).toMatch(/^Редкий реактивный/);
  expect(kibblesRemains('Элементаль','high',81)?.name).toMatch(/^Редкая первобытная/);
  expect(kibblesRemains('Небожитель','epic',69)?.name).toMatch(/^Очень редкий лечебный/);
  expect(kibblesRemains('Небожитель','epic',70)?.name).toMatch(/^Очень редкая божественная/);
  expect(kibblesRemains('Небожитель','epic',90)?.name).toMatch(/^Легендарная божественная/);
});

it('uses the correct Kibbles exotic column, skill threshold and quantity die', async () => {
  const {kibblesExotic, kibblesExoticSources} = await import('../src/rulesets/kibblesExotic');
  expect(kibblesExotic('Конструкт','mid',9,61)).toEqual({dc:10,valid:true,drop:null});
  const result = kibblesExotic('Конструкт','mid',10,61);
  expect(result.drop).toMatchObject({id:'kibbles-fancy-parts',die:6});
  expect(kibblesExoticSources(result.drop!.id)).toContainEqual({type:'Конструкт',band:'mid',dc:10,min:61,max:80});
  expect(kibblesExotic('Аберрация','epic',15,94).drop?.name).toBe('Легендарная мистическая эссенция');
  expect(kibblesExotic('Аберрация','epic',15,95).drop?.name).toBe('Легендарная псионическая эссенция');
});

it('uses the ordinary Kibbles harvest quantities for anatomy and size', async () => {
  const {kibblesBasicPlan} = await import('../src/rulesets/kibblesBasic');
  expect(kibblesBasicPlan('Крошечный','Шкура',false).yields).toEqual([]);
  expect(kibblesBasicPlan('Маленький','Шкура',false).yields[0]).toMatchObject({dice:1,sides:4});
  expect(kibblesBasicPlan('Громадный','Панцирь',false)).toMatchObject({dc:14,yields:[
    {id:'kibbles-material-3d5a2626a3e6',fixed:3},{id:'kibbles-common-meat',dice:3,sides:8},
  ]});
  expect(kibblesBasicPlan('Огромный','Чешуя',false).yields[0]).toMatchObject({dice:6,sides:6});
  expect(kibblesBasicPlan('Большой','Шкура',true).yields).toEqual([expect.objectContaining({id:'kibbles-fresh-ingredients',dice:1,sides:4})]);
});

it('replaces at most half the meat, with ordinary yield on a missed upgrade DC', async () => {
  const {basicMaterials, upgradeKibblesMeat} = await import('../src/rulesets/kibblesBasic');
  const original = [{...basicMaterials.meat,quantity:5}];
  expect(upgradeKibblesMeat(original,'kibbles-rare-meat',2,10,18,14)).toBe(original);
  expect(upgradeKibblesMeat(original,'kibbles-rare-meat',2,10,19,14).map(row=>row.quantity)).toEqual([3,2]);
  expect(()=>upgradeKibblesMeat(original,'kibbles-rare-meat',3,10,19,14)).toThrow();
  expect(()=>upgradeKibblesMeat(original,'kibbles-rare-meat',2,9,19,14)).toThrow();
});

it('groups confirmed equivalents without grouping the individual prayer beads or different armour bases', async () => {
  const {groupEquivalentItems} = await import('../src/player/itemMatches');
  const {records} = await (await import('../src/player/catalog')).loadPlayerCatalog();
  const {groups,representativeById} = groupEquivalentItems(records);
  expect(groups.size).toBeGreaterThan(50);
  expect(groups.get('potion-of-healing-greater')?.map(item=>item.source)).toContain('kibbles-ru');
  expect(groups.has('armor-plus-one')).toBe(false);
  expect(representativeById.has('prayer-bead-bless')).toBe(false);
  const companion=records.find(row=>row.section==='items'&&row.related?.includes('hamund-v1-craft-golem-companion-clay'))!;
  const companionGroup=groups.get(representativeById.get(companion.id)!)!;
  expect(companionGroup).toHaveLength(4);
  expect(companionGroup.every(item=>item.source==='hamund-v1-ru')).toBe(true);
  for (const [id,items] of groups) for (const item of items) expect(representativeById.get(item.id)).toBe(id);
});

it('keeps disabled system materials on disk and defaults legacy campaigns to all systems', async () => {
  const {isSystemEnabled} = await import('../src/features/gameSystems');
  const {parseWorkspace,exportWorkspace} = await import('../src/storage/workspace');
  const entry = {materialId:'kibbles-hide',ruleSetId:'kibbles',sourceBookId:'kibbles-ru',unit:'шт',quantity:2};
  const legacy = {id:'old',name:'Старая',entries:[entry],history:[]};
  const updated = {...legacy,id:'new',gameSystems:['hamund','heliana'] as const};
  const restored = parseWorkspace(exportWorkspace({version:1,campaigns:[legacy,{...updated,gameSystems:[...updated.gameSystems]}]}));
  expect(restored.campaigns[0]).toEqual(legacy);
  expect(isSystemEnabled(restored.campaigns[0],'kibbles')).toBe(true);
  expect(isSystemEnabled(restored.campaigns[1],'kibbles')).toBe(false);
  expect(restored.campaigns[1].entries).toEqual([entry]);
  expect(()=>parseWorkspace(JSON.stringify({version:1,campaigns:[{...legacy,gameSystems:['other']}]}))).toThrow();
});

it('exposes verified bestiary metadata without defaulting missing sizes', async () => {
  const {records} = await (await import('../src/player/catalog')).loadPlayerCatalog();
  const monsters = records.filter(record=>record.section==='monsters');
  expect(monsters.find(record=>record.id==='hamund-v1-ankheg')).toMatchObject({aliases:'ankheg'});
  expect(monsters.some(record=>record.source==='hamund-v3-ru' && !!record.size)).toBe(true);
  expect(monsters.some(record=>record.source==='hamund-v1-ru' && record.size===undefined)).toBe(true);
});

it('connects the Oathbow to the Potent essence and its verified CR band', async () => {
  const {records} = await (await import('../src/player/catalog')).loadPlayerCatalog();
  const bow=records.find(row=>row.section==='recipes' && row.id==='oathbow');
  expect(bow?.essences?.map(essence=>essence.id)).toContain('heliana:essence:potent');
  const essence=records.find(row=>row.section==='materials' && row.id==='heliana:essence:potent');
  expect(essence?.facts).toContainEqual({label:'Показатель опасности',value:'12–17'});
  expect(essence?.action).toContain('helianaCr=12');
});

it('records a material sale only once and rejects spending beyond stock', async () => {
  const {recordMaterialTrade} = await import('../src/features/materialTrade');
  const material={materialId:'kibbles-hide',materialName:'Шкура',ruleSetId:'kibbles',sourceBookId:'kibbles-ru',unit:'шт'};
  const before={version:1 as const,campaigns:[{id:'qa',name:'Тест',entries:[{...material,quantity:3}],history:[]}]};
  const sell=(state:Parameters<typeof recordMaterialTrade>[0],id:string,quantity:number)=>recordMaterialTrade(state,'qa',id,'sell',material,quantity,2,'2026-12-03T00:00:00Z');
  const sold=sell(before,'sale',2);
  expect(sold.campaigns[0].entries[0].quantity).toBe(1);
  expect(sold.campaigns[0].history[0]).toMatchObject({kind:'trade',summary:'Продажа · Шкура · 4 зм'});
  expect(sell(sold,'sale',2)).toBe(sold);
  expect(()=>sell(sold,'another-sale',2)).toThrow();
  const bought=recordMaterialTrade(sold,'qa','purchase','buy',material,5,3,'2026-12-03T00:00:00Z');
  expect(bought.campaigns[0].entries[0].quantity).toBe(6);
});

it('sells only the chosen item instance and preserves its properties in trade history', async () => {
  const {recordMaterialTrade} = await import('../src/features/materialTrade');
  const material={materialId:'heliana:enchanted:cantrip-spell-scroll',materialName:'Свиток',ruleSetId:'heliana',sourceBookId:'heliana-en-v2',unit:'шт.',quantity:1};
  const first={...material,instance:{id:'first',charges:0}};
  const second={...material,instance:{id:'second',charges:0}};
  const before={version:1 as const,campaigns:[{id:'qa',name:'Тест',entries:[first,second],history:[]}]};
  const sold=recordMaterialTrade(before,'qa','sale','sell',first,1,10,'2026-12-03T00:00:00Z');
  expect(sold.campaigns[0].entries).toEqual([second]);
  expect(sold.campaigns[0].history[0].changes[0].instance).toEqual(first.instance);
  expect(()=>recordMaterialTrade(before,'qa','buy','buy',first,1,10,'2026-12-03T00:00:00Z')).toThrow();
});

it('resolves multi-material humanoid loot and links every available result to the catalogue', async () => {
  const {individualTreasure,individualTreasureSources} = await import('../src/rulesets/kibblesTreasure');
  const {records} = await (await import('../src/player/catalog')).loadPlayerCatalog();
  const materials = new Set(records.filter(row=>row.section==='materials').map(row=>row.id));
  expect(individualTreasure('mid',31)?.drops.map(drop=>drop.die)).toEqual([10,20,20]);
  expect(individualTreasure('low',95)?.equivalentGp).toBe(46);
  expect(individualTreasure('low',101)).toBeUndefined();
  expect(individualTreasure('high',40)).toMatchObject({equivalentGp:null,drops:[{fixed:5}]});
  expect(individualTreasure('high',65)?.issue).toMatch(/без уточнения вида/);
  expect(individualTreasure('epic',92)?.issue).toMatch(/отсутствует результат/);
  expect(individualTreasure('epic',95)?.equivalentGp).toBe(10000);
  for(const band of ['low','mid','high','epic'] as const) for(let roll=1;roll<=100;roll++) {
    for(const drop of individualTreasure(band,roll)!.drops) {
      expect(materials.has(drop.id)).toBe(true);
      expect(individualTreasureSources(drop.id).some(source=>source.band===band&&source.min<=roll&&source.max>=roll)).toBe(true);
    }
  }
});


it('resolves every hoard result to catalogued materials and retains the gold replacement cost', async () => {
  const {hoardTreasure,hoardTreasureSources} = await import('../src/rulesets/kibblesTreasure');
  const {records} = await (await import('../src/player/catalog')).loadPlayerCatalog();
  const materials = new Set(records.filter(row=>row.section==='materials').map(row=>row.id));
  expect(hoardTreasure('low',50)?.drops.map(drop=>drop.fixed)).toEqual([10,50,10]);
  expect(hoardTreasure('high',100)?.equivalentGp).toBe(21000);
  expect(hoardTreasure('epic',100)?.equivalentGp).toBe(75000);
  for(const band of ['low','mid','high','epic'] as const) for(let roll=1;roll<=100;roll++){
    const result=hoardTreasure(band,roll)!;
    expect(result.coins).toBeNull();
    for(const drop of result.drops){
      expect(materials.has(drop.id)).toBe(true);
      expect(hoardTreasureSources(drop.id).some(row=>row.band===band&&row.min<=roll&&row.max>=roll)).toBe(true);
    }
  }
});

it('links reagent gathering outcomes across the sixteen Kibbles biomes', async () => {
  const {kibblesBiomes,kibblesReagentFind,kibblesReagentSources}=await import('../src/rulesets/kibblesGathering');
  const {records}=await (await import('../src/player/catalog')).loadPlayerCatalog();
  const ids=new Set(records.filter(row=>row.section==='materials').map(row=>row.id));
  expect(kibblesBiomes).toHaveLength(16);
  expect(kibblesReagentFind('Лес',61)).toMatchObject({dc:10,drop:{die:4,name:'Обычный ядовитый реагент'}});
  expect(kibblesReagentFind('Верхний план',100)).toMatchObject({dc:14,drop:{name:'Редкая божественная эссенция'}});
  for(const biome of kibblesBiomes) for(let roll=1;roll<=100;roll++){
    const result=kibblesReagentFind(biome,roll)!;
    if(!result.drop) continue;
    expect(ids.has(result.drop.id)).toBe(true);
    expect(kibblesReagentSources(result.drop.id).some(source=>source.biome===biome&&source.min<=roll&&source.max>=roll)).toBe(true);
  }
});


it('resolves material and game hunting yields with their own quantities and holds the overlapping roll', async () => {
  const {expeditionFind,expeditionBiomes,kibblesWildSources}=await import('../src/rulesets/kibblesGathering');
  const {records}=await (await import('../src/player/catalog')).loadPlayerCatalog();
  const ids=new Set(records.filter(row=>row.section==='materials').map(row=>row.id));
  expect(expeditionFind('materials','Лес',20)?.drops[0]).toMatchObject({die:4,multiplier:10});
  expect(expeditionFind('hunting','Лес',100)?.drops.map(drop=>drop.die)).toEqual([8,4]);
  expect(expeditionFind('materials','Пещеры',80)?.issue).toBeTruthy();
  for(const kind of ['materials','hunting'] as const) for(const biome of expeditionBiomes(kind)) for(let roll=1;roll<=100;roll++){
    for(const drop of expeditionFind(kind,biome,roll)!.drops){
      expect(ids.has(drop.id)).toBe(true);
      expect(kibblesWildSources(drop.id).some(row=>row.kind===kind&&row.biome===biome&&row.min<=roll&&row.max>=roll)).toBe(true);
    }
  }
});


it('allows only the ten listed ubiquitous resources for the DC 8 expedition', async()=>{
  const {ubiquitousFind,ubiquitousMaterials}=await import('../src/rulesets/kibblesGathering');
  const {records}=await (await import('../src/player/catalog')).loadPlayerCatalog();
  expect(ubiquitousMaterials).toHaveLength(10);
  for(const material of ubiquitousMaterials){
    expect(ubiquitousFind(material.id)).toMatchObject({dc:8,drops:[{id:material.id,die:12,multiplier:1}]});
    expect(records.some(row=>row.section==='materials'&&row.id===material.id)).toBe(true);
  }
  expect(ubiquitousFind('kibbles-material-b428eb1ac0a0')).toBeUndefined();
});

it('retains archived campaigns and their contents but never selects them on restoration', async()=>{
  const {parseWorkspace,exportWorkspace}=await import('../src/storage/workspace');
  const campaign={id:'archive',name:'Архив',archived:true as const,entries:[],history:[],characters:[{id:'pc',name:'Лира',entries:[]}]};
  const restored=parseWorkspace(exportWorkspace({version:1,campaigns:[campaign],selectedCampaignId:campaign.id}));
  expect(restored.campaigns).toEqual([campaign]);
  expect(restored.selectedCampaignId).toBeUndefined();
});

it('replaces up to half of special covers and retains ordinary loot on modifier failure',()=>{
 const attempt={modifier:'sturdy' as const,ordinaryQuantity:5,replacementQuantity:2,challenge:8,check:16,baseDc:12,cover:'Шкура' as const,armorClass:16};
 expect(resolveKibblesCoverModifier(attempt)).toMatchObject({ordinary:3,special:2});
 expect(resolveKibblesCoverModifier({...attempt,check:15})).toMatchObject({ordinary:5,special:0});
 expect(()=>resolveKibblesCoverModifier({...attempt,replacementQuantity:3})).toThrow();
 expect(()=>resolveKibblesCoverModifier({...attempt,armorClass:15})).toThrow();
 expect(()=>resolveKibblesCoverModifier({...attempt,modifier:'resistant'})).toThrow();
 expect(()=>resolveKibblesCoverModifier({...attempt,modifier:'resistant',resistanceType:'unknown'})).toThrow();
 expect(resolveKibblesCoverModifier({...attempt,modifier:'resistant',resistanceType:'cold',check:17})).toMatchObject({special:2,resistanceType:'cold'});
 expect(()=>resolveKibblesCoverModifier({...attempt,modifier:'dragon',challenge:14,resistanceType:'огонь',dragonConfirmed:true})).toThrow();
});


it('restores typed covers without merging resistances or crediting a replay',async()=>{
 const {recordKibblesHarvest}=await import('../src/rulesets/kibblesRemains');
 const {exportWorkspace,parseWorkspace,saveWorkspace,loadWorkspace}=await import('../src/storage/workspace');
 let state:import('../src/types/catalog').WorkspaceState={version:1,selectedCampaignId:'covers',campaigns:[
   {id:'covers',name:'Покровы',entries:[],history:[]},{id:'other',name:'Другая',entries:[],history:[]},
 ]};
 for(const type of ['fire','cold'])state=recordKibblesHarvest(state,'covers',type,'kibbles-basic','Стойкий покров','10 минут','2026-12-04T00:00:00Z',[
   {id:'kibbles-resistant-'+type+'-hide',name:'Стойкая шкура · '+type,quantity:2},
 ]);
 const restored=parseWorkspace(exportWorkspace(state));
 await saveWorkspace(restored);
 const loaded=await loadWorkspace();
 expect(loaded).toEqual(state);
 expect(loaded.campaigns[0].entries.map(row=>row.materialId)).toEqual(['kibbles-resistant-fire-hide','kibbles-resistant-cold-hide']);
 expect(loaded.campaigns[1]).toEqual(state.campaigns[1]);
 expect(recordKibblesHarvest(loaded,'covers','fire','kibbles-basic','Повтор','10 минут','2026-12-04T00:00:00Z',[])).toBe(loaded);
});

it('purchases catalogue covers into the same stock as harvested covers',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {recordKibblesHarvest}=await import('../src/rulesets/kibblesRemains');
 const {recordMaterialTrade}=await import('../src/features/materialTrade');
 const {records}=await loadPlayerCatalog();
 const material=records.find(row=>row.section==='materials'&&row.id==='kibbles-resistant-cold-hide')!;
 const initial:import('../src/types/catalog').WorkspaceState={version:1,campaigns:[{id:'covers',name:'Покровы',entries:[],history:[]}]};
 const harvested=recordKibblesHarvest(initial,'covers','harvest','kibbles-basic','Добыча','10 минут','2026-12-04T00:00:00Z',[{id:material.id,name:material.name,quantity:2}]);
 const bought=recordMaterialTrade(harvested,'covers','purchase','buy',{materialId:material.id,materialName:material.name,
   sourceBookId:material.source,ruleSetId:'kibbles',unit:material.unit!},1,5,'2026-12-04T00:00:00Z');
 expect(bought.campaigns[0].entries).toHaveLength(1);
 expect(bought.campaigns[0].entries[0].quantity).toBe(3);
 expect(bought.campaigns[0].history).toHaveLength(2);
});

it('exposes source-known reference-only items without resurrecting withdrawn recipes or enabling crafting',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');const {records}=await loadPlayerCatalog();
 for(const id of ['reference-hamund-v2-shadow-hunter-bow','reference-hamund-v2-stone-swimming-armor']){
  const item=records.find(r=>r.section==='items'&&r.id===id)!;expect(item.blocked).toBe(true);expect(item.action).toBeUndefined();
  expect(records.some(r=>r.section==='recipes'&&r.id===id)).toBe(false);
  expect(records.find(r=>r.section==='materials'&&item.related?.includes(r.id))?.related).toContain(id);
 }
 const {findItemDescription}=await import('../src/encyclopedia/descriptions');
 expect(findItemDescription('reference-hamund-v2-shadow-hunter-bow')!.rarity.status).toBe('missing');
});

it('retains the prepared SRD catalog alongside all five libraries without inventing recipes',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');const {publicSrdItems}=await import('../src/publicData/catalog');
 const {records}=await loadPlayerCatalog();const items=new Set(records.filter(r=>r.section==='items').map(r=>r.id));
 for(const id of Object.keys(publicSrdItems))expect(items.has(id),id).toBe(true);
 const ordinary=records.find(r=>r.section==='items'&&r.id==='rod-of-security')!;
 expect(ordinary).toBeDefined();expect(ordinary.action).toBe('/workshop?helianaRecipe=rod-of-security');
 expect(new Set(records.map(r=>r.section+':'+r.id)).size).toBe(records.length);
});

it('retains official reference items when the Heliana source fails to load',async()=>{
 const library=await import('../src/publicData/library');
 const unavailable=vi.spyOn(library,'availableHelianaRecipeText').mockRejectedValueOnce(new Error('QA source unavailable'));
 try {
  const {loadPlayerCatalog}=await import('../src/player/catalog');const {records,errors}=await loadPlayerCatalog();
  const {publicSrdItems}=await import('../src/publicData/catalog');
  const ids=new Set(records.filter(r=>r.section==='items').map(r=>r.id));
  for(const id of Object.keys(publicSrdItems))expect(ids.has(id),id).toBe(true);
  expect(errors.length).toBeGreaterThan(0);
  const fallback=records.find(r=>r.section==='items'&&r.id==='rod-of-security')!;
  expect(fallback.source).toBe('srd51');expect(fallback.action).toBeUndefined();
 } finally {unavailable.mockRestore();}
});

it('localizes exact giant variants without erasing English search names or changing their identity',async()=>{
 const {helianaDisplayName}=await import('../src/data/dndsu2014');
 for(const prefix of ['potion','belt'])for(const [giant,ru] of [['hill','холмовой'],['frost','ледяной'],['stone','каменный'],['fire','огненный'],['cloud','облачный'],['storm','штормовой']]){
  const id=prefix+'-of-giant-strength-'+giant;const name=helianaDisplayName({id,name:prefix+' of Giant Strength: '+giant});
  expect(name).toContain(ru);expect(name).not.toMatch(/[A-Za-z]/);
 }
 const {loadPlayerCatalog}=await import('../src/player/catalog');const {records}=await loadPlayerCatalog();
 expect(records.find(r=>r.section==='items'&&r.id==='potion-of-giant-strength-hill')?.aliases).toMatch(/Hill/i);
});
it('resolves every current author recipe to its own-volume property source without counting partials as complete',async()=>{
 const {findItemDescription}=await import('../src/encyclopedia/descriptions');
 for(const [recipes,source,start,end] of [[data.hamundCraft.recipes,'hamund-v1-ru',153,185],[data.hamundCraftV2.recipes,'hamund-v2-ru',70,84]] as const){
  for(const row of recipes.filter(r=>r.pdfPage>=start&&r.pdfPage<=end)){
   const properties=findItemDescription(row.id);expect(properties,row.id).toBeDefined();
   expect(properties!.references[0].bookId,row.id).toBe(source);expect(properties!.references[0].pdfPage,row.id).toBe(row.pdfPage);
  }
 }
});
it('resolves all reviewed Hamund III recipe variants on pages 104–125 except the documented original-source hold without changing their identities',async()=>{
 const {findItemDescription}=await import('../src/encyclopedia/descriptions');
 const reviewed=data.hamundCraftV3.filter(r=>r.pdfPage>=104&&r.pdfPage<=125&&r.id!=='hamund-v3-craft-demonic-fury-helm');
 expect(reviewed.length).toBeGreaterThan(48);
 for(const row of reviewed){
  const d=findItemDescription(row.id);expect(d,row.id).toBeDefined();
  expect(d!.references[0].bookId,row.id).toBe('hamund-v3-ru');
  expect(d!.references[0].pdfPage,row.id).toBe(row.pdfPage);
  expect(d!.references.some(r=>r.bookId==='hamund-v3-en'),row.id).toBe(true);
 }
});

it('crafts buoyancy oil and ogre strength from their exact Hamund I harvest materials', async () => {
  const {availableHamundRecipes,availableHarvestCatalog}=await import('../src/publicData/library');
  const {HamundHarvestingRuleSet}=await import('../src/rulesets/bookRules');
  const {confirmHamundCraft}=await import('../src/rulesets/hamundCraftInventory');
  const [recipes,harvest]=await Promise.all([availableHamundRecipes(),availableHarvestCatalog()]);
  for(const [suffix,materialId,quantity,workweeks,costGp] of [
    ['buoyancy-oil','hamund-v1-gas-spore-gas',1,2,200],
    ['ogre-strength','hamund-v1-half-ogre-blood',5,1,100],
  ] as const){
    const recipe=recipes.find(row=>row.id==='hamund-v1-craft-'+suffix+'-held')!;
    const component=harvest.harvestEntries.find(row=>row.id===materialId)!;
    const result=new HamundHarvestingRuleSet().evaluate({
      monsterId:component.monsterId,harvestTotal:10,requiredToolAvailable:true,
      specialCollectionStartedWithinMinuteConfirmed:true,
      components:[{...component,conditionSatisfied:true}],
    });
    expect(result.loot).toEqual([{id:materialId,quantity,unit:'флакон'}]);
    const entry={materialId,materialName:component.name.ru,quantity:result.loot[0].quantity,
      unit:'флакон',sourceBookId:'hamund-v1-ru',ruleSetId:'hamund-v1'};
    const state={version:1 as const,campaigns:[{id:'qa',name:'Тест',entries:[entry],history:[]}]};
    const attempt={artisan:{toolProficiencies:['alchemist']},workshopConfirmed:true,
      specialConditionsConfirmed:true,completedWorkweeks:workweeks,expensesPaidConfirmed:true};
    const craft=(from:typeof state|ReturnType<typeof confirmHamundCraft>)=>
      confirmHamundCraft(from,'qa',suffix,recipe,attempt,harvest,'2026-12-11T00:00:00Z');
    const crafted=craft(state);
    expect(crafted.campaigns[0].entries[0].quantity).toBe(quantity-1);
    expect(crafted.campaigns[0].history[0]).toMatchObject({
      craftedResult:{recipeId:recipe.id,quantity:1},craftingDetails:{workweeks,costGp},
    });
    expect(craft(crafted)).toBe(crafted);
  }
});
