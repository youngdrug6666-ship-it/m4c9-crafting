import type {InventoryLine} from '../types/catalog';
import type {PlayerRecord} from './catalog';

// Kibbles RU 1.1, pp. 54–59. Category keys never identify materials in another ruleset.
export const grades=['Обычное','Необычное','Редкое','Очень редкое','Легендарное'];
const ranks=['common','uncommon','rare','very-rare','legendary'];
const fresh=['Обычные','Необычные','Редкие','Очень редкие','Легендарные'];
export const freshFoods=fresh.slice(1).map((prefix,i)=>({
 id:'kibbles-'+ranks[i+1]+'-fresh-ingredients',name:prefix+' свежие ингредиенты',
 aliases:ranks[i+1].replace('-',' ')+' fresh ingredient',source:'kibbles-ru',unit:'шт',section:'materials' as const,kind:'Свежий ингредиент',
 componentGuide:{pages:[55,56,57],summary:'Разделка для кулинарии. Для магических свойств подходят чудовища, драконы, звери и растения. Другие типы разрешает мастер. ПО 5–8 даёт необычное сырьё, 9–12 редкое, 13–16 очень редкое, 16–20 легендарное. На ПО 16 диапазоны пересекаются, категорию определяет мастер. Количество проверьте при добыче. Консервы не заменяют свежие продукты.'}
}));
const ids=(...values:string[])=>values.map(v=>'kibbles-'+v);
const produce=['kibbles-fresh-ingredients',...freshFoods.map(f=>f.id)];
const meat=ranks.map(r=>'kibbles-'+r+'-meat');
const reagents=[
 ids('healing-uncommon','material-688f013cf8d8','material-fef0af3792a0'),
 ids('material-881a157236d1','material-33ab89ef57d9','material-901c15c3dd19'),
 ids('material-fb5564a3ee14','material-6b8194989f9f','material-46fb65707c16')
];
type Part={ids:string[],qty:number,label?:string,condition?:string};
const part=(id:string|string[],qty=1,label?:string,condition?:string):Part=>({ids:typeof id==='string'?[id]:id,qty,label,condition});
const food=(i:number)=>part([produce[i],meat[i]],1,fresh[i]+' свежие ингредиенты');
const any=(i:number)=>part(reagents[i-1],1,['','Необычный','Редкий','Очень редкий'][i]+' реагент на выбор');
const supplies=(common:number,uncommon=0,rare=0)=>[common,uncommon,rare].flatMap((n,i)=>n?[part('kibbles-'+ranks[i]+'-supplies',n)]:[]);
const rareSet=supplies(2,1,1),superSet=supplies(2,2,2),legendSet=supplies(1,3,3);
const unusual='До 5 едоков. Сытость 24 ч.';
const base='При следующем продолжительном отдыхе каждый дополнительно восстанавливает одну Кость Хитов, а если повар владеет инструментами — число Костей, равное бонусу мастерства повара, в пределах максимума.';
function banquet(i:number){
 return unusual+' '+base+' Можно обменять восстанавливаемые Кости Хитов (даже сверх максимума), не больше своего бонуса мастерства. За каждую — 1к'+[4,6,8,12][i-1]+' временных хитов, за 3 — дополнительная ячейка '+i+'-го уровня, за '+(6-i)+' — вдохновение. Эффекты на 24 ч.';
}
function roast(i:number){
 return unusual+' К проверкам и спасброскам наивысшей характеристики донора +'+i+' на время сытости. При равенстве выбирает повар. Вместо бонуса можно передать одну известную повару черту донора. Мастер может изменить список. Доступны: '+['задержка дыхания, острые чувства, наскок, каменный камуфляж','амфибия, подводное дыхание, хождение по паутине','тактика стаи, паучье лазание','сопротивление магии, регенерация, перевёртыш мимика'].slice(0,i).join(', ')+'.';
}
function dish(id:string,name:string,en:string,grade:number,hours:number,checks:number,dc:number,price:number,parts:Part[],effect:string,output=0){
 return {id,name,en,grade,hours,checks,dc,price,parts,effect,output,page:grade===4||output?57:56,effectPage:output||['sea','heroes','poison'].includes(id)?59:58};
}
export const kMeals=[
 dish('common','Обычное пиршество','Common Feast',0,1,1,8,3,[food(0),...supplies(1)],unusual+' '+base),
 dish('sea','Морской буйабес','Seaworthy Bouillabaisse',1,2,1,12,25,[part(meat[1],1,undefined,'Скорость плавания выше обычной скорости передвижения.'),...supplies(2,2)],unusual+' Иммунитет к морской болезни, преимущество на спасброски Ловкости и Телосложения из-за движения судна. Без владения водным транспортом к управлению прибавляется половина бонуса мастерства с округлением вниз.'),
 dish('meat','Мясное пиршество','Meat Feast',1,2,1,14,15,[part(meat[1]),...supplies(2,1)],roast(1)),
 dish('poison','Пиршество «Что тебя не убивает…»',"What Doesn't Kill You... Feast",1,2,1,16,110,[part(meat[1],1,undefined,'Существо наносит урон ядом.'),part(reagents[0][1],2),...supplies(2,1)],'До 5 едоков. Сопротивление яду и преимущество на спасброски от отравления на 24 ч. Против источника мяса или реагента преимущество длится неделю.'),
 dish('enhance','Усиливающее пиршество','Enhancing Feast',1,2,1,14,15,[food(1),...supplies(2,1)],banquet(1)),
 dish('hearty','Сытное мясное пиршество','Hearty Meat Feast',2,2,1,16,150,[part(meat[2]),any(1),...rareSet],roast(2)),
 dish('element','Укрепляющее стихиями пиршество','Elementally Fortifying Feast',2,4,2,18,300,[part(meat[2],1,undefined,'Сопротивление или иммунитет донора к соответствующей стихии.'),part(reagents[0][2],2),part('kibbles-material-a1022e607ce7'),...superSet],unusual+' На 24 ч сопротивление выбранному урону и преимущество на спасброски: холод — от холодного климата, огонь — от жары, электричество — Телосложения от ошеломления. До конца эффекта и сытости другие пиршества не дают преимуществ.'),
 dish('wonder','Чудесное пиршество','Wondrous Feast',2,2,1,16,150,[food(2),any(1),...rareSet],banquet(2)),
 dish('heroes','Пир героев',"Heroes' Feast",3,4,2,18,1500,[part(reagents[1][0],4),part('kibbles-material-c997ab6590a4',2),...supplies(4,0,4)],'Действует как заклинание «Пир героев», но приготовлено из настоящей еды. В описании редкость редкая, в таблице изготовления — очень редкая.'),
 dish('supermeat','Превосходное мясное пиршество','Superb Meat Feast',3,4,2,18,325,[part(meat[3]),any(2),...superSet],roast(3)),
 dish('super','Превосходное пиршество','Superb Feast',3,2,1,18,300,[food(3),any(2),...superSet],banquet(3)),
 dish('legendmeat','Легендарное мясное пиршество','Legendary Meat Feast',4,6,3,20,3000,[part(meat[4]),any(3),...legendSet],roast(4)),
 dish('legend','Легендарное пиршество','Legendary Feast',4,6,3,20,3000,[food(4),any(3),...legendSet],banquet(4)),
 dish('jerky','Вяленое мясо огненного дыхания','Flame Breathing Jerky',1,6,3,15,250,[part(meat.slice(1),1,'Мясо от необычного и выше','У донора иммунитет к огню.'),part(reagents[0][2],2),...supplies(0,0,1)],'Действием съесть. На 10 мин нельзя магически усыпить, помеха проверкам Мудрости и спасброскам Телосложения на концентрацию. Бонусным действием — огонь в цель до 10 футов, Ловкость СЛ 13, 2к6 огнём, при успехе половина. Суточный предел кусков равен модификатору Телосложения.',5),
 dish('morph','Морф-печенье','Morph Cookies',1,2,2,15,125,[part([...produce,...meat],1,'Ингредиент перевёртыша','Добыт у перевёртыша. Редкость не задана.'),...supplies(1,1,1)],'«Смена обличья» без концентрации. Для смены формы или продления нужно новое печенье. Ингредиент мимика разрешает иную базовую форму того же размера.',5),
 dish('mint','Мятная жвачка','Mint Chew',1,4,2,14,100,[part(reagents[0][0],2),...supplies(0,1)],'Бонусным действием. Пока жуёте (до 10 мин), игнорируете до трёх степеней истощения и защищены от магического сна. Раз в день, повторно — после продолжительного отдыха.',5),
 dish('sticks','Палочки прозрения','Seeing Sticks',1,4,2,15,150,[part([...produce,...meat],1,'Ингредиент от существа','Слепое зрение или чувство вибрации. Редкость не задана.'),part(reagents[0][2]),...supplies(0,0,1)],'Бонусным действием, до 10 мин рассасывания с концентрацией. Преимущество на Восприятие, спасброски против иллюзий и Расследование для их распознавания. Подслащённые палочки дают преимущество на спасброски Телосложения для этой концентрации.',5),
 dish('quick','Ускоряющая конфета','Quickening Candies',2,4,2,18,300,supplies(1,2,1),'Бонусным действием. «Ускорение» на 1к4 раунда с обычными последствиями окончания заклинания.',5),
 dish('iron','Железный рацион','Iron Rations',0,1,1,8,2,supplies(2),'Одной порции хватает на день.',10),
 dish('bread','Эльфийский хлеб','Elvish Bread',1,6,3,15,60,[part(reagents[0][0]),...supplies(1,1)],'Действием съесть порцию, восстановить 1 хит и насытиться на день.',10)
];
export type KMeal=typeof kMeals[number];
export function kUses(m:PlayerRecord){
 return m.source==='kibbles-ru'?kMeals.filter(d=>d.parts.some(p=>p.ids.includes(m.id))||d.id==='sticks'&&m.id==='kibbles-common-supplies'):[];
}
export function kPlan(d:KMeal,lines:InventoryLine[],sweet=false){
 const extra=sweet&&d.id==='sticks';
 const parts=extra?[...d.parts,...supplies(1)]:d.parts;
 const slots=parts.map(p=>{
  const held=lines.reduce((n,l)=>l.sourceBookId==='kibbles-ru'&&l.ruleSetId==='kibbles'&&l.unit==='шт'&&!l.instance&&p.ids.includes(l.materialId)&&Number.isFinite(l.quantity)&&l.quantity>0?n+Math.floor(l.quantity):n,0);
  return {...p,held,missing:Math.max(0,p.qty-held)};
 });
 return {slots,dc:d.dc+Number(extra),missing:slots.reduce((n,p)=>n+p.missing,0),matched:slots.some(p=>p.held>0)};
}
export function kOutcome(values:number[],dc:number,count:number,mode:'majority'|'progress'){
 let successes=0,streak=0;
 for(const v of values){
  if(!Number.isSafeInteger(v))return 'Введите итог проверки';
  if(v>=dc){successes++;streak=0}else streak++;
  if(mode==='progress'&&streak===3)return 'Провал · потеря всех ингредиентов';
  if(successes===count)return 'Блюдо готово';
 }
 if(mode==='majority'&&values.length===count)return successes>values.length-successes?'Блюдо готово':'Провал · потеря всех ингредиентов';
 return 'Нужна следующая проверка';
}
