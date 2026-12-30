import type {PlayerRecord} from './catalog';
import {kMeals} from './kibblesMeals';
export const tools={
 alchemist:'Инструменты алхимика', herbalist:'Набор травника', poison:'Инструменты отравителя', brewer:'Инструменты пивовара',
 leather:'Инструменты кожевника',cook:'Инструменты повара',mason:'Инструменты каменщика',smith:'Инструменты кузнеца',carpenter:'Инструменты плотника',potter:'Инструменты гончара',glass:'Инструменты стеклодува',jeweler:'Инструменты ювелира',weaver:'Инструменты ткача',wood:'Инструменты резчика по дереву',shoe:'Инструменты сапожника',tinker:'Инструменты ремонтника',land:'Наземный транспорт',water:'Водный транспорт',map:'Инструменты картографа',navigator:'Инструменты навигатора',calligrapher:'Инструменты каллиграфа',painter:'Инструменты художника',disguise:'Набор для грима',forgery:'Набор для фальсификации',thief:'Воровские инструменты',music:'Музыкальный инструмент',game:'Игровой набор'
};
export type Tool=keyof typeof tools;
export const englishTools:Record<Tool,string>={
 alchemist:"Alchemist's supplies",herbalist:'Herbalism kit',poison:"Poisoner's kit",brewer:"Brewer's supplies",
 leather:"Leatherworker's tools",cook:"Cook's utensils",mason:"Mason's tools",smith:"Smith's tools",
 carpenter:"Carpenter's tools",potter:"Potter's tools",glass:"Glassblower's tools",jeweler:"Jeweler's tools",
 weaver:"Weaver's tools",wood:"Woodcarver's tools",shoe:"Cobbler's tools",tinker:"Tinker's tools",
 land:'Vehicles (land)',water:'Vehicles (water)',map:"Cartographer's tools",navigator:"Navigator's tools",
 calligrapher:"Calligrapher's supplies",painter:"Painter's supplies",disguise:'Disguise kit',forgery:'Forgery kit',
 thief:"Thieves' tools",music:'Musical instrument',game:'Gaming set'
};
export const purpose:Record<Tool,string>={
 alchemist:'Распознать реагент, приготовить состав', herbalist:'Опознать растение, приготовить травяной сбор',poison:'Выделить яд и безопасно обработать образец',brewer:'Оценить брожение, приготовить напиток',leather:'Выделать шкуру, сшить кожаное изделие',cook:'Разделить продукты и приготовить блюдо',mason:'Укрепить кладку',smith:'Выковать или починить металлическую деталь',carpenter:'Собрать деревянную конструкцию',potter:'Сформовать и обжечь сосуд',glass:'Выдуть флакон или изготовить линзу',jeweler:'Оценить камень, изготовить оправу',weaver:'Соткать полотно, сшить одежду',wood:'Вырезать деревянную деталь',shoe:'Сшить и починить обувь',tinker:'Починить механизм или утварь',land:'Управлять повозкой',water:'Управлять судном',map:'Составить и прочитать карту',navigator:'Определить курс и положение',calligrapher:'Оформить рукопись',painter:'Подобрать пигмент и написать картину',disguise:'Изменить внешность с помощью грима',forgery:'Воспроизвести письмо или печать',thief:'Открыть замок или обезвредить ловушку',music:'Сыграть на конкретном освоенном инструменте',game:'Сыграть в конкретную освоенную игру'};
