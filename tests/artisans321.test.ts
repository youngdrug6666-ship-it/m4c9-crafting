import {test, expect, vi} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import type {Tool} from '../src/player/trades';
import type {WorkspaceState,InventoryLine} from '../src/types/catalog';
import type {Work} from '../src/player/practice';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {records}=await (await import('../src/player/catalog')).loadUnifiedCatalog();
const {mealNotes}=await import('../src/player/culinaryRecords');
const rows=[...records,...mealNotes(records)];
const {trades,tools,recipeSpecialties,starterTool,hasPotionWork,combinedPotionEstimate,benefitSummary,adjust,missing,balance}=await import('../src/player/trades');
const {practice,practiceTools,practiceQuote,recordPractice}=await import('../src/player/practice');
const {approval,requestDiscount,takeDiscount,potionPrice,packedLife}=await import('../src/player/perks');
const {blank,proficiency,parseDirectory,checkBonus,checkMode,rollD20,skills}=await import('../src/player/artisans');
const {knownLevel,recipeKey}=await import('../src/components/Artisan');
const {artisanTools,training,backgrounds,backgroundTools}=await import('../src/player/backgrounds');
const {jobs,jobParts,buildJob,requiredTools}=await import('../src/player/homeJobs');
const {recordKibblesHarvest}=await import('../src/rulesets/kibblesRemains');
const {kMeals,kPlan}=await import('../src/player/kibblesMeals');
const {preserveTrophy,trophyBatch,trophyMaterial,trophyValue,confirmMeal,previewMeal}=await import('../src/player/kitchenOperation');
const {exportWorkspace,parseWorkspace}=await import('../src/storage/workspace');
const {confirmHelianaCatalogEnchantment,helianaCatalogForgingBase}=await import('../src/rulesets/helianaCatalogInventory');
const {workshopSelection}=await import('../src/player/helianaChoice');
const {availableHelianaRecipeText,availableHelianaHarvestText}=await import('../src/publicData/library');
const {parseHelianaRecipeCatalog}=await import('../src/private/helianaRecipeCatalog');
const {parseHelianaTypeHarvest}=await import('../src/private/helianaHarvestCatalog');
const recipes=new Map(parseHelianaRecipeCatalog((await availableHelianaRecipeText())!).map(r=>[r.id,r]));
const materials=parseHelianaTypeHarvest((await availableHelianaHarvestText())!);
const now='2026-11-10T00:00:00.000Z';
const ws=(entries:InventoryLine[]=[]):WorkspaceState=>({version:1,selectedCampaignId:'x',campaigns:[{id:'x',name:'А',entries,history:[]},{id:'y',name:'Б',entries:[],history:[]}]});
const line=(materialId:string,quantity:number):InventoryLine=>({materialId,quantity,unit:'шт',sourceBookId:'kibbles-ru',ruleSetId:'kibbles'});
const heliana=(materialId:string,quantity:number):InventoryLine=>({materialId,quantity,unit:'шт.',sourceBookId:'heliana-en-v2',ruleSetId:'heliana'});
const all=Object.keys(tools) as Tool[];
const p={...blank('a'),known:all,held:all,enabled:true};
const starters=rows.filter(starterTool);
const dishes=kMeals.filter(d=>d.output>0);
const potions=rows.filter(hasPotionWork);
const restore=(s:WorkspaceState)=>expect(parseWorkspace(exportWorkspace(s))).toEqual(s);
const proof={trophy:[] as object[],potionVariants:[] as object[],dishes:[] as object[],projects:[] as object[],practice:[] as object[]};

