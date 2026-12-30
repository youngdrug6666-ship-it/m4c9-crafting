import type {Artisan} from './artisans';
import {trades,adjust,benefitSummary,missing,type Tool,type Benefit} from './trades';
import type {WorkspaceState,OperationRecord} from '../types/catalog';

export type Practice={title:string;aim:string;safeguard:string;choices:Benefit[];tool:Tool};
export const practice:Practice[]=[
 {title:'Подготовить растительный состав',aim:'Сравнить сырьё и уточнить, какую часть растения нужно обработать и как её сохранить.',safeguard:'Мастер подтвердил растительное происхождение. Только подготовка до варки.',choices:['time'],tool:'herbalist'},
 {title:'Разобрать сложный состав',aim:'При успехе мастер раскрывает одно свойство смеси. Не даёт формулу и не заменяет опознание магии.',safeguard:'Для варки выделите обычные расходники или отдельную стадию подготовки. Готовую скидку из мастерской второй раз не применять.',choices:['cost','time'],tool:'alchemist'},
 {title:'Законсервировать настойку',aim:'Подобрать способ настаивания и тару для немагической смеси.',safeguard:'Только готовая партия с исходным сроком. Эффект зелья не продлевается.',choices:['life'],tool:'brewer'},
 {title:'Сохранить шкуру',aim:'Выделка и защита шкуры перед перевозкой. При успехе мастер уточняет, что удастся сохранить.',safeguard:'Только физическая обработка уже снятой шкуры. Не изменяет добычу.',choices:['time'],tool:'leather'},
 {title:'Проверить и сохранить трофей',aim:'Выявить порчу или опасность. В рацион идёт только сырьё, прямо подходящее к рецепту.',safeguard:'Нужен установленный срок хранения. Яд не обезвреживается. Выход трофеев не меняется.',choices:['life'],tool:'cook'},
 {title:'Осмотреть или отремонтировать укрепление',aim:'Найти слабое место и определить подходящий материал для ремонта.',safeguard:'Только немагическая конструкция. Экономия относится к ремонту, прочность не меняется.',choices:['time','cost'],tool:'mason'},
 {title:'Изготовить немагическую тару',aim:'Подобрать стекло и выдуть флакон. Мастер задаёт отдельный этап подготовки.',safeguard:'Нужны заготовка и нагрев. Сохраняйте все проверки и минимальное время по книге. Нельзя заменить зачарованный флакон.',choices:['time'],tool:'glass'},
 {title:'Подготовить кристалл или линзу',aim:'Проверить посадку, отшлифовать линзу или вставку фокусировки.',safeguard:'Только физическая деталь. Самоцвет и зачарование оплачиваются полностью.',choices:['time'],tool:'jeweler'},
 {title:'Подготовить одежду',aim:'Выкроить основу для мантии и подогнать отделку к зачарованию.',safeguard:'Только немагический этап. Обязательные основы и редкие украшения без скидки.',choices:['time','cost'],tool:'weaver'},
 {title:'Подготовить полевую кухню',aim:'Оценить порчу и выбрать способ консервации или подготовки кухни для похода.',safeguard:'Срок применим лишь к провизии с известным сроком. Время еды и эффекта не меняется. Лечение Занатара отдельно.',choices:['life','time'],tool:'cook'},
 {title:'Починить деревянную деталь',aim:'Подогнать древко или рукоять и определить трещины в древесине.',safeguard:'Нужны древесина и исходное изделие. Характеристики оружия не меняются.',choices:['time'],tool:'wood'},
 {title:'Починить снаряжение',aim:'Восстановить ремень, чехол или обувь перед следующим переходом.',safeguard:'Только ремонт с материалами. Не даёт дополнительных часов пути без условий Занатара.',choices:['time'],tool:'shoe'},
 {title:'Провести полевой ремонт',aim:'Локализовать поломку механизма, телеги или лодки и подобрать запчасти.',safeguard:'Требуется владение именно этим транспортом. КД и хиты автоматически не меняются.',choices:['time'],tool:'tinker'},
 {title:'Проложить маршрут',aim:'По карте уточнить расстояние и при успехе узнать у мастера об одной особенности маршрута.',safeguard:'Есть карта и инструменты. Только определение маршрута. При помехе бросьте один к20.',choices:['advantage'],tool:'navigator'}
];
export type Work={trade:number;choice:Benefit;transport?:Tool;original?:number;floor?:number;dc?:number;check?:number;approved:boolean;subject:string;context?:string;mandatoryHours?:number};
export const practiceTools=(index:number):Tool[]=>index===13?['map','navigator']:[practice[index].tool];
export function workKey(subject:string){
 return subject.normalize('NFKC').toLowerCase().replaceAll('ё','е').trim().replace(/\s+/gu,' ')
}
export function practiceQuote(p:Artisan,w:Work){
 const row=practice[w.trade],t=trades[w.trade];
 if(!Number.isInteger(w.trade)||!row||p.enabled!==true||missing(t,p.known).length||!row.choices.includes(w.choice)||!t.benefits.includes(w.choice))throw Error('Сначала подтвердите владения и один подходящий бонус.');
 if(t.transport&&(!w.transport||!['land','water'].includes(w.transport)||!p.known.includes(w.transport)))throw Error('Проверьте владение транспортом.');
 if(w.dc!==undefined||w.check!==undefined||w.choice==='advantage'){
  if(!Number.isSafeInteger(w.dc)||!Number.isSafeInteger(w.check))throw Error('Нужны СЛ мастера и полный итог броска.');
 }
 const outcome=w.dc===undefined?'без проверки':w.check!>=w.dc?'успех':'провал';
 if(w.choice==='advantage')return {outcome,summary:'Маршрут · преимущество с разрешения мастера'};
 if(w.choice==='time'&&w.floor===undefined)throw Error('Введите обязательный минимум. Если его нет, укажите 0.');
 const value=adjust(w.original!,w.choice,w.choice==='time'?w.floor:0);
 if(!value)throw Error(w.choice==='cost'?'Цена должна быть положительной, в целых медных монетах.':'Укажите положительную исходную величину и допустимый минимум.');
 const unit=w.choice==='cost'?'зм':w.choice==='life'?'дн.':'ч';
 const mandatory=w.choice==='time'?w.mandatoryHours??0:0;
 if(!Number.isFinite(mandatory)||mandatory<0)throw Error('Проверьте время обязательных проверок.');
 const summary=benefitSummary(w.original!,value,unit);
 return {outcome,value,summary:mandatory?'Подготовка '+summary+' · с обязательными проверками от '+(mandatory+value).toLocaleString('ru-RU')+' ч':summary}
}
export function recordPractice(state:WorkspaceState,cid:string,id:string,p:Artisan,w:Work,now:string){
 const key=workKey(w.subject),subjectId='m4c9:practice:'+w.trade+':'+key;
 const old=state.campaigns.flatMap(c=>c.history).find(h=>h.id===id);
 if(old?.subjectId===subjectId&&old.campaignId===cid&&old.kind==='material-use')return state;
 const campaign=state.campaigns.find(c=>c.id===cid&&!c.archived);
 if(old||!id.trim()||state.selectedCampaignId!==cid||!campaign||w.approved!==true||!key||w.subject.length>100)throw Error('Подтвердите предмет, кампанию и условия вместе с мастером.');
 const quote=practiceQuote(p,w);
 if(!practiceTools(w.trade).every(tool=>p.held.includes(tool)))throw Error('Нужны физические инструменты для выбранной работы.');
 const repeated=campaign.history.some(h=>{
  if(h.kind!=='material-use'||h.outcome==='failure'||!h.subjectId.startsWith('m4c9:practice:'))return false;
  const saved=h.subjectId.split(':').slice(3).join(':')||h.summary.split(' · ')[3];
  return saved&&workKey(saved)===key
 });
 if(repeated)throw Error('Бонус к этой работе или партии уже записан. Для новой укажите другую метку.');
 if(quote.value!==undefined&&quote.value===w.original)throw Error('Минимум или округление не оставляют экономии. Сохраните книжные условия.');
 const op:OperationRecord={id,campaignId:cid,subjectId,kind:'material-use',timestamp:now,changes:[],outcome:quote.outcome==='провал'?'failure':'success',
 summary:['M4C9',trades[w.trade].name,practice[w.trade].title,w.subject.trim(),w.context,w.transport==='water'?'водный транспорт':w.transport==='land'?'наземный транспорт':'',quote.outcome==='провал'?'без выгоды':quote.summary,quote.outcome,w.dc!==undefined?w.check+' против СЛ '+w.dc:'','учёт сырья вручную'].filter(Boolean).join(' · ')};
 return {...state,campaigns:state.campaigns.map(c=>c.id===cid?{...c,history:[op,...c.history]}:c)}
}