export const balance={time:20,cost:10,life:50,starters:3};
export type Benefit='time'|'cost'|'life'|'advantage';
export interface Trade {name:string; needs:Tool[]; scope:string; benefits:Benefit[]; transport?:boolean}
export const trades:Trade[]=[
 {name:'Подмастерье алхимика',needs:['alchemist','herbalist'],scope:'Растительные алхимические составы',benefits:['time']},
 {name:'Мастер зельеварения',needs:['alchemist','herbalist','poison'],scope:'Зелья, яды и противоядия',benefits:['time','cost']},
 {name:'Мастер настоек',needs:['alchemist','herbalist','brewer'],scope:'Консервация составов с установленным сроком хранения',benefits:['life']},
 {name:'Мастер обработки шкур',needs:['leather','alchemist'],scope:'Выделка шкур и кожи',benefits:['time']},
 {name:'Мастер трофеев',needs:['cook','herbalist','leather'],scope:'Консервация биологических трофеев',benefits:['life']},
 {name:'Мастер укреплений',needs:['mason','smith','carpenter'],scope:'Строительство и ремонт немагических укреплений',benefits:['time','cost']},
 {name:'Мастер сосудов',needs:['potter','glass'],scope:'Изготовление немагической тары',benefits:['time']},
 {name:'Мастер фокусировок',needs:['jeweler','glass'],scope:'Линзы, оправы и немагические детали фокусировок',benefits:['time']},
 {name:'Магический портной',needs:['weaver','leather','jeweler'],scope:'Физические основы мантий и сложной одежды до зачарования',benefits:['time','cost']},
 {name:'Полевой повар',needs:['cook','brewer','herbalist'],scope:'Блюда или консервация провизии',benefits:['time','life']},
 {name:'Мастер деревянных изделий',needs:['carpenter','wood'],scope:'Изготовление деревянных изделий',benefits:['time']},
 {name:'Мастер походного снаряжения',needs:['leather','shoe'],scope:'Изготовление и ремонт обуви и кожаного походного снаряжения',benefits:['time']},
 {name:'Полевой механик',needs:['tinker'],transport:true,scope:'Ремонт освоенного вида транспорта',benefits:['time']},
 {name:'Картограф-навигатор',needs:['map','navigator'],scope:'Определение маршрута при совместном использовании карты и навигационных инструментов',benefits:['advantage']}
];
export function missing(t:Trade,known:Tool[]){
 const result=t.needs.filter(k=>!known.includes(k)).map(k=>tools[k]);
 if(t.transport&&!known.includes('land')&&!known.includes('water'))result.push('Наземный или водный транспорт');
 return result;
}
export function adjust(value:number,b:Exclude<Benefit,'advantage'>,minimum=0){
 if(!Number.isFinite(value)||value<=0||!Number.isFinite(minimum)||minimum<0||minimum>value)return;
 if(b==='cost'){
  const cp=Math.round(value*100);
  if(!Number.isSafeInteger(cp)||cp/100!==value)return;
  return Math.max(minimum,(cp-Math.floor(cp/10))/100);
 }
 const result=Math.max(minimum,value*(100+(b==='life'?1:-1)*balance[b])/100);
 if(Number.isFinite(result)&&result>0)return result;
}
export function benefitSummary(original:number,final:number,unit:string){
 const pretty=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:5});
 const delta=Number(Math.abs(original-final).toPrecision(12));
 return pretty(original)+' → '+pretty(final)+' '+unit+' · '+(delta===0?'без изменения':final>original?'дополнительно '+pretty(delta)+' '+unit:'экономия '+pretty(delta)+' '+unit)
}
export function recipeTool(r:PlayerRecord):Tool|undefined{
 if(r.kind==='Блюдо'&&r.id.startsWith('dish:'))return 'cook';
 const page=r.baseFormulas?.[0]?.page;
 if(page)return ({105:'leather',106:'leather',130:'shoe',131:'glass',132:'jeweler',133:'weaver'} as const)[page];
 const label=r.facts?.find(f=>['Инструменты','Профессия'].includes(f.label))?.value.toLowerCase();
 if(!label)return;
 return ({'алхимик':'alchemist','инструменты алхимика':'alchemist','кожевник':'leather','кузнец':'smith','жестянщик':'tinker'} as Record<string,Tool>)[label];
}
// A discount cannot eliminate a required success or shorten a two-hour check.
export function kibblesCheckTime(checks:number){
 if(!Number.isSafeInteger(checks)||checks<1)return;
 const original=checks*2;
 if(!Number.isSafeInteger(original))return;
 return {original,total:original,unit:'ч',checks};
}
export function recipeTime(r:PlayerRecord){
 if(r.baseFormulas||!recipeSpecialties(r).length)return;
 const time=r.facts?.find(f=>['Время','Базовое время изготовления'].includes(f.label))?.value.match(/^([0-9.,]+) (ч|раб\. нед\.)$/);
 if(!time)return;
 const original=Number(time[1].replace(',','.'));
 if(r.source==='kibbles-ru'){
  const count=r.facts?.find(f=>f.label==='Успешные проверки')?.value.match(/^(\d+)(?: · за один сеанс)?$/);
  const duration=count&&kibblesCheckTime(Number(count[1]));
  return duration&&time[2]==='ч'&&duration.original===original?duration:undefined;
 }
 // The Hamund price and duration cover the entire job. No separable preparation is specified.
 return;
}

