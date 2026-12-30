import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import type {InventoryLine,WorkspaceState} from '../src/types/catalog';
import type {Tool} from '../src/player/trades';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {blank,parseDirectory,checkBonus,chance,rollD20}=await import('../src/player/artisans');
const {tools,trades}=await import('../src/player/trades');
const {packedLife,potionPrice}=await import('../src/player/perks');
const {cookRest,toolGuide}=await import('../src/player/toolGuide');
const {findOdds,localFinds,activities}=await import('../src/player/foraging');
const {kibblesBiomes}=await import('../src/rulesets/kibblesGathering');
const {buildJob,jobParts,jobs}=await import('../src/player/homeJobs');
const {parseWorkspace,exportWorkspace}=await import('../src/storage/workspace');
const {confirmMeal}=await import('../src/player/kitchenOperation');
const {kMeals}=await import('../src/player/kibblesMeals');
const workspace=(entries:InventoryLine[]):WorkspaceState=>({version:1,selectedCampaignId:'x',campaigns:[{id:'x',name:'A',entries,history:[]},{id:'y',name:'B',entries:[],history:[]}]});
const line=(materialId:string,quantity:number)=>({materialId,quantity,unit:'шт',ruleSetId:'kibbles',sourceBookId:'kibbles-ru'});
test('Профили переносятся отдельно от кампаний. Навык и инструмент не удваивают мастерство',()=>{
 const p=blank('a');p.known=['cook'];p.held=['cook'];p.mods.Мудрость=3;p.level=5;p.skills=['Выживание'];
 expect(checkBonus(p,'Мудрость','Выживание','cook')).toMatchObject({bonus:6,dual:true});
 p.expert=['cook'];expect(checkBonus(p,'Мудрость','Выживание','cook').bonus).toBe(9);
 p.held=[];expect(checkBonus(p,'Мудрость','Выживание','cook').bonus).toBe(6);
 const book={active:p.id,profiles:[p,blank('b')],version:1};
 expect(parseDirectory(JSON.stringify(book)).profiles[0].expert).toEqual(['cook']);
 expect(()=>parseDirectory(JSON.stringify({...book,profiles:[p,p]}))).toThrow();
 expect(()=>parseDirectory(JSON.stringify({...book,profiles:[{...p,level:0}]}))).toThrow();
 expect(checkBonus(blank(),'Мудрость').bonus).toBeUndefined()
});
test('Обычные проверки без автоматического провала и успеха',()=>{
 expect(chance(25,4)).toBe(0);expect(chance(10,9)).toBe(100);
 expect(chance(11,0,'advantage')).toBe(75);expect(chance(11,0,'disadvantage')).toBe(25);
 expect(rollD20(3,'disadvantage',()=>0)).toEqual({dice:[1,1],total:4});
});
test('Все наборы и короткий отдых повара',()=>{
 expect(Object.keys(toolGuide).sort()).toEqual(Object.keys(tools).sort());
 for(const [, ,parts,skills,effect,checks] of Object.values(toolGuide))expect(parts&&skills&&effect&&checks).toBeTruthy();
 expect(cookRest([1,0,3,2,4,0])).toBe(10);expect(()=>cookRest(Array(7).fill(1))).toThrow();
});
test('Одна скидка на расходники, книжные ограничения сохраняются',()=>{
 const a={enabled:true,approved:true,known:trades[1].needs,held:trades[1].needs};
 expect(potionPrice(50,'potion',a)).toBe(45);
 expect(potionPrice(50,'potion')).toBe(50);
 expect(potionPrice(.01,'potion',a)).toBe(.01);
 for(const bad of [{...a,enabled:false},{...a,known:[]},{...a,approved:false}])expect(()=>potionPrice(50,'potion',bad)).toThrow();
 expect(()=>potionPrice(50,'scroll',a)).toThrow();
 expect(()=>packedLife(0,{...a,known:trades[9].needs})).toThrow();
});
test('Заготовка выделена в отдельную партию. Повторное нажатие безопасно',()=>{
 const d=kMeals.find(d=>d.id==='sticks')!;
 const ws=workspace(d.parts.map(p=>line(p.ids[0],p.qty)));
 const a={preserve:{enabled:true,approved:true,known:trades[9].needs,held:trades[9].needs},dishId:d.id,sweet:false,chosen:d.parts.map(p=>p.ids[0]),mode:'majority' as const,totals:Array(d.checks).fill(d.dc),heat:true,verified:true};
 const next=confirmMeal(ws,'x','batch',a,'2026-12-01T10:00:00.000Z');
 expect(parseWorkspace(exportWorkspace(next))).toEqual(next);
 expect(next.campaigns[0].entries[0].materialName).toContain('36 ч');
 expect(next.campaigns[0].history[0].summary).toContain('Полевой повар');
 expect(confirmMeal(next,'x','batch',a,'2026-12-01T10:00:00.000Z')).toBe(next);
});
test('Две попытки днём, одна в пути. Вероятности без удвоения пересекающихся находок',()=>{
 const ways=[{from:1,to:50,dc:11}];
 expect(findOdds(ways,0,false)).toEqual({encounter:50,perAttempt:25,daily:43.75});
 expect(findOdds(ways,0,true).daily).toBe(12.5);
 expect(findOdds(ways,undefined,false).daily).toBeUndefined();
 for(const b of kibblesBiomes)for(const m of localFinds(b))for(const k of activities)expect(findOdds(m.ways.filter(v=>v.kind===k),6,false).encounter).toBeLessThanOrEqual(100);
});
test.each(jobs)('Проект $name · флаги, расход, успех, провал и защита истории',job=>{
 const all=Object.keys(tools) as Tool[];
 const p={...blank('a'),known:all,held:all,enabled:true};
 const parts=jobParts(undefined,job);
 expect(parts.every(v=>v.id)).toBe(true);
 const ws=workspace(parts.map(x=>line(x.id!,x.n)));
 const action={key:job.key,approved:true,total:job.dc,fast:true};
 const go=(state=ws,profile=p,attempt=action)=>buildJob(state,'x','op',profile,attempt,'2026-12-01T10:00:00.000Z');
 expect(()=>go(ws,{...p,enabled:false})).toThrow();
 expect(()=>go(ws,{...p,held:[]})).toThrow();
 expect(()=>go(ws,p,{...action,approved:false})).toThrow();
 expect(()=>go(workspace([]))).toThrow();
 if(job.transport)expect(()=>go(ws,{...p,known:all.filter(k=>k!==job.transport)})).toThrow();
 const success=go();expect(parseWorkspace(exportWorkspace(success))).toEqual(success);expect(success.campaigns[0].entries).toHaveLength(1);
 expect(success.campaigns[0].history[0].duration).toEqual((job.hours*80/100)+' ч');
 expect(success.campaigns[1]).toEqual(ws.campaigns[1]);
 expect(go(success)).toBe(success);expect(go(ws,p,{...action,total:job.dc-1}).campaigns[0].entries).toHaveLength(0)
});

