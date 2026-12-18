import recipes from '../publicData/kibbles.json';
import {findBaseArmorProfiles} from './baseArmor';
import {findBaseWeaponProfiles} from './baseWeapon';

// Кибблз, с. 9–11, 14, 17. Совпадения проверяются по паре ID и названия.
const known=new Map(recipes.flatMap(r=>r.ingredients.map(p=>[p.materialId,p.name] as const)));
known.set('kibbles-legendary-poisonous-reagent','Легендарный ядовитый реагент');
known.set('kibbles-legendary-psionic-essence','Легендарная псионическая эссенция');
const tiers=['Обычный','Необычный','Редкий','Очень редкий','Легендарный'];
const female=['Обычная','Необычная','Редкая','Очень редкая','Легендарная'];
const classes={
 'мистическая':'Изобретатель Кибблза, бард, волшебник, чародей теневой магии и колдун с покровителем, отличным от Архифеи и Небожителя.',
 'божественная':'Жрец, паладин, чародей божественной души или колдун с покровителем Небожитель.',
 'первобытная':'Друид, следопыт, чародей драконьей крови или дикой магии либо колдун с покровителем Архифея.',
 'псионическая':'Монах или псион Кибблза.',
};
type Essence=keyof typeof classes;
const formula:Partial<Record<Essence,Record<string,number>>>={
 'мистическая':{'лечебный':1,'ядовитый':1,'реактивный':1},
 'первобытная':{'реактивный':3},
 'божественная':{'лечебный':2,'реактивный':1},
};
type Part={id:string;name:string;quantity:number};
export interface MagicSource {
 kind:'essence'|'reagent'; subtype:string; tier:number; pages:number[];
 inputs:Part[]; outputs:Part[]; inkOptions?:Part[]; caster?:string; level?:number;
}
const index=new Map<string,MagicSource>();
for(let tier=0;tier<tiers.length;tier++){
 const register=(name:string,kind:MagicSource['kind'],subtype:string)=>{
  const ids=[...known].filter(([,n])=>n===name);
  if(ids.length!==1)return;
  const id=ids[0][0];
  const info:MagicSource={tier,kind,subtype,inputs:[],outputs:[],pages:[10,11,14]};
  index.set(id,info);
  return {id,name,info};
 };
 const reagents=new Map(['лечебный','ядовитый','реактивный','алхимический'].map(key=>[key,register(tiers[tier]+' '+key+' реагент','reagent',key)]));
 const ink=reagents.get('алхимический');
 if(ink)ink.info.inkOptions=[...reagents.values()].flatMap(r=>r&&r.id!==ink.id?[{id:r.id,name:r.name,quantity:1}]:[]);
 for(const key of Object.keys(classes) as Essence[]){
  const target=register(female[tier]+' '+key+' эссенция','essence',key);
  if(!target)continue;
  if(tier<4){
   target.info.level=[1,5,11,17][tier];
   target.info.caster=classes[key];
  }
  for(const [type,quantity] of Object.entries(formula[key]??{})){
   const input=reagents.get(type);
   if(!input)throw new Error('Missing Kibbles reagent: '+type);
   target.info.inputs.push({id:input.id,name:input.name,quantity});
   input.info.outputs.push({id:target.id,name:target.name,quantity});
  }
 }
}
export function magicSource(id:string,name:string){
 return known.get(id)===name?index.get(id):undefined;
}
const equipment:Record<string,string>={
 'Щит':'shield','Чешуйчатый доспех':'scale-mail','Проклёпанный кожаный доспех':'studded-leather',
 'Латы стоимостью от 1 500 зм':'plate','Латы стоимостью от 4 000 зм':'plate',
 'Щит стоимостью от 200 зм':'shield','Щит стоимостью от 1 000 зм':'shield',
 'Боевой топор':'battleaxe','Метательное копьё':'javelin','Булава':'mace','Трезубец':'trident',
 'Копьё стоимостью 1 000 зм':'spear','Скимитар стоимостью 500 зм':'scimitar',
};
export interface MarketSource {
 book:'Кибблз'|'SRD 5.1'|'Руководство Мастера (2014)';
 page:number;price:string;sufficient:boolean;
 example?:string;note?:string;kind?:'treasure';
}
// Примеры снаряжения и сокровищ не заменяют требования зачарования.
// Отдельный ключ для каждого проверенного ингредиента, без подстановки по похожим названиям.
const examples=new Map<string,MarketSource>();
function example(id:string,page:number,label:string,price:string,sufficient:boolean,note?:string){
 examples.set('kibbles-material-'+id,{book:'SRD 5.1',page,price,sufficient,example:label,note});
}
example('ead9d3751c89',69,'Стеклянная бутылка','2 зм',true);
example('e06635f72d8c',69,'Обычная мантия','1 зм',true);
for(const id of ['f901c1bed00d','9a2f9690b0ee','7f0ec7e030bb'])example(id,69,'Обычная мантия','1 зм',false);
example('7566e3f4f0a3',70,'Набор игральных карт','5 см',false,'Цена указана за набор. Проверьте, есть ли в нём все 34 карты. Число карт в наборе не задано.');
example('02b0b8fd2ac3',69,'Пеньковая верёвка длиной 50 футов','1 зм',false,'Для рецепта нужен один отрезок длиной 60 футов. Стандартный короче на 10 футов.');
example('a3630ae4a23f',69,'Обычная свеча','1 мм',false);
example('8133b8f81d04',69,'Стальное зеркало','5 зм',false,'Обычный образец дешевле требуемого. Высота 4 фута также не подтверждена.');
example('6b27dc4ebfbe',69,'Обычная книга','25 зм',false,'Требуется именно пустая книга стоимостью от 500 зм. Обычная книга не подходит.');
example('a8d1f1138710',70,'Шалмей','2 зм',false);
example('8236f2ac3226',70,'Свирель','12 зм',false);
example('4ed4af9e5bbd',70,'Музыкальный рог','3 зм',false);
example('e60724170bfe',69,'Кристалл магической фокусировки','10 зм',true);
for(const id of ['0e2ffdbe17f8','0d447925f080','a570bcd204fe','b15dd19394f9','29b5a1aadeca'])
 example(id,69,'Кристалл магической фокусировки','10 зм',false);
