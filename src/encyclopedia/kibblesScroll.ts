import recipes from '../publicData/kibbles.json';
import type {ComponentGuide} from './helianaComponentGuide';

// Кибблз, с. 61, 97–98. Только свитки из проверенных формул зачарования.
const scrolls=new Map(recipes.filter(r=>r.page>=62&&r.page<=83&&r.tool==='Интеллект (Магия)')
 .flatMap(r=>r.ingredients.filter(i=>/^Свиток /i.test(i.name)).map(i=>[i.materialId,i.name] as const)));
export function scrollGuide(id:string,name:string):ComponentGuide|undefined {
 if(scrolls.get(id)!==name)return;
 return {pages:[61,97,98],scroll:true,summary:'Свиток задаёт магическую формулу зачарования. Его можно написать инструментами каллиграфа, если вам известна формула этого заклинания. Материалы, СЛ и длительность зависят от уровня заклинания.'};
}

// Уровень определяется выбранным заклинанием, а не редкостью создаваемого предмета.
export const scrollTiers=[
 ['Обычная',15,0.1],['Необычная',40,40],['Редкая',200,200],
 ['Очень редкая',2000,2000],['Легендарная',5000,5000],
] as const;
export const scrollLevels=[
 // категория компонентов, чернила, проверки, СЛ, редкость свитка, цена
 [0,1,1,12,'Обычный',20],
 [0,1,1,12,'Необычный',65],
 [0,2,1,14,'Необычный',90],
 [1,1,2,14,'Редкий',250],
 [1,2,2,14,'Редкий',300],
 [2,1,2,15,'Редкий',1200],
 [2,2,2,16,'Редкий',1500],
 [3,1,4,17,'Очень редкий',12000],
 [3,2,4,18,'Очень редкий',14000],
 [4,1,12,20,'Легендарный',40000],
] as const;
export function scrollTerms(level:number){
 if(!Number.isInteger(level)||level<0||level>=scrollLevels.length)return;
 const [tier,ink,checks,dc,rarity,price]=scrollLevels[level];
 const [componentRarity,inkGp,parchmentGp]=scrollTiers[tier];
 return {ink,checks,dc,rarity,price,componentRarity,inkGp,parchmentGp,essence:level===0?0:1,hours:checks*2};
}
