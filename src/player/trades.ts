import type {PlayerRecord} from './catalog';
export const tools={
 alchemist:'Инструменты алхимика', herbalist:'Набор травника', poison:'Инструменты отравителя', brewer:'Инструменты пивовара',
 leather:'Инструменты кожевника',cook:'Инструменты повара',mason:'Инструменты каменщика',smith:'Инструменты кузнеца',carpenter:'Инструменты плотника',potter:'Инструменты гончара',glass:'Инструменты стеклодува',jeweler:'Инструменты ювелира',weaver:'Инструменты ткача',wood:'Инструменты резчика по дереву',shoe:'Инструменты сапожника',tinker:'Инструменты ремонтника',land:'Наземный транспорт',water:'Водный транспорт',map:'Инструменты картографа',navigator:'Инструменты навигатора',calligrapher:'Инструменты каллиграфа',painter:'Инструменты художника',disguise:'Набор для грима',forgery:'Набор для фальсификации',thief:'Воровские инструменты',music:'Музыкальный инструмент',game:'Игровой набор'
};
export type Tool=keyof typeof tools;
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
 return Math.max(minimum,value*(100+(b==='life'?1:-1)*balance[b])/100);
}
export function recipeTool(r:PlayerRecord):Tool|undefined{
 const label=r.facts?.find(f=>['Инструменты','Профессия'].includes(f.label))?.value.toLowerCase();
 if(!label)return;
 return ({'алхимик':'alchemist','инструменты алхимика':'alchemist','кожевник':'leather','кузнец':'smith','жестянщик':'tinker'} as Record<string,Tool>)[label];
}
export function recipeTime(r:PlayerRecord){
 if(r.blocked||recipeTool(r)!=='alchemist'||!/(^| )(зелье|противоядие|яд)( |$)/i.test(r.name))return;
 const time=r.facts?.find(f=>['Время','Базовое время изготовления'].includes(f.label))?.value.match(/^([0-9.,]+) (ч|раб\. нед\.)$/);
 if(!time)return;
 const original=Number(time[1].replace(',','.'));
 const total=adjust(original,'time',r.source==='kibbles-ru'?2:0);
 if(!total||total===original)return;
 return {original,total,unit:time[2]};
}