test('14 специализаций · каждый разрешённый бонус, инструменты, отмена, провал, повтор и отключение',()=>{
 expect(trades).toHaveLength(14);
 expect(practice).toHaveLength(14);
 for(const [trade,t] of trades.entries()){
  const profile={...p,known:t.transport?[...t.needs,'land' as const]:t.needs,held:practiceTools(trade)};
  expect(missing(t,profile.known)).toEqual([]);
  for(const tool of profile.known)expect(missing(t,profile.known.filter(k=>tool!==k))).not.toHaveLength(0);
  for(const choice of t.benefits){
   const work:Work={trade,choice,transport:t.transport?'land':undefined,original:10,floor:choice==='time'?9:undefined,
    subject:'Партия  Ёж',approved:true,dc:14,check:14};
   const before=ws(),persist=(state=before,who=profile,task=work,id='one')=>recordPractice(state,'x',id,who,task,now);
   const preview=practiceQuote(profile,work);
   expect(preview.value).toBe(({time:9,cost:9,life:15,advantage:undefined})[choice]);
   expect(()=>persist(before,profile,{...work,approved:false})).toThrow();
   expect(()=>persist(before,{...profile,enabled:false})).toThrow();
   expect(()=>persist(before,{...profile,known:[]})).toThrow();
   for(const tool of profile.held)expect(()=>persist(before,{...profile,held:profile.held.filter(k=>k!==tool)})).toThrow();
   expect(before).toEqual(ws());
   const after=persist(), operation=after.campaigns[0].history[0];
   expect(operation.summary).toContain(preview.summary);
   expect(operation.changes).toEqual([]);
   expect(persist(after)).toBe(after);
   expect(()=>persist(after,profile,{...work,subject:'  партия еж '},'repeat')).toThrow();
   const otherTrade:Work={...work,trade:trade===4?2:4,choice:'life'};
   expect(()=>persist(after,p,otherTrade,'repeat')).toThrow();
   const failure=persist(before,profile,{...work,check:13}).campaigns[0].history[0];
   expect(failure.outcome).toBe('failure');
   expect(failure.summary).toContain('без выгоды');
   restore(after);
   proof.practice.push({trade:t.name,choice,history:operation.summary});
  }
 }
 for(const v of [0,-1,Infinity,NaN])for(const kind of ['cost','time','life'] as const)expect(adjust(v,kind)).toBeUndefined();
 expect(adjust(1.019,'cost')).toBeUndefined();
 expect(adjust(0.01,'cost')).toBe(.01);
 expect(adjust(1.19,'cost')).toBe(1.08);
 expect(adjust(2,'time',2)).toBe(2);
 expect(adjust(2,'time',3)).toBeUndefined();
 const glass:Work={trade:6,choice:'time',subject:'Флакон №1',context:'Стеклянный флакон',original:5,floor:0,mandatoryHours:2,approved:true};
 const glassQuote=practiceQuote(p,glass);
 expect(glassQuote.summary).toContain('с обязательными проверками от 6 ч');
 expect(recordPractice(ws(),'x','glass',p,glass,now).campaigns[0].history[0].summary).toContain(glassQuote.summary);
 expect(checkMode(true,true)).toBe('normal');
 const dice=[0,.95];expect(rollD20(3,checkMode(true,false),()=>dice.shift()!)).toEqual({dice:[1,20],total:23});
});

test('11 проектов · смета совпадает с временем, списанием и историей, второй профиль не наследует бонус',()=>{
 expect(jobs).toHaveLength(11);
 for(const job of jobs){
  const parts=jobParts(undefined,job);
  expect(parts.every(v=>v.id&&v.n>0)).toBe(true);
  const profile={...p,known:requiredTools(job),held:trades[job.trade].needs};
  const before=ws(parts.map(v=>line(v.id!,v.n+1)));
  const action={key:job.key,approved:true,total:job.dc,fast:true};
  const go=(state=before,person=profile,attempt=action)=>buildJob(state,'x','build',person,attempt,now);
  expect(()=>go(before,profile,{...action,approved:false})).toThrow();
  expect(()=>go(before,{...profile,held:[]})).toThrow();
  expect(()=>go(before,{...profile,enabled:false})).toThrow();
  expect(()=>go(before,blank('b'))).toThrow();
  const after=go(),op=after.campaigns[0].history[0];
  expect(op.duration).toBe(adjust(job.hours,'time')+' ч');
  expect(op.summary).toContain(benefitSummary(job.hours,adjust(job.hours,'time')!,'ч'));
  expect(op.changes.map(x=>x.quantity)).toEqual([...parts.map(v=>-v.n),1]);
  expect(after.campaigns[0].entries.every(x=>x.quantity===1)).toBe(true);
  expect(go(after)).toBe(after);
  expect(go(before,profile,{...action,fast:false}).campaigns[0].history[0].duration).toBe(job.hours+' ч');
  expect(go(before,profile,{...action,total:job.dc-1}).campaigns[0].history[0].changes.every(x=>x.quantity<0)).toBe(true);
  restore(after);proof.projects.push({name:job.name,history:op.summary,changes:op.changes});
 }
});

