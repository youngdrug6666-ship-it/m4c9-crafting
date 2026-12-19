import recipes from '../publicData/kibbles.json';

type Find = {id:string;name:string;die?:number;fixed?:number};
type TreasureRow = readonly [max:number, finds:Find[], coins:string|null, equivalentGp:number|null, issue?:string];
const known = new Map(recipes.flatMap(recipe=>recipe.ingredients.map(part=>[part.name.toLowerCase(),part.materialId] as const)));
function find(name:string, fallback?:string, die?:number):Find {
  const id=known.get(name.toLowerCase()) ?? fallback;
  if(!id) throw new Error('Не задан материал: '+name);
  return {id,name,die};
}
const wood=find('Обрезки древесины','kibbles-wood-scraps',6);
const string=find('Струна','kibbles-string');
const metal=find('Металлический лом','kibbles-metal-scraps',4);
const leather=find('Обрезки кожи','kibbles-leather-scraps',4);
const hide=find('Обрезки шкур','kibbles-hide-scraps');
const parts=find('Детали','kibbles-parts',2);
const fine=find('Качественные детали','kibbles-fancy-parts',4);
const exotic=find('Эзотерические детали','kibbles-esoteric-parts');
const low:TreasureRow[]=[
  [15,[wood,string],'2к4 мм',0.18],
  [30,[metal],'1к4 см',0.6],
  [40,[leather,hide],'1к4 см',0.6],
  [60,[find('Припасы','kibbles-common-supplies')],'1к6 см + 2к4 мм',1.5],
  [70,[parts],'1к6 зм + 2к4 см',6.5],
  [75,[find('Необычные припасы','kibbles-uncommon-supplies')],'1 зм + 1к10 см',10],
  [80,[find('Обычный ядовитый реагент')],'2к4 см',15.5],
  [85,[find('Обычный лечебный реагент')],'2к4 см',15],
  [90,[find('Обычный реактивный реагент')],'2к4 см',15],
  [94,[find('Обычные магические чернила','kibbles-common-magic-ink')],'1к6 зм + 1к10 см',18.5],
  [96,[find('Обычная божественная эссенция')],'1к6 см + 1к10 мм',46],
  [98,[find('Обычная первобытная эссенция')],'1к6 см + 1к10 мм',46],
  [100,[find('Обычная мистическая эссенция')],'1к6 см + 1к10 мм',46],
];
const mid:TreasureRow[]=[
  [30,[fine],'1к10 зм + 1к10 см',36.6],
  [40,[{...parts,die:10},{...leather,die:20},{...metal,die:20}],'1 пм + 1к10 зм + 2к10 см',30],
  [50,[find('Необычный ядовитый реагент')],'1к6 × 10 зм',75],
  [60,[find('Необычный лечебный реагент')],'1к6 × 10 зм',75],
  [80,[find('Необычный реактивный реагент')],'1к6 × 10 зм',75],
  [90,[find('Необычные магические чернила','kibbles-uncommon-magic-ink'),find('Необычный пергамент','kibbles-uncommon-parchment')],'1к6 × 10 зм',125],
  [94,[exotic],'2к6 × 10 зм',170],
  [96,[find('Необычная божественная эссенция')],'1к6 × 10 зм',185],
  [98,[find('Необычная первобытная эссенция')],'1к6 × 10 зм',185],
  [100,[find('Необычная мистическая эссенция')],'1к6 пм',185],
];
const fixed = (part:Find, quantity:number):Find => ({...part,fixed:quantity});
const rareHeal=find('Редкий лечебный реагент');
const rarePoison=find('Редкий ядовитый реагент');
const rareReactive=find('Редкий реактивный реагент');
const rareDivine=find('Редкая божественная эссенция');
const rarePrimal=find('Редкая первобытная эссенция');
const rareArcane=find('Редкая мистическая эссенция');
const veryRareHeal=find('Очень редкий лечебный реагент');
const veryRarePoison=find('Очень редкий ядовитый реагент');
const veryRareReactive=find('Очень редкий реактивный реагент');
const legendaryHeal=find('Легендарный лечебный реагент');
const legendaryPoison=find('Легендарный ядовитый реагент','kibbles-legendary-poisonous-reagent');
const legendaryReactive=find('Легендарный реактивный реагент');

