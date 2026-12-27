import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {parseLine,quantityOf,materialIndex,materialLine,finderIndex,combineStock}=await import('../src/player/finder');
const {loadPlayerCatalog}=await import('../src/player/catalog');
const {records,errors}=await loadPlayerCatalog();
const lookup=materialIndex(records);
test('Список с разными форматами количества и дробями',()=>{
 for(const raw of ['2 хитина','хитина ×2','хитина: 2 шт.','2x хитина'])expect(parseLine(raw)).toMatchObject({name:'хитина',amount:'2'});
 expect(quantityOf(parseLine('⅓ раковины').amount)).toBe(1/3);
 expect(parseLine('Глаз × 3 флакона [Хамунд · том 1 · Аболет]')).toMatchObject({name:'Глаз',unit:'флакона',amount:'3',origin:'Хамунд · том 1 · Аболет'});
 expect(quantityOf('1/0')).toBeUndefined();
 expect(quantityOf('0')).toBeUndefined();
});
test('Поиск и подбор по всем источникам',()=>{
 expect(errors).toEqual([]);
 const materials=records.filter(x=>x.section==='materials');
 const stock=materials.flatMap(m=>materialLine(m,100)??[]);
 const all=finderIndex(records)(stock);
 const recipes=records.filter(x=>x.section==='recipes');
 expect(stock.length).toBe(materials.length);
 expect(all.filter(x=>!x.recipe.blocked).length).toBe(recipes.filter(r=>!r.blocked).length);
 expect(new Set(all.filter(x=>x.row).map(x=>x.recipe.source)).size).toBe(5);
 expect(all.some(x=>x.recipe.blocked&&x.row)).toBe(false);
 for(const m of materials.slice(0,50))expect(lookup(m.name).some(x=>x.exact&&x.row.id===m.id)).toBe(true);
 const first=stock[0];
 expect(combineStock([first,first,{...first,unit:'иная'}]).map(l=>l.quantity)).toEqual([200,100]);
 expect(first.quantity).toBe(100);
});

