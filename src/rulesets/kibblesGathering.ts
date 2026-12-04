import recipes from '../publicData/kibbles.json';

const materials = Object.fromEntries(recipes.flatMap(recipe=>recipe.ingredients.map(part=>[part.name,part.materialId])));
const names = {
  h:'Обычный лечебный реагент', p:'Обычный ядовитый реагент', r:'Обычный реактивный реагент',
  H:'Необычный лечебный реагент', P:'Необычный ядовитый реагент', R:'Необычный реактивный реагент',
  n:'Обычная первобытная эссенция', a:'Обычная мистическая эссенция', d:'Обычная божественная эссенция',
  N:'Необычная первобытная эссенция', A:'Необычная мистическая эссенция', D:'Необычная божественная эссенция',
  x:'Редкая первобытная эссенция', y:'Редкая мистическая эссенция', z:'Редкая божественная эссенция',
};

type Row = readonly [max:number, cells:string];
// Columns follow biomes in each group. A digit denotes one quantity die.
const regions = [
  {dc:10,biomes:['Лес','Пустыня','Луг','Болото','Горы'],rows:[
    [10,'- - - - -'],[20,'h - - p -'],[40,'h r h p r'],[50,'p h r h h'],[60,'r p p r p'],
    [70,'p4 r2 p2 p4 h2'],[80,'h4 r2 h2 r4 r2'],[90,'H R H P R'],[95,'P P R R h'],[100,'n a d n n'],
  ]},
  {dc:12,biomes:['Пещеры','Подземье','Джунгли','Побережье','Арктика (тундра)'],rows:[
    [10,'- - - - -'],[30,'r p h h r'],[50,'p r p p h'],[60,'r4 p4 h4 h4 r4'],
    [70,'R P H R H'],[80,'H H R R R'],[90,'d a n n n'],[95,'P P R R R'],[100,'D A N N N'],
  ]},
  {dc:14,biomes:['Страна Фей','Царство Теней','Стихийный план','Нижний план','Верхний план','Внешний план'],rows:[
    [20,'h p r p h r'],[40,'r r h r r r'],[60,'h4 p4 r4 p4 h4 r4'],[80,'H P R R H R'],[99,'N A N A D A'],[100,'x y x y z y'],
  ]},
] satisfies {dc:number;biomes:string[];rows:Row[]}[];

export const kibblesBiomes=regions.flatMap(region=>region.biomes);
export function kibblesReagentFind(biome:string,roll:number) {
  const region=regions.find(group=>group.biomes.includes(biome));
  if(!region||!Number.isInteger(roll)||roll<1||roll>100) return undefined;
  const cell=region.rows.find(([max])=>roll<=max)?.[1].split(' ')[region.biomes.indexOf(biome)];
  if(!cell||cell==='-') return {dc:null,drop:null};
  const name=names[cell[0] as keyof typeof names];
  return {dc:region.dc,drop:{id:materials[name],name,die:Number(cell.slice(1))||1}};
}
export function kibblesReagentSources(id:string) {
  return regions.flatMap(region=>region.biomes.flatMap((biome,index)=>region.rows.flatMap(([max,cells],row)=>{
    const name=names[cells.split(' ')[index][0] as keyof typeof names];
    return name&&materials[name]===id?[{biome,dc:region.dc,min:(region.rows[row-1]?.[0]??0)+1,max}]:[];
  })));
}

const stockNames = {
  wood:['Дрова','firewood'], branch:['Обычная ветвь','common-branch'], scale:['Чешуя','scales'],
  scrap:['Обрезки древесины','wood-scraps'], feather:['Оперение','feathers'], fine:['Качественная ветвь','fine-branch'],
  shell:['Средний панцирь','medium-shell'], bigshell:['Большой панцирь','large-shell'],
  supply:['Припасы','common-supplies'], usupply:['Необычные припасы','uncommon-supplies'], rsupply:['Редкие припасы','rare-supplies'],
  adam:['Адамантитовая руда','adamantine-ore'], mith:['Мифриловая руда','mithral-ore'], ice:['Ледяная руда','ice-ore'],
  ubranch:['Необычная ветвь','uncommon-branch'], hide:['Шкура','hide'],
  worn:['Изношенный поддоспешник','worn-padded-armor'], parts:['Детали','parts'],
  shaft:['Древко низкого качества','low-quality-shaft'], rusty:['Слегка заржавевшие качественные детали','rusty-fancy-parts'],
  food:['Обычные свежие ингредиенты','fresh-ingredients'], water:['Запасы пресной воды','fresh-water'],
} as const;
export const kibblesWildMaterials=Object.values(stockNames).map(([name,key])=>({id:materials[name]??'kibbles-'+key,name}));
type ExpeditionKind = 'reagents'|'materials'|'hunting';
export const expeditionKinds:Record<ExpeditionKind,string>={reagents:'Сбор реагентов',materials:'Поиск материалов',hunting:'Охота на дичь'};
export type {ExpeditionKind};
const ordinaryBiomes=kibblesBiomes.slice(0,10);
export function expeditionBiomes(kind:ExpeditionKind) { return kind==='reagents'?kibblesBiomes:ordinaryBiomes; }