// PDF 21–22. An unspecified result stays unresolved instead of becoming a fabricated drop.
const high:TreasureRow[]=[
  [20,[fixed(find('Мифриловый слиток','kibbles-mithral-ingot'),2),fixed(find('Адамантиновый слиток','kibbles-adamantine-ingot'),2),fixed({...fine,die:undefined},2)],null,300],
  [30,[find('Редкая ветвь','kibbles-rare-branch'),find('Необычная ветвь','kibbles-uncommon-branch'),rarePoison],null,305],
  [40,[fixed(find('Чешуя дракона','kibbles-dragon-scales'),5)],null,null],
  [50,[find('Редкие магические чернила','kibbles-rare-magic-ink'),rareHeal],null,400],
  [60,[rareReactive,fixed(find('Редкие припасы','kibbles-rare-supplies'),2)],null,400],
  [70,[],null,400,'В таблице указаны десять необычных реагентов без уточнения вида. Состав определяет мастер.'],
  [80,[find('Необычная божественная эссенция'),find('Необычная первобытная эссенция')],null,400],
  [90,[rareReactive,rarePoison,rareHeal],null,600],
  [94,[find('Прочная кожа','kibbles-tough-leather')],null,600],
  [96,[rareDivine],null,700],
  [98,[rarePrimal],null,700],
  [100,[rareArcane],null,700],
];
const epic:TreasureRow[]=[
  [15,[find('Очень редкая ветвь','kibbles-very-rare-branch'),find('Очень редкий пергамент','kibbles-very-rare-parchment'),rareArcane],null,3500],
  [30,[veryRareHeal,veryRarePoison,rarePrimal],null,5000],
  [45,[veryRarePoison,veryRareReactive,rareArcane],null,5000],
  [60,[veryRareHeal,veryRareReactive,rareDivine],null,5500],
  [70,[find('Очень редкая божественная эссенция')],null,7000],
  [80,[find('Очень редкая первобытная эссенция')],null,7000],
  [90,[find('Очень редкая мистическая эссенция')],null,7000],
  [94,[],null,null,'В таблице отсутствует результат 91–94. Мастер решает, как обработать бросок.'],
  [96,[legendaryHeal,legendaryPoison],null,10000],
  [98,[legendaryPoison,legendaryReactive],null,10000],
  [100,[legendaryHeal,legendaryReactive],null,10000],
];
const individualTables = {low,mid,high,epic};
export const individualTreasureMaterials = [...new Map(Object.values(individualTables).flatMap(rows=>rows.flatMap(
  ([,drops])=>drops.map(drop=>[drop.id,drop] as const)))).values()];
export function individualTreasure(band:keyof typeof individualTables,roll:number) {
  if(!Number.isInteger(roll)||roll<1||roll>100) return undefined;
  const row=individualTables[band].find(([max])=>roll<=max);
  return row && {drops:row[1],coins:row[2],equivalentGp:row[3],issue:row[4]};
}

export function individualTreasureRanges(band:keyof typeof individualTables){
 const rows=individualTables[band];
 return rows.map(([max,drops,coins,equivalentGp,issue],index)=>({
  min:(rows[index-1]?.[0]??0)+1,max,drops,coins,equivalentGp,issue,
 }));
}

export function individualTreasureSources(materialId:string) {
  return (Object.keys(individualTables) as (keyof typeof individualTables)[]).flatMap(band =>
    individualTables[band].flatMap(([max,drops],index) => drops.some(drop=>drop.id===materialId)
      ? [{band,min:(individualTables[band][index-1]?.[0]??0)+1,max}] : []));
}