test('Межкнижная подсказка не меняет строгий запас',async()=>{
 const {substitutionIndex}=await import('../src/player/finderCompatibility');
 const stock=records.filter(m=>m.section==='materials').flatMap(m=>materialLine(m,1)??[]);
 const options=substitutionIndex(records)(stock);
 console.log('Связи и кандидаты',options.length,options.filter(x=>!x.reason).length);
 expect(options.length).toBeGreaterThan(0);
 expect(options.every(x=>x.original.source.startsWith('hamund-')&&x.target.source==='heliana-en-v2')).toBe(true);
 expect(stock.every(x=>x.quantity===1)).toBe(true);
});
test('Подсчёт всех активных рецептов, включая специальные варианты',()=>{
 const all=finderIndex(records)(records.filter(r=>r.section==='materials').flatMap(m=>materialLine(m,100)??[]));
 expect(all.filter(x=>!x.recipe.blocked&&!x.row).map(x=>x.recipe.id)).toEqual([]);
 const frost=all.find(x=>x.recipe.id==='frost-brand')!;
 expect(frost.row?.missing.some(i=>i.id==='heliana:dragon:breath-sac')).toBe(true);
 const sac=materialLine(records.find(m=>m.id==='heliana:dragon:breath-sac'&&m.section==='materials')!,1)!;
 sac.instance={id:'frost',charges:0,helianaBreathSac:{creature:'Белый дракон',coldProtection:'immune',fireProtection:'unknown'}};
 const result=finderIndex(records)([sac]);
 expect(result.find(x=>x.recipe.id==='frost-brand')?.row?.hasStock).toBe(true);
 expect(result.find(x=>x.recipe.id==='necklace-of-fireballs')?.row?.hasStock).toBe(false);
 expect(all.find(x=>x.recipe.id.startsWith('prayer-bead-'))?.row?.lines.some(i=>i.amount===3)).toBe(true);
});
test('После импорта кампании та же добыча повторно не прибавляется',async()=>{
 const {finderBasket}=await import('../src/player/finderBasket');
 const gain=materialLine(records.find(r=>r.section==='materials'&&r.source==='kibbles-ru')!,2)!;
 const op={id:'test',campaignId:'c',kind:'harvest',outcome:'success',summary:'Сбор',subjectId:'kibbles-basic',timestamp:new Date().toISOString(),changes:[gain]} as const;
 const operation={...op,changes:[gain]};
 finderBasket.fromCampaign({id:'c',name:'Тест',history:[operation],entries:[gain]});
 finderBasket.add(operation,gain.sourceBookId);
 expect(finderBasket.read()[0].quantity).toBe(2);
 finderBasket.update([]);
});
test('Полный каталог для приёмки, в том числе смешанный список из пяти источников',async()=>{
 const materials=records.filter(r=>r.section==='materials');
 const recipes=records.filter(r=>r.section==='recipes');
 const stock=materials.flatMap(m=>materialLine(m,100)??[]);
 const index=finderIndex(records);
 const all=index(stock);
 const sample:string[]=[];
 for(const source of new Set(stock.map(x=>x.sourceBookId))){
  const names=materials.filter(x=>x.source===source&&x.name.length<65&&lookup(x.name).filter(option=>option.exact).length===1&&
    parseLine('2 '+x.name).name===x.name&&recipes.some(r=>!r.blocked&&r.ingredients?.some(i=>i.id===x.id))).slice(0,8);
  expect(names.length).toBe(8);
  sample.push(...names.map(x=>'2 '+x.name));
 }
 expect(new Set(sample).size).toBe(40);
 const ambiguous=materials.find(m=>lookup(m.name).filter(option=>option.exact).length>1);
 const missing=recipes.flatMap(r=>r.ingredients?.filter(i=>!materials.some(m=>m.id===i.id)).map(i=>[r.id,i.id])??[]);
 expect(missing).toEqual([]);
 const audit=recipes.map(r=>({id:r.id,source:r.source,status:r.blocked?'blocked':all.find(x=>x.recipe.id===r.id)?.row?'calculated':'missing'}));
 expect(audit.filter(x=>x.status==='missing')).toEqual([]);
 if(process.env.M4C9_FINDER_REPORT){
  const {writeFile}=await import('node:fs/promises');
  await writeFile(process.env.M4C9_FINDER_REPORT,JSON.stringify({sample,ambiguous:ambiguous?.name,missing,audit}));
 }
},30000);
test('Имена материалов сохраняют происхождение во всех 2247 записях',async()=>{
 const {distinguish,display,baseName}=await import('../src/player/displayNames');
 const rows=records.map(r=>({...r}));
 distinguish(rows);
 const materials=rows.filter(r=>r.section==='materials');
 expect(materials).toHaveLength(2247);
 const membrane=materials.filter(m=>m.name.toLowerCase()==='мембрана');

 expect(membrane.length).toBeGreaterThanOrEqual(4);
 expect(new Set(membrane.map(display)).size).toBe(membrane.length);
 const labels=new Map<string,string[]>();
 for(const r of materials){
  const key=[r.source,display(r),r.unit].join('|');
  labels.set(key,[...labels.get(key)??[],r.id]);
 }
 const dup=[...labels].filter(([,ids])=>ids.length>1);
 expect(dup).toEqual([]);
 const search=materialIndex(rows);
 for(const m of membrane){
  const parsed=parseLine(display(m)+' × 2 '+m.unit+' [Хелиана]');
  expect(search(parsed.name).filter(x=>x.exact).map(x=>x.row.id)).toEqual([m.id]);
 }
 const bases=rows.filter(r=>r.section==='recipes'&&r.enchantmentStock&&!r.blocked);
 expect(bases.some(b=>baseName(b).includes('щит'))).toBe(true);
 const withShield=finderIndex(rows)([{materialId:'heliana:base:mundane-shield',ruleSetId:'heliana',sourceBookId:'heliana-en-v2',unit:'шт.',quantity:1,instance:{id:'shield',charges:0}}]);
 expect(withShield.length).toBeGreaterThan(0);
 expect(withShield.every(x=>x.recipe.kind==='armour (shield)')).toBe(true);
});

test('Выдача игроку возвращает исходные материалы всех книг и свойства дыхательного мешка',async()=>{
 const {lootRow,recognizeLoot,pastedLine}=await import('../src/player/lootText');
 const {loadUnifiedCatalog,playerSourceName}=await import('../src/player/catalog');
 const {records:rows}=await loadUnifiedCatalog();
 const search=materialIndex(rows);
 const materials=rows.filter(m=>m.section==='materials');
 expect(materials.length).toBe(2247);
 const failures=[];
 for(const m of materials){
  const line=materialLine(m,1);
  if(!line){failures.push(m.id);continue}
  const sac=m.id==='heliana:dragon:breath-sac';
  if(sac)line.instance={id:'sample',charges:0,helianaBreathSac:{creature:'Дракон · красный',fireProtection:'immune',coldProtection:'resistant'}};
  const text=lootRow(m,line,playerSourceName(m.source)+' · Дракон · красный').copied;
  const back=pastedLine(recognizeLoot(text,search));
  if(!back||back.materialId!==m.id||back.sourceBookId!==m.source||back.unit!==m.unit||back.quantity!==1)failures.push(text);
  if(sac)expect(back?.instance?.helianaBreathSac).toEqual(line.instance?.helianaBreathSac);
 }
 expect(failures).toEqual([]);
},30000);