test('У каждого ремесла есть отдельный сценарий с допуском мастера и журналом без начисления',async()=>{
 const {practice,practiceQuote,recordPractice}=await import('../src/player/practice');
 expect(practice).toHaveLength(trades.length);
 const p={...blank('two'),enabled:true,known:Object.keys(tools) as Tool[],held:Object.keys(tools) as Tool[]};
 const ws=workspace([]);
 for(const [trade,t] of trades.entries()){
  expect([...practice[trade].choices].sort()).toEqual([...t.benefits].sort());
  for(const choice of t.benefits){
   const w={trade,choice,transport:'land' as const,subject:'Мастерская',original:10,floor:9,approved:true,dc:14,check:14};
   const q=practiceQuote(p,w);
   expect(q.value).toBe(({time:9,cost:9,life:15,advantage:undefined})[choice]);
   const run=(s=ws,work=w)=>recordPractice(s,'x','log',p,work,'2026-12-01T10:00:00.000Z');
   const next=run();
   expect(parseWorkspace(exportWorkspace(next))).toEqual(next);
   expect(run(next)).toBe(next);expect(next.campaigns[0].entries).toEqual([]);
   expect(()=>run(ws,{...w,approved:false})).toThrow();
   expect(()=>practiceQuote({...p,enabled:false},w)).toThrow();
   expect(run(ws,{...w,check:4}).campaigns[0].history[0].outcome).toEqual('failure');
  }
 }
});
test('Стандартные предыстории, отдельные знания повара и маршрут',async()=>{
 const {training,backgrounds}=await import('../src/player/backgrounds');
 const {skills}=await import('../src/player/artisans');
 expect(backgrounds).toHaveLength(13);
 for(const b of backgrounds)expect(training[b.name].slice(0,2).every(s=>skills.includes(s))).toBe(true);
 const {mealNotes}=await import('../src/player/culinaryRecords');
 const {starterTool}=await import('../src/player/trades');
 const cards=mealNotes([]);expect(cards.filter(starterTool).map(r=>r.id).sort()).toEqual(['dish:common','dish:iron']);
 expect(cards.every(r=>r.referenceUrl?.startsWith('/cooking?'))).toBe(true);
});
test('Порядок ПО и точные названия важнее похожих. Заклинание не даёт ложного рецепта',async()=>{
 const {compareChallenge,createCatalogSearch}=await import('../src/encyclopedia/search');
 expect(['?','1/4','1/8','12','2','0','1/2'].sort(compareChallenge)).toEqual(['0','1/8','1/4','1/2','2','12','?']);
 const {records}=await (await import('../src/player/catalog')).loadUnifiedCatalog();
 const search=createCatalogSearch(records);
 expect(search('Зомби')[0].record.id).toBe('hamund-v1-zombie');
 expect(search('Potion of Healing')[0].record.name).toBe('Зелье лечения');
 const {findItemDescription}=await import('../src/encyclopedia/descriptions');
 const item=records.find(r=>r.section==='items'&&findItemDescription(r.id,r.aliases,r.related)?.spells?.length)!;
 const name=findItemDescription(item.id,item.aliases,item.related)!.spells![0].name;
 expect(search(name,{related:false,descriptions:false}).some(x=>x.record.id===item.id)).toBe(true)
});
test('Готовность к работе отличает состав, знания, инструмент и доступ к магии',async()=>{
 const {craftReadiness}=await import('../src/player/artisans');
 const p=blank();
 const ready=(stock='Можно создать',level='Известен',magic=false,blocked=false)=>craftReadiness(p,stock,level,'cook',magic,blocked,1);
 expect(ready()).toBe('Можно создать');
 p.known=['smith'];expect(ready()).toBe('Не хватает владения');
 p.known.push('cook');expect(ready()).toBe('Проверить наличие набора');
 p.held=['cook'];p.knowledge=true;
 expect(ready(undefined,'Не изучен')).toBe('Проверить знание');
 expect(ready(undefined,'Выдаёт мастер')).toBe('Требуется решение мастера');
 expect(ready(undefined,undefined,true)).toBe('Проверить доступ к магии');
 p.magic=true;expect(ready(undefined,undefined,true)).toBe('Можно создать');
 expect(ready('Почти собрано')).toBe('Не хватает одного компонента');
 expect(ready('Возможна замена')).toBe('Возможна замена');
 expect(ready('Возможна замена',undefined,true,true)).toBe('Рецепт временно заблокирован');
});
test('Одна помеха отменяет все преимущества проверки инструмента',async()=>{
 const {checkMode}=await import('../src/player/artisans');
 expect(checkMode(true,true)).toBe('normal');
 expect(checkMode(false,true)).toBe('disadvantage');
 expect(checkMode(true,false)).toBe('advantage');
 expect(checkMode(false,false)).toBe('normal');
});