test('Мастер трофеев · от базовой разделки до консервации одной партии, без размножения или переноса срока',()=>{
 const harvest=(state:WorkspaceState,id:string)=>recordKibblesHarvest(state,'x',id,'kibbles-basic','Разделка','10 минут',now,[{id:trophyMaterial,name:'Обычное мясо',quantity:2}]);
 const before=harvest(ws(),'harvest');
 const fresh=trophyBatch(before.campaigns[0])!;
 expect(fresh).toBeDefined();
 const commit=(state=before,who=approval(p),id='preserve')=>preserveTrophy(state,'x',id,fresh.subjectId,who,now);
 expect(()=>commit(before,{...approval(p),approved:false})).toThrow();
 expect(()=>commit(before,approval({...p,held:[]}))).toThrow();
 expect(()=>commit(before,approval({...p,enabled:false}))).toThrow();
 expect(trophyBatch(harvest(before,'more').campaigns[0])).toBeUndefined();
 expect(trophyBatch(ws([line(trophyMaterial,2)]).campaigns[0])).toBeUndefined();
 const after=commit(),c=after.campaigns[0];
 expect(c.history[0].summary).toContain(trophyValue);
 proof.trophy.push({origin:fresh.origin,history:c.history[0].summary,quantity:c.entries[0].quantity});
 expect(c.entries[0].note).toContain('24 → 36 ч');
 expect(c.entries[0].quantity).toBe(2);
 expect(c.history[0].changes).toEqual([]);
 expect(commit(after)).toBe(after);
 expect(()=>commit(after,approval(p),'again')).toThrow();
 const mixed=harvest(after,'more').campaigns[0];
 expect(mixed.entries[0].note).not.toContain('36 ч');
 expect(trophyBatch(mixed)).toBeUndefined();
 restore(after);
});

test('Полевой повар · все партии с известным сроком и подслащённый вариант. Состав и проверка остаются полными',()=>{
 expect(dishes).toHaveLength(7);
 expect(rows.filter(r=>recipeSpecialties(r).includes(trades[9])).map(r=>r.id).sort()).toEqual(dishes.map(d=>'dish:'+d.id).sort());
 for(const dish of kMeals){
  if(!dish.output){expect(()=>packedLife(dish.output,approval(p))).toThrow();continue}
  for(const sweet of dish.id==='sticks'?[false,true]:[false]){
   const {slots,dc}=kPlan(dish,[],sweet);
   const before=ws(slots.map(s=>line(s.ids[0],s.qty)));
   const a={dishId:dish.id,sweet,chosen:slots.map(s=>s.ids[0]),mode:'majority' as const,totals:Array(dish.checks).fill(dc),heat:true,verified:true,preserve:approval(p)};
   const go=(state=before,attempt=a)=>confirmMeal(state,'x','meal',attempt,now);
   const preview=previewMeal(before.campaigns[0],a);
   for(const preserve of [{...a.preserve,held:[]},{...a.preserve,enabled:false},{...a.preserve,approved:false}])expect(()=>go(before,{...a,preserve})).toThrow();
   expect(()=>go(before,{...a,totals:[]})).toThrow();
   const after=go(),op=after.campaigns[0].history[0];
   expect(op.changes).toEqual(preview.changes);
   expect(op.duration).toBe(dish.hours+' ч');
   expect(op.summary).toContain(preview.life!);
   expect(after.campaigns[0].entries).toEqual([preview.result]);
   expect(go(after)).toBe(after);
   expect(go(before,{...a,totals:a.totals.map(()=>0)}).campaigns[0].entries).toEqual([]);
   expect(previewMeal(before.campaigns[0],{...a,preserve:undefined}).life).toBeUndefined();
   restore(after);proof.dishes.push({dish:dish.name,sweet,history:op.summary,changes:op.changes});
  }
 }
});