const alchemyStarts=new Set(['f4cbd73a43b8','0eb5f8f8c42c','fbb0c7f6b7f5'].map(id=>'kibbles-alchemy-'+id));
const basicStarts=new Set(['Туфли','Стеклянный флакон','Мантия','Плащ','Сумка','Рюкзак','Сыромятная кожа','Дублёная кожа','Обрезки кожи','Обрезки шкур']);
export function starterTool(r:PlayerRecord){
 if(r.source!=='kibbles-ru'||r.blocked)return;
 if(r.kind==='Блюдо'&&['dish:iron','dish:common'].includes(r.id))return 'cook';
 if(r.section==='recipes'&&r.rarity==='обычный'&&alchemyStarts.has(r.id))return recipeTool(r);
 if(r.section==='materials'&&r.baseFormulas?.length===1&&basicStarts.has(r.baseFormulas[0].name))return recipeTool(r);
}
export function baseSpecialty(name:string){
 if(['Туфли','Сапоги','Хорошие сапоги','Роскошные сапоги','Сумка','Рюкзак'].includes(name))return trades[11];
 if(['Сыромятная кожа','Дублёная кожа','Обрезки кожи','Обрезки шкур','Шкура'].includes(name))return trades[3];
 if(name==='Стеклянный флакон')return trades[6];
 if(['Простые очки','Качественные очки'].includes(name))return trades[7];
 if(['Мантия','Плащ'].includes(name))return trades[8];
}
export function recipeSpecialties(r:PlayerRecord){
 if(r.blocked||r.section!=='recipes'&&!r.baseFormulas?.length)return [];
 if(r.kind==='Блюдо')return r.source==='kibbles-ru'&&kMeals.some(d=>d.output>0&&r.id==='dish:'+d.id)?[trades[9]]:[];
 if(r.baseFormulas)return trades.filter(t=>r.baseFormulas?.some(f=>baseSpecialty(f.name)===t));
 if(recipeTool(r)!=='alchemist')return [];
 const list:Trade[]=[];
 if(r.ingredients?.some(i=>/(^| )(трава|травы|корень|листья|цветок|лепестки|ягоды)( |$)/i.test(i.name)))list.push(trades[0]);
 if(/(^| )(зелье|противоядие|яд)( |$)/i.test(r.name))list.push(trades[1]);
 return list;
}

type Choice=NonNullable<PlayerRecord['referenceVariants']>[number];
export function combinedPotionEstimate(r:PlayerRecord,choice:Choice,known:Tool[],enabled:boolean){
 const base=choice.potionWork;
 if(!enabled||r.source!=='heliana-en-v2'||r.blocked||choice.status!=='supported'||!base||
   !r.referenceVariants?.includes(choice)||missing(trades[1],known).length)return;
 const {materialsGp,manufactureHours,enchantHours}=base;
 if(![materialsGp,manufactureHours,enchantHours].every(n=>Number.isFinite(n)&&n>0))return;
 const ordinaryCost=adjust(materialsGp,'cost');
 // The combined operation requires both full work intervals (helianaCatalogInventory).
 if(!ordinaryCost)return;
 return {materialsGp,ordinaryCost,hours:Math.max(manufactureHours,enchantHours),
   manufactureHours,enchantHours};
}

export function hasPotionWork(r:PlayerRecord){
 return r.section==='recipes'&&r.source==='heliana-en-v2'&&!r.blocked&&!!r.referenceVariants?.some(v=>v.status==='supported'&&v.potionWork);
}
export function fitsTool(r:PlayerRecord,tool:Tool){
 if(recipeTool(r)===tool)return true;
 return hasPotionWork(r)&&['alchemist','brewer','herbalist'].includes(tool);
}
