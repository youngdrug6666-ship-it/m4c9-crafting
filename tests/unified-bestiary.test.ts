import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import species from '../src/encyclopedia/trackerSpecies.json';

test('Сохраняются старые ссылки, UUID трекера, отдельные разновидности и все пять каталогов',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadUnifiedCatalog,loadPlayerCatalog}=await import('../src/player/catalog');
 const old=await loadPlayerCatalog();
 const {records,errors}=await loadUnifiedCatalog();
 expect(errors).toEqual([]);
 const creatures=records.filter(r=>r.section==='monsters');
 const index=new Map(creatures.map(r=>[r.id,r]));
 expect(index.size).toBe(creatures.length);
 expect(index.size).toBe(3576);
 expect(index.get('hamund-v2-deep-scion')?.tracker).toMatchObject({book:'VGM',aliasId:'tracker-LZAFhF6UYYMejzJn'});
 expect(index.get('tracker-ua6ekKPS05OPeG5c')?.creatureType).toBe('monstrosity');
 expect(index.get('hamund-v2-shoosuva')?.tracker?.book).toBe('VGM');
 expect(index.get('tracker-MYgF9JMxhTd5Q6WH')?.tracker?.book).toBe('MPMM');
 expect(old.records.filter(r=>r.section==='monsters')).toHaveLength(569);
 const other=records.filter(r=>r.section!=='monsters');
 const previous=old.records.filter(r=>r.section!=='monsters');
 expect(other.length).toBe(previous.length);
 const before=new Map(previous.map(r=>[r.section+":"+r.id,r]));
 expect(other.filter(r=>JSON.stringify(r)!==JSON.stringify(before.get(r.section+":"+r.id))).map(r=>r.id).slice(0,10)).toEqual([]);
 for(const r of old.records.filter(r=>r.section==='monsters')){
  expect(index.get(r.id)).toMatchObject({name:r.name,source:r.source});
  expect(index.get(r.id)?.action).toEqual(r.action);
 }
 const uids=creatures.flatMap(r=>r.tracker?.uids??[]);
 expect(uids.length).toBe(3396+119);
 expect(new Set(uids).size).toBe(uids.length);
 for(const row of species)expect(index.get(row.match??row.id)?.tracker?.uids).toEqual(row.uids);
 expect(index.get('hamund-v1-zombie')?.tracker).toBeDefined();
 expect(creatures.filter(r=>r.name==='Зомби')).toHaveLength(1);
 expect(creatures.filter(r=>r.name==='Дерро').length).toBeGreaterThan(1);
 expect(creatures.every(r=>r.source!=='tracker'||!r.action)).toBe(true);
},30000);
test('Все профили проверены по таблицам, подтверждения ведут к собственному донору',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadUnifiedCatalog}=await import('../src/player/catalog');
 const {profiles,anatomyStatus}=await import('../src/encyclopedia/anatomyStatus');
 const {harvestType}=await import('../src/encyclopedia/anatomy');
 const {records}=await loadUnifiedCatalog();
 const monsters=records.filter(r=>r.section==='monsters');
 const materials=new Map(records.filter(r=>r.section==='materials').map(r=>[r.id,r]));
 const errors:string[]=[];
 expect(Object.keys(profiles).length).toBe(monsters.length);
 for(const m of monsters){
  const p=profiles[m.id];
  if(!p||p.type!==harvestType(m.creatureType)){errors.push(m.id);continue}
  for(const key of Object.keys(p.parts)){
   const part=materials.get('heliana:'+p.type+':'+key);
   if(!part){errors.push(m.id+key);continue}
   const info=anatomyStatus(m,part);
   if(!info?.reason||info.evidence&&!materials.get(info.evidence)?.related?.includes(m.id))errors.push(m.id+key);
  }
 }
 expect(errors.slice(0,10)).toEqual([]);
 for(const [body,key,status] of [['trueDragon','pouch-of-scales','plausible'],['fungal','bark','excluded'],['shark','bone','excluded'],['octopus','tentacle','plausible']]){
  const examples=Object.values(profiles).filter(p=>p.body===body);
  expect(examples.length,body).toBeGreaterThan(0);
  expect(examples.some(p=>p.parts[key]?.[0]===status),body).toBe(true);
 }
 expect(profiles['tracker-3tROzQYFTK2NH6wD'].body).toBe('abbot');
 expect(profiles['tracker-3tROzQYFTK2NH6wD'].parts.eye).toEqual(['plausible','deva']);
 expect(Object.values(profiles['tracker-WMLHioUtk3qN6Pvg'].parts).every(p=>p[0]==='excluded')).toBe(true);
 expect(profiles['hamund-v1-iron-golem'].parts.liver[0]).toBe('excluded');
 expect(profiles['hamund-v1-aboleth'].parts['phial-of-mucus'][0]).toBe('plausible');
 const wolf=profiles['tracker-0GnA6FBdPjnfgNqc'];
 expect(wolf.parts.egg[0]).toBe('excluded');
 expect(wolf.parts.pelt[0]).toBe('plausible');
 expect(wolf.parts.chitin[0]).toBe('excluded');
 expect(profiles['hamund-v1-skeleton'].parts['undying-heart'][0]).toBe('excluded');
 expect(profiles['hamund-v1-specter'].parts.bone[0]).toBe('excluded');
 expect(profiles['hamund-v1-ankheg'].parts.chitin[0]).toBe('confirmed');
},30000);
test('Быстрый расчёт Хелианы и запись дают одинаковую добычу, повтор исключён',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {emptyWorkspace,createCampaign}=await import('../src/features/engine');
 const {availableHelianaHarvestText}=await import('../src/publicData/library');
 const {parseHelianaTypeHarvest}=await import('../src/private/helianaHarvestCatalog');
 const {confirmHelianaTypeHarvest,previewHelianaTypeHarvest}=await import('../src/rulesets/helianaHarvestInventory');
 const rows=parseHelianaTypeHarvest((await availableHelianaHarvestText())!);
 const attempt:Parameters<typeof confirmHelianaTypeHarvest>[3]={creatureName:'Анхег',creatureType:'monstrosity',size:'large',challenge:2,orderedMaterialIds:['heliana:monstrosity:chitin','heliana:monstrosity:eye'],assessment:10,carving:10,helpers:[],secondsAfterDeath:60,interrupted:false,diedOnHomePlane:true,diedInMagicCircle:false};
 const now='2026-01-01T00:00:00Z';
 const initial=createCampaign(emptyWorkspace(),'test','Тест');
 const preview=previewHelianaTypeHarvest({...attempt,useSupplies:true},rows);
 expect(preview.result.rows.map(r=>r.harvested)).toEqual([true,false]);
 expect(preview.suppliesGp).toEqual(preview.result.rows.filter(r=>r.started).reduce((sum,r)=>sum+r.componentDc,0));
 expect(previewHelianaTypeHarvest(attempt,rows).suppliesGp).toBe(0);
 expect(previewHelianaTypeHarvest({...attempt,secondsAfterDeath:61},rows).result.degraded).toBe(true);
 expect(()=>previewHelianaTypeHarvest({...attempt,orderedMaterialIds:['heliana:dragon:eye']},rows)).toThrow();
 expect(()=>previewHelianaTypeHarvest({...attempt,orderedMaterialIds:['heliana:essence:frail','heliana:essence:frail']},rows)).toThrow();
 const saved=confirmHelianaTypeHarvest(initial,'test','body',attempt,rows,now);
 expect(saved.campaigns[0].entries.map(r=>r.materialId)).toEqual([attempt.orderedMaterialIds[0]]);
 expect(confirmHelianaTypeHarvest(saved,'test','body',attempt,rows,now)).toBe(saved);
 expect(confirmHelianaTypeHarvest(initial,'test','late',{...attempt,secondsAfterDeath:61},rows,now).campaigns[0].entries).toEqual([]);
 expect(initial.campaigns[0].history).toHaveLength(0);
});
test('Ведомость применимости разделки использует правила карточек',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadUnifiedCatalog}=await import('../src/player/catalog');
 const {creatureHarvestOptions}=await import('../src/player/creatureHarvestOptions');
 const {profiles}=await import('../src/encyclopedia/anatomyStatus');
 const {records}=await loadUnifiedCatalog();
 const materials=records.filter(x=>x.section==='materials');
 const recipes=records.filter(x=>x.section==='recipes');
 const use=new Map<string,Set<string>>();
 for(const r of recipes)for(const i of [...r.ingredients??[],...r.referenceVariants?.flatMap(v=>v.ingredients)??[]]){
  if(!i.id)continue;
  const ids=use.get(i.id)??new Set<string>();
  ids.add(r.id);use.set(i.id,ids);
 }
 const creatures=records.filter(r=>r.section==='monsters');
 const {harvestLimit}=await import('../src/player/creatureHarvestOptions');
 for(const name of ['Эдгин Дарвис','Хольга Килгор','Фордж Фитцуильям','Саймон Аумар','Дорик','Зенк Йендар','Амелия Галлен']){
  const person=creatures.find(r=>r.name===name&&r.source==='tracker')!;
  expect(creatureHarvestOptions(person)).toMatchObject({type:'humanoid',size:'medium',kibblesTable:{method:'individual'}});
 }
 const untyped=creatures.filter(r=>r.source==='tracker'&&!creatureHarvestOptions(r).type);
 expect(untyped.filter(r=>harvestLimit(r)?.startsWith('Тип существа')).map(r=>r.name).sort()).toEqual(['Кендрик Холмонос','Онтарр Фрум']);
 for(const r of untyped){
  expect(harvestLimit(r)).toBeTruthy();
  expect(creatureHarvestOptions(r)).toMatchObject({basic:false,essence:undefined,kibblesTable:undefined});
 }
 const audit=creatures.map(r=>{
  const o=creatureHarvestOptions(r);
  const parts=materials.filter(m=>m.related?.includes(r.id)).map(m=>m.id);
  return {id:r.id,name:r.name,type:o.type??null,size:o.size||null,cr:o.challenge??null,
   hamund:o.fixedSource??null,heliana:r.source==='heliana-en-v2'?'hunt':o.generic&&o.type&&o.size?'type':null,
   basic:o.basic,other:o.kibblesTable?.method??null,profile:profiles[r.id]?.body??null,
   parts,recipes:[...new Set(parts.flatMap(id=>[...use.get(id)??[]]))]};
 });
 const counts={total:audit.length,hamund:audit.filter(r=>r.hamund).length,heliana:audit.filter(r=>r.heliana).length,
  kibbles:audit.filter(r=>r.basic||r.other).length,noType:audit.filter(r=>!r.type).length,noSize:audit.filter(r=>!r.size).length,
  noCr:audit.filter(r=>r.cr===null).length,noLoot:audit.filter(r=>!r.basic&&!r.other&&!r.heliana&&!r.hamund).length};
 if(process.env.M4C9_CREATURE_REPORT){
  const {writeFile}=await import('node:fs/promises');
  await writeFile(process.env.M4C9_CREATURE_REPORT,JSON.stringify({counts,audit}));
 }
 expect(audit.filter(r=>r.hamund&&!r.parts.length).map(r=>r.name)).toEqual([]);
 expect(audit.filter(r=>r.other&&r.cr===null)).toEqual([]);
 expect(audit.filter(r=>r.basic&&!r.size)).toEqual([]);
},30000);