test('Разум стаи передаётся как отдельный экземпляр только при наличии числа зарядов',async()=>{
 const {lootRow,recognizeLoot,pastedLine}=await import('../src/player/lootText');
 const {playerSourceName}=await import('../src/player/catalog');
 const m=records.find(r=>r.id==='hamund-v2-cranium-rat-swarm-mind'&&r.section==='materials')!;
 const origin=playerSourceName(m.source)+' · Стая';
 const line=materialLine(m,1)!;
 const recover=(text:string)=>pastedLine(recognizeLoot(text,lookup))!;
 const index=finderIndex(records);
 const held=(l:typeof line)=>index([l]).flatMap(x=>x.row?.lines.filter(i=>i.id===m.id).map(i=>i.held)??[]);
 const bare=lootRow(m,line,origin).copied;
 expect(held(recover(bare))).toContain(0);
 for(const charges of [0,12]){
  const text=lootRow(m,{...line,instance:{id:'old',charges}},origin).copied;
  const back=recover(text);
  expect(back.instance?.charges).toBe(charges);
  expect(back.instance?.id).not.toBe('old');
  expect(held(back)).toEqual(held({...line,instance:{id:'old',charges}}));
  expect(held(back)).toContain(1);
  expect(recover(text.replace(' × 1 ',' × 2 ')).instance).toBeUndefined();
 }
});

test('Смешанный ввод · отдельные обычные основы, неоднозначность и единицы измерения',async()=>{
 const {finderBases,finderDraftIndex,draftLines,baseInstances}=await import('../src/player/finderBases');
 const bases=finderBases(records),draft=finderDraftIndex(records,bases);
 const breastplate='heliana:base:steel-breastplate';
 const lines=draftLines(draft.parse('2 Кираса'),bases);
 expect(lines).toHaveLength(2);
 expect(lines[0]).toMatchObject({materialId:breastplate,quantity:1,sourceBookId:'heliana-en-v2',unit:'шт.'});
 expect(lines[0].instance!.id).not.toBe(lines[1].instance!.id);
 expect(baseInstances(bases.get(breastplate),1.5)).toEqual([]);
 expect(draftLines(draft.parse('0 Кираса'),bases)).toEqual([]);
 expect(draftLines(draft.parse('10000000 Кираса'),bases)).toEqual([]);
 expect(draftLines(draft.parse('Кираса × 3 флакона'),bases)).toEqual([]);
 expect(draftLines(draft.parse('Кираса × 1 шт. [Кибблз]'),bases)).toEqual([]);
 expect(draftLines(draft.parse('Грубая эссенция × 3'),bases)).toMatchObject([{quantity:3,materialId:'heliana:essence:robust'}]);
 const shared=draft.parse('Немагическая основа зелья');
 expect(shared.choice).toBeUndefined();
 expect(draftLines(shared,bases)).toEqual([]);
 expect(draft.lookup(shared.name).filter(m=>m.exact).length).toBeGreaterThan(1);
 for(const base of bases.values()){
  const options=draft.lookup(base.name).filter(m=>m.exact);
  expect(options.some(x=>x.row.id===base.id),base.name).toBe(true);
  if(options.length===1)expect(draftLines(draft.parse(base.name),bases)[0]?.materialId,base.name).toBe(base.id);
 }
});
test('Список игрока · разговорный тип и неизвестная сила эссенции требуют подтверждения',async()=>{
 const {loadUnifiedCatalog}=await import('../src/player/catalog');
 const {finderDraftIndex,finderBases,draftLines}=await import('../src/player/finderBases');
 const {records:rows}=await loadUnifiedCatalog();
 const bases=finderBases(rows), draft=finderDraftIndex(rows,bases);
 const [eye,poison,reactive,essence,chitin]=['1 глаз аболета','2 ядовитых реагента','3 реактивных реагента','1 крепкая эссенция','2 хитина чудовища'].map(draft.parse);
 expect(eye.choice?.id).toBe('hamund-v1-aboleth-eye');
 for(const d of [poison,reactive,essence,chitin]){
  expect(draftLines(d,bases)).toEqual([]);
  expect(draft.lookup(d.name).length).toBeGreaterThan(0);
 }
 expect(draft.lookup(essence.name).every(x=>!x.exact&&x.row.name.includes('эссенция'))).toBe(true);
 const options=draft.lookup(chitin.name);
 expect(options.map(x=>x.row.id)).toEqual(['heliana:monstrosity:chitin']);
 expect(draftLines({...chitin,choice:options[0].row},bases)).toMatchObject([{quantity:2,materialId:'heliana:monstrosity:chitin'}]);
 expect(draft.lookup('хитина неизвестного чудовища')).toEqual([]);
});