const materialTables:readonly Row[][]=[
  [[20,'wood:4:10 - wood:4 wood:4 wood:4'],[40,'branch:12 scale:12 scrap:12 scrap:12 feather:12'],
   [60,'fine:4 shell:4 usupply fine:4 adam'],[80,'ubranch bigshell hide:4 supply mith'],
   [95,'ubranch:2 rsupply rsupply ubranch ubranch'],[100,'n a d n n']],
  [[10,'- - wood:4 - -'],[20,'worn parts branch:4 shaft scrap'],[40,'scale:12 supply:4 supply:4 shell wood'],
   [60,'adam mith usupply rsupply supply'],[79,'bigshell ubranch ubranch branch:4 usupply'],
   [80,'? ? ? ? ?'],[95,'mith:4 bigshell ubranch rusty ice:4'],[100,'n a n n n']],
];
const huntingTables:readonly Row[][]=[
  [[30,'food - food - -'],[60,'food:4 food food:4 supply supply'],
   [90,'food:4,hide supply food:4,hide food:4 supply:4'],[100,'food:8,hide:4 food:6,bigshell food:8,hide:4 food:4 food:6,bigshell']],
  [[30,'food supply food food -'],[60,'food:4 food food:4 food:4 food'],
   [90,'hide:4 hide:4 water food:8,supply food:4,hide'],[100,'food:6,hide:4 food:6,hide:4 food:4,rsupply food:6,shell food:6,hide:4']],
];
export type ExpeditionDrop={id:string;name:string;die:number;multiplier:number};
export function expeditionFind(kind:ExpeditionKind,biome:string,roll:number):
  {dc:number|null;drops:ExpeditionDrop[];issue?:string}|undefined {
  if(kind==='reagents'){
    const result=kibblesReagentFind(biome,roll);
    if(!result) return;
    return {dc:result.dc,drops:result.drop?[{...result.drop,multiplier:1}]:[]};
  }
  const index=ordinaryBiomes.indexOf(biome);
  if(index<0||!Number.isInteger(roll)||roll<1||roll>100) return;
  const rows=(kind==='materials'?materialTables:huntingTables)[Math.floor(index/5)];
  const cell=rows.find(([max])=>roll<=max)![1].split(' ')[index%5];
  if(cell==='?') return {dc:null,drops:[],issue:'В таблице поиска материалов бросок 80 указан в двух строках. Уточните результат у мастера.'};
  if(cell==='-') return {dc:null,drops:[]};
  return {dc:index<5?10:12,drops:cell.split(',').map(token=>{
    const [key,die='1',multiplier='1']=token.split(':');
    const stock=stockNames[key as keyof typeof stockNames];
    const name=stock?.[0]??names[key as keyof typeof names];
    return {id:materials[name]??'kibbles-'+stock[1],name,die:Number(die),multiplier:Number(multiplier)};
  })};
}

export function kibblesWildSources(id:string) {
  return (['materials','hunting'] as const).flatMap(kind=>ordinaryBiomes.flatMap((biome,index)=>{
    const rows=(kind==='materials'?materialTables:huntingTables)[Math.floor(index/5)];
    return rows.flatMap(([max],i)=>expeditionFind(kind,biome,max)?.drops.some(drop=>drop.id===id)
      ?[{kind,biome,min:(rows[i-1]?.[0]??0)+1,max,dc:index<5?10:12}]:[]);
  }));
}

export function expeditionTargets(kind:ExpeditionKind,biome:string) {
  const targets=new Map<string,{id:string;name:string;dc:number}>();
  for(let roll=1;roll<=100;roll++) {
    const result=expeditionFind(kind,biome,roll);
    if(!result || result.dc===null) continue;
    for(const drop of result.drops) if(!drop.name.toLowerCase().includes('эссенция')) {
      targets.set(drop.id,{id:drop.id,name:drop.name,dc:result.dc});
    }
  }
  return [...targets.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'));
}

// Kibbles PDF 15 and 24: one check at DC 8, quantity 1d12, chosen ubiquitous resource.
export const ubiquitousMaterials = [
  stockNames.wood, ['Металлический лом','metal-scraps'], stockNames.scrap,
  ['Обрезки кожи','leather-scraps'], ['Обрезки шкур','hide-scraps'], stockNames.feather,
  stockNames.supply, ['Пряжка','buckle'], ['Серебряный лом','silver-scraps'], ['Струна','string'],
].map(([name,key])=>({id:materials[name]??'kibbles-'+key,name}));

export function ubiquitousFind(id:string) {
  const material=ubiquitousMaterials.find(row=>row.id===id);
  return material ? {dc:8,drops:[{...material,die:12,multiplier:1}],issue:undefined} : undefined;
}