test('Родственная форма и признаки дают предположение без права на автоматическую добычу',async()=>{
 const {profiles}=await import('../src/encyclopedia/anatomyStatus');
 for(const [name,part,reason] of [['King Hekaton','bone','namedGiant'],['Giant Rocktopus','beak','rockOctopus'],['Elephant','flesh','tuskedMammal'],['Giant Frog','bone','amphibianBite']]){
  const row=species.find(c=>c.aliases[0]===name)!;
  const profile=profiles[row.match??row.id];
  expect(profile.parts[part]).toEqual(['plausible',reason]);
 }
 for(const profile of Object.values(profiles)){
  for(const [status,reason] of Object.values(profile.parts)){
   if(['eyeRays','namedGiant','tuskedMammal','trollForm','crustacean','amphibianBite','mammalRelative','rockOctopus','reptileBite','cattle','fomorianForm'].includes(reason)){
    expect(status).toBe('plausible');
    expect(['skeletal','incorporeal','disperses','volatile','snow']).not.toContain(profile.body);
   }
  }
 }
})

test('Глаза отсутствуют по описанию, чешуя на части тела требует решения, доспех не доказывает наличие чешуи',async()=>{
 const {anatomyStatus,profiles}=await import('../src/encyclopedia/anatomyStatus');
 for(const id of ['hamund-v1-grimlock','hamund-v1-grell','tracker-i6yqoCLhIguB3O6o','tracker-ynRthbaT87srjaQl']){
  if(profiles[id].type==='aberration')expect(profiles[id].parts['main-eye']).toEqual(['excluded','noEyes']);
  expect(anatomyStatus({id},{id:'heliana:'+profiles[id].type+':eye'})).toMatchObject({status:'excluded',reason:expect.stringContaining('отсутствие глаз')});
 }
 expect(profiles['tracker-tGH3UvnzMuv2GsUI'].parts['pouch-of-scales']).toEqual(['decision','partialScales']);
 expect(profiles['tracker-39DOFVHuTSu53Sea'].parts['pouch-of-scales']).toEqual(['plausible','scaleFamily']);
 const drow=species.find(s=>s.aliases[0]==='Drow')!;
 expect(profiles['match' in drow&&drow.match||drow.id].parts['pouch-of-scales'][0]).toBe('unknown');
});
