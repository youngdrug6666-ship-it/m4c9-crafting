import type {Tool} from './trades';

// Standard PHB 2014 backgrounds only. Variants and customised choices stay manual.
export const artisanTools:readonly Tool[]=['alchemist','brewer','calligrapher','carpenter','map','shoe','cook','glass','jeweler','leather','mason','painter','potter','smith','tinker','weaver','wood'];
export type Background={name:string;fixed:Tool[];artisan?:boolean};
export const backgrounds:Background[]=[
 {name:'Артист',fixed:['disguise','music']},
 {name:'Беспризорник',fixed:['disguise','thief']},
 {name:'Благородный',fixed:['game']},
 {name:'Гильдейский ремесленник',fixed:[],artisan:true},
 {name:'Моряк',fixed:['navigator','water']},
 {name:'Мудрец',fixed:[]},
 {name:'Народный герой',fixed:['land'],artisan:true},
 {name:'Отшельник',fixed:['herbalist']},
 {name:'Преступник',fixed:['game','thief']},
 {name:'Прислужник',fixed:[]},
 {name:'Солдат',fixed:['game','land']},
 {name:'Чужеземец',fixed:['music']},
 {name:'Шарлатан',fixed:['disguise','forgery']}
];
export function backgroundTools(bg:Background,choice?:Tool){
 return bg.artisan&&choice&&artisanTools.includes(choice)?[...bg.fixed,choice]:bg.fixed;
}
export function backgroundsFor(tool:Tool){
 return backgrounds.filter(b=>backgroundTools(b,tool).includes(tool)).map(b=>b.name).join(', ')+
  (artisanTools.includes(tool)?' · одно ремесло на выбор':tool==='game'?' · один набор':tool==='music'?' · один инструмент':'');
}

// PHB 2014, chapter 4. The choices supplement the character, they never erase custom skills.
export const training:Record<string,[string,string,string]>={
 'Артист':['Акробатика','Выступление','757-entertainer'],
 'Беспризорник':['Ловкость рук','Скрытность','758-urchin'],
 'Благородный':['История','Убеждение','759-noble'],
 'Гильдейский ремесленник':['Проницательность','Убеждение','760-guild-artisan'],
 'Моряк':['Атлетика','Восприятие','761-sailor'],
 'Мудрец':['История','Магия','762-sage'],
 'Народный герой':['Выживание','Уход за животными','763-folk-hero'],
 'Отшельник':['Медицина','Религия','764-hermit'],
 'Преступник':['Обман','Скрытность','765-criminal'],
 'Прислужник':['Проницательность','Религия','766-acolyte'],
 'Солдат':['Атлетика','Запугивание','767-soldier'],
 'Чужеземец':['Атлетика','Выживание','768-outlander'],
 'Шарлатан':['Ловкость рук','Обман','769-charlatan']
};
