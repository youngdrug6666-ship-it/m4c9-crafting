import recipes from '../publicData/kibbles.json';
import {kibblesWildMaterials,ubiquitousMaterials} from '../rulesets/kibblesGathering';
import {basicMaterials} from '../rulesets/kibblesBasic';
import {exoticMaterials} from '../rulesets/kibblesExotic';
import {individualTreasureMaterials,hoardMaterials} from '../rulesets/kibblesTreasure';

const stock=[...recipes.flatMap(r=>r.ingredients.map(p=>({id:p.materialId,name:p.name}))),
 ...Object.values(basicMaterials),...exoticMaterials,...kibblesWildMaterials,...ubiquitousMaterials,
 ...individualTreasureMaterials,...hoardMaterials];
const names=new Map(stock.map(p=>[p.id,p.name]));
function part(name:string,quantity:number){
 const ids=new Set(stock.filter(p=>p.name===name).map(p=>p.id));
 return {name,quantity,id:ids.size===1?[...ids][0]:undefined};
}
export type BaseFormula={
 name:string;page:105|106|130|131|132|133;checks:number;dc:number;price:number;count:number;
 currency?:'см';
 parts:ReturnType<typeof part>[];
};
type PartSpec=[string,number];
const formula=(name:string,page:BaseFormula['page'],checks:number,dc:number,price:number,parts:PartSpec[],count=1):BaseFormula=>
 ({name,page,checks,dc,price,count,parts:parts.map(([n,q])=>part(n,q))});