const steel=find('Стальной слиток','kibbles-steel-ingot');
const tanned=find('Дублёная кожа','kibbles-tanned-leather');
const rawhide=find('Сыромятная кожа','kibbles-rawhide');
const scales=find('Чешуя','kibbles-scales');
const dragonScales=find('Чешуя дракона','kibbles-dragon-scales');
const tough=find('Прочная кожа','kibbles-tough-leather');
const mithral=find('Мифриловый слиток','kibbles-mithral-ingot');
const adamantine=find('Адамантиновый слиток','kibbles-adamantine-ingot');
const exoticPart=find('Эзотерические детали','kibbles-esoteric-parts');
const finePart=find('Качественные детали','kibbles-fancy-parts');
const uHeal=find('Необычный лечебный реагент');
const uPoison=find('Необычный ядовитый реагент');
const uReactive=find('Необычный реактивный реагент');
const uDivine=find('Необычная божественная эссенция');
const uArcane=find('Необычная мистическая эссенция');
const uPrimal=find('Необычная первобытная эссенция');
const cDivine=find('Обычная божественная эссенция');
const cArcane=find('Обычная мистическая эссенция');
const cPrimal=find('Обычная первобытная эссенция');
const vrDivine=find('Очень редкая божественная эссенция');
const vrArcane=find('Очень редкая мистическая эссенция');
const vrPrimal=find('Очень редкая первобытная эссенция');
const lDivine=find('Легендарная божественная эссенция');
const lArcane=find('Легендарная мистическая эссенция');
const lPrimal=find('Легендарная первобытная эссенция');
const rareBranch=find('Редкая ветвь','kibbles-rare-branch');
const vrBranch=find('Очень редкая ветвь','kibbles-very-rare-branch');
const rareSupplies=find('Редкие припасы','kibbles-rare-supplies');
const vrParchment=find('Очень редкий пергамент','kibbles-very-rare-parchment');
const fireSteel=find('Слиток огненной стали','kibbles-fire-steel-ingot');
const hoard = (max:number, gp:number, ...drops:Find[]):TreasureRow => [max,drops,null,gp];