examples.set('kibbles-material-8d2ff883956c',{
 book:'Руководство Мастера (2014)',kind:'treasure',page:134,example:'Жемчуг',price:'100 зм',sufficient:true,
 note:'В таблице камней стоимостью 100 зм жемчуг выпадает на 4 при броске к10. Мастер определяет состав клада.'
});
// Таблица кузнечного дела даёт параметры обычных основ, без надбавок за модификаторы.
function smithExample(ids:string[],example:string,price:string,formula:string,note:string,sufficient=false){
 for(const id of ids)examples.set('kibbles-material-'+id,{
  book:'Кибблз',page:47,example,price,sufficient,note:formula+' '+note
 });
}
smithExample(['e98cc7dae530','0996d3efa198'],'Четыре обычные подковы','5 зм',
 'На комплект нужны 2 слитка, 4 часа и 2 проверки СЛ 10.',
 'Для зачарования нужны четыре подковы по 10 зм каждая. Обычный комплект не подходит.');
smithExample(['365ac31fcba6','e0d3d52cdcd9','2e1a6bbae91b','bf2c67adf6a3'],'Обычный шлем','12 зм',
 'Для отдельного шлема нужны 2 слитка, 8 часов и 4 проверки СЛ 12.',
 'Он дешевле требуемой основы. Защитные свойства шлема уже учтены в доспехе.');
smithExample(['67b3ca64bc8a','88a84e9c7be7'],'Обычный щит','10 зм',
 'Нужны 2 слитка, 6 часов и 3 проверки СЛ 10.',
 'Обычный щит дешевле требуемой основы.');
const plate='Нужны 30 слитков, 1 поддоспешник, 56 часов и 28 проверок СЛ 17.';
smithExample(['75d8feeb3410'],'Обычные латы','1 500 зм',plate,'Для зачарования требуется более дорогая основа.');
smithExample(['99703c6ab3f7'],'Обычные латы','1 500 зм',plate,'Эта формула не даёт модификатор «дварфийское». Его нужно получить отдельно.');
smithExample(['d86383622a2a'],'Обычные латы','1 500 зм',plate,'Цена соответствует минимуму рецепта.',true);
export function marketSource(id:string,name:string):MarketSource|undefined{
 if(known.get(id)!==name)return;
 const sample=examples.get(id);
 if(sample)return sample;
 if(['Стеклянный флакон','Стеклянная колба','Хрустальный флакон'].includes(name))
  return {book:'Кибблз',page:14,price:name==='Хрустальный флакон'?'10 зм':'1 зм',sufficient:true};
 if(name==='Рюкзак'||name==='Пустая книга заклинаний волшебника (50 зм)')
  return {book:'SRD 5.1',page:69,price:name==='Рюкзак'?'2 зм':'50 зм',sufficient:true};
 if(!Object.hasOwn(equipment,name))return;
 const key=equipment[name];
 const armor=findBaseArmorProfiles([key])[0];
 const weapon=findBaseWeaponProfiles([key])[0];
 const cost=armor?{amount:armor.purchasePriceGp,currency:'gp'}:weapon?.purchasePrice;
 if(!cost)return;
 const price=cost.amount.toLocaleString('ru-RU')+(cost.currency==='sp'?' см':' зм');
 const sufficient=!name.includes('стоимостью')||name==='Латы стоимостью от 1 500 зм'&&cost.currency==='gp'&&cost.amount===1500;
 return {book:'SRD 5.1',page:armor?64:66,price,sufficient};
}

export const exoticChecks:Record<string,string>={
 'Дракон / Великан / Монстр':'Мудрость (Медицина) для драконов и монстров. Для великана навык уточняет мастер',
 'Конструкт':'Интеллект (Магия)',
 'Аберрация':'Навык уточняет мастер',
 'Нежить':'С разрешения мастера — Интеллект (Магия)',
 'Растение':'Интеллект (Природа)',
};

export const expeditionChecks={
 reagents:'Мудрость. Если у вас есть набор травника и вы им владеете, можно добавить бонус мастерства.',
 materials:'Сила, Ловкость или Мудрость на выбор. Владение Выживанием позволяет добавить бонус мастерства.',
 hunting:'Ловкость или Мудрость на выбор. Владение Выживанием позволяет добавить бонус мастерства.',
};
export const giantEssenceId='kibbles-material-d9e2b2f7c3bc';
export const primalEssenceId='kibbles-material-03d4c05e120a';
export function requiresGiant(id:string,name:string){
 return id===giantEssenceId&&known.get(id)===name&&name==='Редкая первобытная эссенция из великана';
}