const rings=[
 formula('Обычное кольцо',132,4,12,20,[['Серебряный лом',3]]),
 formula('Кольцо с гнездом для камня',132,4,14,45,[['Серебряный лом',3]]),
 formula('Ценное кольцо',132,6,16,200,[['Золотой лом',3]]),
 formula('Кольцо мастерской работы',132,8,17,420,[['Мифриловый лом',3]]),
];
// Kibbles, таблицы ремёсел. Цены хранятся в единицах исходной таблицы.
export const baseTrades={
 105:['Кожевенное дело','кожевника'],106:['Кожевенное дело','кожевника'],
 130:['Сапожное дело','сапожника'],131:['Стеклодувное дело','стеклодува'],
 132:['Ювелирное дело','ювелира'],133:['Портняжное дело','ткача']
} as const satisfies Record<BaseFormula['page'],readonly [string,string]>;
const boots=[
 formula('Сапоги',130,1,10,5,[['Дублёная кожа',1],['Пряжка',1]]),
 formula('Хорошие сапоги',130,3,16,100,[['Дублёная кожа',1],['Пряжка',1]]),
 formula('Роскошные сапоги',130,4,16,240,[['Дублёная кожа',1],['Пряжка',1],['Редкие материалы на 50 зм',1]])
];
const enchantableBoots=boots.filter(f=>f.price>=50);
const routes:Record<string,BaseFormula[]>={
 'Пара туфель':[formula('Туфли',130,1,9,2,[['Обрезки кожи',8],['Пряжка',1]])],
 'Пара сапог стоимостью от 50 зм':enchantableBoots,
 'Пара сапог стоимостью не менее 50 зм':enchantableBoots,
 'Стеклянный флакон':[formula('Стеклянный флакон',131,1,9,1,[['Стеклянная заготовка',1]])],
 'Мантия':[{...formula('Мантия',133,1,8,2,[['Рулон ткани',1],['Катушка ниток',1]]),currency:'см'}],
 'Плащ':[{...formula('Плащ',133,2,8,4,[['Рулон ткани',3],['Катушка ниток',1]]),currency:'см'}],
 'Амулет стоимостью от 50 зм':[
  formula('Обычный амулет',132,4,15,150,[['Золотой лом',3]]),
  formula('Ценный амулет',132,6,16,250,[['Золотой лом',4],['Камень от 50 зм',1]]),
  formula('Амулет мастерской работы',132,8,17,650,[['Мифриловый лом',4],['Камень от 200 зм',1]])],
 'Пара очков':[
  formula('Простые очки',132,2,12,10,[['Детали',2],['Металлический лом',1]]),
  formula('Качественные очки',132,3,14,50,[['Качественные детали',2],['Серебряный лом',1]])],
 'Щит':[formula('Панцирный щит',105,2,10,10,[['Средний панцирь',1],['Любая кожа',1],['Обрезки кожи',4]])],
 'Проклёпанный кожаный доспех':[formula('Проклёпанный кожаный доспех',105,3,14,45,[['Сыромятная кожа',3],['Металлический лом',6],['Пряжка',2]])],
 'Чешуйчатый доспех':[formula('Чешуйчатый доспех',105,6,12,50,[['Чешуя',25],['Обрезки кожи',5],['Поддоспешник',1]])],
 'Рюкзак':[formula('Рюкзак',106,1,14,5,[['Дублёная кожа',1],['Обрезки кожи',4],['Пряжка',2]])],
 'Сумка':[formula('Сумка',106,1,10,2,[['Обрезки кожи',10],['Пряжка',1]])],
 'Сыромятная кожа':[formula('Сыромятная кожа',105,4,6,2,[['Шкура',1]])],
 'Дублёная кожа':[formula('Дублёная кожа',105,8,6,3,[['Шкура или сыромятная кожа',1]])],
 'Обрезки кожи':[formula('Обрезки кожи',105,1,4,2,[['Любая кожа',1]],20)],
 'Обрезки шкур':[formula('Обрезки шкур',105,1,4,2,[['Шкура',1]],20)],
 'Шкура':[formula('Шкура',105,1,10,2,[['Обрезки шкур',20]])],
 'Необычный пергамент':[formula('Необычный пергамент',105,1,12,40,[['Дублёная кожа',1],['Обычный алхимический реагент (любой)',2]])],
 'Редкий пергамент':[formula('Редкий пергамент',105,1,16,200,[['Дублёная кожа',1],['Необычная мистическая эссенция',1]])],
 'Очень редкий пергамент':[formula('Очень редкий пергамент',106,2,18,2000,[['Прочная кожа',1],['Редкая мистическая эссенция',1],['Необычная мистическая эссенция',2]])],
 'Легендарный пергамент':[formula('Легендарный пергамент',106,2,20,5000,[['Прочная кожа',1],['Редкая мистическая эссенция',2],['Очень редкий алхимический реагент (любой)',2]])],
};
export function baseFormulas(id:string,name:string):BaseFormula[]{
 if(names.get(id)!==name)return [];
 const ring=/^Кольцо(?: стоимостью (?:от|не менее) (\d+) зм)?$/.exec(name);
 if(ring)return rings.filter(r=>r.price>=Number(ring[1]??0));
 return Object.hasOwn(routes,name)?routes[name]:[];
}
// Kibbles, jeweller's table. Only explicit gems, never generic stones or pearls.
export type GemCutting={page:132;raw:string;target:number;minimum:boolean;simpleInput:number;batches:number[]};
export function gemCutting(id:string,name:string):GemCutting|undefined{
 if(names.get(id)!==name)return;
 const match=/^(Огранённый драгоценный камень|Драгоценный камень|Рубин|Сапфир|Алмаз|Бриллиант|Огненный опал|Опал) стоимостью (от )?(\d+) зм$/.exec(name);
 if(!match)return;
 const target=Number(match[3]);
 if(!Number.isSafeInteger(target)||target<=0)return;
 const raw=match[1]==='Бриллиант'?'алмаз':match[1].includes('камень')?'драгоценный камень':match[1].toLowerCase();
 const batches=[...new Set(recipes.flatMap(recipe=>recipe.ingredients.filter(part=>
  part.materialId===id&&part.name===name&&part.unit==='шт'&&Number.isInteger(part.quantity)&&part.quantity>1
 ).map(part=>part.quantity)))].sort((a,b)=>a-b);
 return {page:132,raw,batches,
  target,minimum:!!match[2],simpleInput:target/1.25};
}
export function baseUses(id:string){
 const entries=new Map<string,{name:string;id:string;quantity:number;product:string}>();
 for(const [target,name] of names)for(const route of baseFormulas(target,name)){
  const input=route.parts.find(p=>p.id===id);
  if(input)entries.set(target+':'+route.name,{id:target,name,product:route.name,quantity:input.quantity});
 }
 return [...entries.values()];
}

// Обычная основа годится только для сравнения. Не включать в baseFormulas или baseUses.
const tailorReferences=new Map([
 ['Плащ стоимостью 50 зм','Плащ'],
 ['Плащ стоимостью от 200 зм','Плащ'],
 ['Чёрная или синяя мантия стоимостью 200 зм','Мантия'],
 ['Мантия стоимостью от 200 зм','Мантия'],
 ['Белая, серая или чёрная мантия стоимостью от 500 зм','Мантия']
]);
export function tailoringReference(id:string,name:string){
 if(names.get(id)!==name)return;
 const key=tailorReferences.get(name);
 if(!key)return;
 return {pages:[7,130,133,134],base:routes[key][0]};
}