test('Все совмещённые зелья · калькулятор, переход, цена, полная проверка, платёж, история и перенос',()=>{
 expect(potions.length).toBeGreaterThan(0);
 for(const r of potions)for(const variant of r.referenceVariants!){
  const quote=combinedPotionEstimate(r,variant,p.known,p.enabled);
  if(!variant.potionWork||variant.status!=='supported'){expect(quote).toBeUndefined();continue}
  expect(quote).toBeDefined();
  const recipe=recipes.get(r.id)!,key=variant.catalogChoice!;
  const selected=workshopSelection(recipe,materials,key)!;
  expect(selected?.forge).toBe(true);
  const base=helianaCatalogForgingBase(recipe)!;
  expect(base.materialsGp).toBe(quote!.materialsGp);
  const rawId='heliana:refined:steel-ingots';
  const units=Math.round(quote!.ordinaryCost*100);
  const parts=variant.ingredients.map(i=>heliana(i.id!,i.quantity!));
  const before=ws([...parts,heliana(rawId,units+2)]);
  const forge={artisan:approval(p),tool:'alchemist' as const,manufacturingTotal:base.dc,materialId:rawId,cpPerUnit:1,units};
  const action={baseInstanceId:'',variantIndex:selected.index,optionalAttunementTime:selected.time,hoursWorked:quote!.hours,checkTotal:30,consumableForging:forge,
    confirmedRecommendedMetatag:true,confirmOptionalMetatag:true};
  const go=(state=before,attempt=action)=>confirmHelianaCatalogEnchantment(state,'x','potion',recipe,materials,attempt,now);
  expect(()=>go(before,{...action,hoursWorked:quote!.hours-0.1})).toThrow();
  for(const amount of [0,-1,units-1,units+1])expect(()=>go(before,{...action,consumableForging:{...forge,units:amount}})).toThrow();
  for(const artisan of [{...forge.artisan,enabled:false},{...forge.artisan,approved:false},{...forge.artisan,held:[]}])expect(()=>go(before,{...action,consumableForging:{...forge,artisan}})).toThrow();
  expect(before.campaigns[0].history).toHaveLength(0);
  const after=go(),c=after.campaigns[0],op=c.history[0];
  expect(op.summary).toContain(benefitSummary(base.materialsGp,quote!.ordinaryCost,'зм'));
  expect(op.outcome).toBe('success');
  expect(op.changes.find(l=>l.materialId===rawId)?.quantity).toBe(-units);
  expect(c.entries.find(l=>l.materialId===rawId)?.quantity).toBe(2);
  expect(c.entries.some(l=>l.materialId==='heliana:enchanted:'+recipe.id)).toBe(true);
  for(const part of parts)expect(op.changes.find(l=>l.materialId===part.materialId)?.quantity).toBe(-part.quantity);
  expect(go(after)).toBe(after);
  restore(after);proof.potionVariants.push({id:r.id,variant:variant.id,name:r.name,quote,history:op.summary,changes:op.changes});
 }
 const id='potion-of-healing',plan='plan';
 const ticket=()=>requestDiscount(p,id,plan,1);
 const first=ticket();
 expect(takeDiscount(first,p,id,1,plan)).toBe(true);
 expect(takeDiscount(first,p,id,1,plan)).toBe(false);
 expect(takeDiscount(ticket(),p,id,2,plan)).toBe(false);
 expect(takeDiscount(ticket(),{...p,id:'other'},id,1,plan)).toBe(false);
 expect(takeDiscount(ticket(),p,id,1,'other')).toBe(false);
 expect(takeDiscount(ticket(),p,'other',1,plan)).toBe(false);
 expect(potionPrice(2,'potion',approval(p),'herbalism')).toBe(1.8);
 expect(()=>potionPrice(2,'potion',approval(p),'smith')).toThrow();
});

test('Уровни 1–20, двойное владение, компетентность, 13 предысторий и все варианты выбора ремесла',()=>{
 for(let level=1;level<=20;level++){
  const pb=level<5?2:level<9?3:level<13?4:level<17?5:6;
  const profile={...p,level,mods:{Мудрость:3},skills:['Выживание']};
  expect(proficiency(profile)).toBe(pb);
  expect(checkBonus(profile,'Мудрость','Выживание','cook')).toEqual({bonus:3+pb,multiplier:1,dual:true});
  expect(checkBonus({...profile,expert:['Выживание','cook']},'Мудрость','Выживание','cook').bonus).toBe(3+2*pb);
  expect(checkBonus({...profile,expert:['cook'],held:[]},'Мудрость','Выживание','cook').bonus).toBe(3+pb);
  expect(checkBonus({...profile,known:[]},'Мудрость',undefined,'cook').bonus).toBe(3);
 }
 expect(backgrounds.length).toBe(13);
 expect(artisanTools.length).toBe(17);
 for(const bg of backgrounds){
  const trained=training[bg.name].slice(0,2);
  expect(new Set(trained).size).toBe(2);
  expect(trained.every(s=>skills.includes(s))).toBe(true);
  for(const k of all){
   const valid=bg.artisan&&artisanTools.includes(k);
   const known=backgroundTools(bg,k);
   expect(known).toEqual(valid?[...bg.fixed,k]:bg.fixed);
   const original={...blank('p'),background:bg.name,backgroundTool:k,known,skills:trained};
   const imported=parseDirectory(JSON.stringify({version:1,active:'p',profiles:[original]})).profiles[0];
   expect(imported.backgroundTool).toBe(valid?k:undefined);
   expect(imported.known).toEqual(known);
   expect(imported.skills).toEqual(trained);
   expect(imported.held).toEqual([]);
  }
 }
});