// PDF 22–23. This is the value replaced in an existing hoard, not an additional coin award.
const hoardTables:Record<keyof typeof individualTables,TreasureRow[]> = {
  low:[
    hoard(25,10,fixed(steel,5)),
    hoard(40,30,fixed(tanned,10)),
    hoard(50,90,fixed(steel,10),fixed(scales,50),fixed(rawhide,10)),
    hoard(60,90,...['лечебный','реактивный','ядовитый'].map(kind=>fixed(find('Обычный '+kind+' реагент'),2))),
    hoard(70,105,mithral,cArcane,cDivine),
    hoard(80,120,find('Необычные магические чернила','kibbles-uncommon-magic-ink'),find('Необычный пергамент','kibbles-uncommon-parchment'),
      find('Большой панцирь'),find('Необычные припасы','kibbles-uncommon-supplies')),
    hoard(90,140,fixed(finePart,2),fixed(mithral,2),rarePoison,rareReactive),
    hoard(99,200,exoticPart,adamantine,rareHeal),
    hoard(100,235,uArcane,cDivine,cPrimal),
  ],
  mid:[
    hoard(25,360,fixed(steel,20),fixed(rawhide,20),fixed(finePart,20),fixed(scales,20),fixed(find('Качественная ветвь','kibbles-fine-branch'),10)),
    hoard(40,480,fixed(uHeal,4),fixed(uPoison,4),fixed(uReactive,4)),
    hoard(50,520,find('Редкие магические чернила','kibbles-rare-magic-ink'),find('Редкий пергамент','kibbles-rare-parchment'),fixed(adamantine,2)),
    hoard(60,560,fixed(finePart,10),fixed(mithral,10),fixed(rareBranch,2)),
    hoard(70,580,fixed(rareSupplies,2),rareBranch,fixed(uDivine,2)),
    hoard(80,600,uArcane,uPrimal,fixed(rareHeal,2),fixed(rareBranch,2),adamantine),
    hoard(90,680,fixed(exoticPart,3),fixed(rareHeal,3),fixed(rarePoison,3),fixed(rareReactive,3)),
    hoard(99,950,tough,uArcane,uDivine,uPrimal),
    hoard(100,1000,rareArcane,uDivine,uPrimal),
  ],
  high:[
    hoard(25,6900,fixed(adamantine,10),fixed(tough,4),fixed(exoticPart,4),fixed(vrBranch,4),fixed(mithral,10)),
    hoard(40,11000,fixed(rareHeal,5),fixed(rarePoison,5),fixed(rareReactive,5),fixed(vrParchment,2),fixed(find('Очень редкие магические чернила','kibbles-very-rare-magic-ink'),2)),
    hoard(50,11300,fixed(tough,5),fixed(dragonScales,20),fixed(rarePrimal,4),fixed(rareDivine,4),fixed(rareReactive,5),fixed(rareHeal,5),fixed(adamantine,5)),
    hoard(60,11400,fixed(exoticPart,15),fixed(rareSupplies,15),vrArcane,fixed(rarePoison,3),fixed(rareHeal,4)),
    hoard(70,12250,fixed(fireSteel,5),vrParchment,fixed(veryRareReactive,2),fixed(veryRarePoison,2)),
    hoard(80,12400,vrDivine,fixed(rareArcane,2),fixed(veryRareHeal,2)),
    hoard(90,12400,vrPrimal,fixed(rareDivine,2),fixed(veryRarePoison,2)),
    hoard(99,12400,vrArcane,fixed(rarePrimal,2),fixed(veryRareReactive,2)),
    hoard(100,21000,vrArcane,vrDivine,vrPrimal),
  ],
  epic:[
    hoard(25,20000,fixed(exoticPart,10),fixed(find('Слиток тёмной стали','kibbles-dark-steel-ingot'),10),fixed(fireSteel,10),
      fixed(find('Слиток ледяной стали','kibbles-ice-steel-ingot'),10),fixed(vrParchment,5),fixed(adamantine,20),fixed(mithral,20)),
    hoard(40,24000,fixed(veryRareHeal,4),fixed(veryRareReactive,4),fixed(veryRarePoison,4)),
    hoard(50,24000,fixed(tough,10),find('Легендарные магические чернила','kibbles-legendary-magic-ink'),find('Легендарный пергамент','kibbles-legendary-parchment'),fixed(veryRareHeal,4)),
    hoard(60,29000,legendaryHeal,legendaryReactive,legendaryPoison,fixed(vrPrimal,2)),
    hoard(70,29000,fixed(rareSupplies,20),fixed(exoticPart,20),fixed(rareReactive,20),fixed(rareHeal,20),fixed(rarePoison,20),fixed(rareDivine,10),fixed(rareArcane,10)),
    hoard(80,49000,lDivine,fixed(vrPrimal,2),fixed(legendaryReactive,2)),
    hoard(90,49000,lPrimal,fixed(vrArcane,2),fixed(legendaryPoison,2)),
    hoard(99,49000,fixed(legendaryHeal,2),lArcane,fixed(vrDivine,2)),
    hoard(100,75000,lArcane,lPrimal,lDivine),
  ],
};

export const hoardMaterials = [...new Map(Object.values(hoardTables).flatMap(rows=>rows.flatMap(
  ([,drops])=>drops.map(drop=>[drop.id,drop] as const)))).values()];

export function hoardTreasure(band:keyof typeof hoardTables,roll:number) {
  if(!Number.isInteger(roll)||roll<1||roll>100) return undefined;
  const row=hoardTables[band].find(([max])=>roll<=max);
  return row && {drops:row[1],coins:row[2],equivalentGp:row[3],issue:row[4]};
}

export function hoardTreasureSources(materialId:string) {
  return (Object.keys(hoardTables) as (keyof typeof hoardTables)[]).flatMap(band =>
    hoardTables[band].flatMap(([max,drops],index) => drops.some(drop=>drop.id===materialId)
      ? [{band,min:(hoardTables[band][index-1]?.[0]??0)+1,max}] : []));
}
