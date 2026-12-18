import type {RecipeReferenceVariant} from './types';

const alloys=new Map([
 ['adamantine-armor',{page:127,part:'adamantine',materialId:'heliana:refined:adamantine-ingots'}],
 ['mithral-armor',{page:128,part:'mithral',materialId:'heliana:refined:mithral-ingots'}],
]);
type Source={id:string;pdfPage:number;ingredientNames:string[];componentType:string;retailBasis?:string};
export function clarifyHeldHeliana(source:Source,variant:RecipeReferenceVariant,hasMaterial:(id:string)=>boolean){
 if(variant.status!=='blocked'||variant.ingredients.length!==1||source.ingredientNames.length!==1)return;
 const part=variant.ingredients[0];
 function link(id:string,...pages:number[]){
  if(!part.id&&hasMaterial(id))part.id=id;
  for(const pdfPage of pages)variant.references.push({bookId:'heliana-en-v2',edition:'v2.01',pdfPage});
 }
 const alloy=alloys.get(source.id);
 if(alloy&&source.componentType==='material'&&source.pdfPage===alloy.page&&source.ingredientNames[0]===alloy.part){
  link(alloy.materialId,104,126);
  if(source.retailBasis==='added to base armour')for(const fact of variant.facts){
   if(fact.label==='Цена готового предмета')fact.label='Надбавка к цене базового доспеха';
  }
  variant.conditions.push('Обычная формула природно-магического материала требует дополнительно одну обработанную единицу на каждый фунт готового изделия. Эту формулу не нужно складывать с ценовой надбавкой.',
    'По общему правилу стоимость равна цене основы плюс 10 зм за каждый фунт. Доспех не подвержен немагической коррозии и разложению и подгоняется под размер владельца в пределах одной категории. Маленький и Средний размеры здесь считаются одной категорией.');
  variant.blockedReason='Общее правило даёт обычный магический предмет, а именной доспех в таблице — необычный. Мастер должен выбрать применяемое правило стоимости и подтвердить расход сплава для конкретного доспеха. Автоматического списания нет.';
 }
 if(source.pdfPage!==134)return;
 if(source.id==='dimensional-doorknob'&&source.componentType==='construct'&&source.ingredientNames[0]==='gears'){
  link('heliana:construct:gears',99,424,488);
  variant.conditions.push('Шестерни получают из конструкта с подходящим механизмом. СЛ компонента 15.',
   'Готовый предмет также можно найти в обломках Кобольдзиллы или в мастерской Брантона Кварка. Это отдельная находка, а не добыча шестерён.');
  variant.blockedReason='В таблице изготовления предмет необычный, а в описании редкий. До расчёта зачарования мастер выбирает редкость. Цена в таблице относится к необычному варианту.';
 }
 if(source.id==='figurine-of-wondrous-power-marble-elephant'&&source.componentType==='beast'&&source.ingredientNames[0]==='tusks'){
  link('heliana:beast:tusk',99,138);
  variant.conditions.push('Таблица указывает бивни слона. Для бивня зверя СЛ компонента 10. Указатель связывает статуэтку с этой частью тела.');
  variant.blockedReason='В рецепте использовано множественное число без количества. Указатель даёт название компонента в единственном числе. До списания мастер подтверждает количество бивней.';
 }
}