test('Все 15 стартовых знаний · включение, ручное решение, потеря владения, отключение, предел три',()=>{
 expect(starters).toHaveLength(15);
 expect(new Set(starters.map(recipeKey)).size).toBe(15);
 for(const r of starters){
  const profile={...blank('x'),enabled:true,known:[starterTool(r)!],starters:[r.id]};
  expect(knownLevel(profile,r)).toBe('Базовые знания');
  expect(knownLevel({...profile,enabled:false},r)).toBe('Не изучен');
  expect(knownLevel({...profile,known:[]},r)).toBe('Не изучен');
  expect(knownLevel({...profile,recipes:{[recipeKey(r)]:'Нужен наставник'}},r)).toBe('Нужен наставник');
  expect(starterTool({...r,blocked:true})).toBeUndefined();
  expect(profile.held).toEqual([]);
 }
 const imported=parseDirectory(JSON.stringify({version:1,active:p.id,profiles:[{...p,starters:starters.map(r=>r.id)}]}));
 expect(imported.profiles[0].starters).toHaveLength(balance.starters);
});

test('Хранилище браузера · загрузка двух профилей, ручные правки, импорт, повторная загрузка и пустой справочник',async()=>{
 const key='m4c9:artisans:1',items=new Map<string,string>();
 vi.stubGlobal('localStorage',{getItem:(k:string)=>items.get(k)??null,setItem:(k:string,v:string)=>items.set(k,v)});
 const reload=async()=>{vi.resetModules();return import('../src/player/artisans')};
 try{
  expect((await reload()).readSettings()).toMatchObject({known:[],enabled:false});
  const first={...p,background:'Народный герой',backgroundTool:'cook',expert:['cook','Магия'],skills:['Магия'],notes:'Повар'};
  const other=blank('b');
  items.set(key,JSON.stringify({version:1,active:p.id,profiles:[first,other]}));
  const store=await reload();
  expect(store.readSettings().backgroundTool).toBe('cook');
  store.change({...store.readSettings(),known:['smith'],skills:[]});
  const book=parseDirectory(items.get(key)!);
  expect(book.profiles[0].expert).toEqual([]);
  expect(book.profiles[0].held).toEqual(all);
  expect((await reload()).readSettings()).toEqual(book.profiles[0]);
  items.set(key,JSON.stringify({...book,active:other.id}));
  const second=await reload();
  expect(second.readSettings().id).toBe(other.id);
  second.change(first);
  expect(second.readSettings().known).toEqual([]);
  expect(second.readSettings().enabled).toBe(false);
  expect(parseDirectory(items.get(key)!).profiles[0].notes).toBe('Повар');
 }finally{vi.unstubAllGlobals();vi.resetModules()}
});

test('Выгрузка матрицы отделяет прямые применения от карточек с ручной подготовкой',async()=>{
 const reported=trades.map((t,i)=>{
  const candidates=i===9?[]:rows.filter(r=>recipeSpecialties(r).includes(t));
  const jobsForTrade=jobs.filter(j=>j.trade===i);
  return {index:i,name:t.name,required:t.needs.map(k=>tools[k]).concat(t.transport?['освоенный вид транспорта']:[]),
   held:practiceTools(i).map(k=>tools[k]),scope:t.scope,task:practice[i].title,safeguard:practice[i].safeguard,benefits:t.benefits,
   home:jobsForTrade.map(j=>({name:j.name,held:requiredTools(j).map(k=>tools[k])})),
   direct:i===1?potions.map(r=>({name:r.name,id:r.id})):i===9?dishes.map(d=>({name:d.name,id:d.id})):[],
   manual:candidates.map(r=>({source:r.source,id:r.id,name:r.name,section:r.section}))};
 });
 expect(reported).toHaveLength(14);
 expect(reported.every(r=>new Set(r.direct.map(d=>d.id)).size===r.direct.length)).toBe(true);
 if(process.env.M4C9_ARTISAN_AUDIT){
  const report={trades:reported,proof,backgrounds:backgrounds.map(b=>({...b,skills:training[b.name].slice(0,2)})),artisanTools,tools,
   starters:starters.map(r=>({id:r.id,name:r.name,tool:tools[starterTool(r)!]}))};
  await (await import('node:fs/promises')).writeFile(process.env.M4C9_ARTISAN_AUDIT,JSON.stringify(report,null,2));
 }
});
