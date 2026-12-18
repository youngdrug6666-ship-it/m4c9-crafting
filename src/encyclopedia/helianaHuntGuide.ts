import {broodmotherParts,broodmotherContactRules} from '../rulesets/helianaBroodmother';
import {helianaSpecialHuntVariants} from '../rulesets/helianaSpecialHunts';
import {helianaAlloyTerrainDc} from '../rulesets/helianaMundaneGathering';
import type {ComponentGuide} from './helianaComponentGuide';

const terrainNames:Record<keyof typeof helianaAlloyTerrainDc,string>={
 arctic:'Арктика',coast:'Побережье',desert:'Пустыня',forest:'Лес',grassland:'Равнина',
 hill:'Холмы',jungle:'Джунгли',mountain:'Горы',swamp:'Болото','the-low':'Подземье',urban:'Город',
};
export function resourceGuide(dc:number[],raw:string,refined:string,processed:boolean):ComponentGuide {
 const terrain=(Object.keys(helianaAlloyTerrainDc) as (keyof typeof terrainNames)[]).map((key,i)=>terrainNames[key]+' — '+dc[i]);
 return {pages:[103,104],terrain,summary:processed
   ? 'Для одной единицы продукта требуется одна единица сырья «'+raw+'». При наличии оборудования продукт можно получить сразу при сборе или обработать запас позже.'
   : 'За 8 часов сделайте проверку, обычно Природы или Выживания. При успехе вы получите 5 единиц и ещё 5 за каждое очко сверх СЛ. При провале добычи нет. Из каждой единицы можно получить «'+refined+'».'};
}
export function huntGuide(name:string,page:number,dc:number,maximum:number|null,part:string):ComponentGuide {
 const limit=part==='membrane' && maximum===null?'Предел равен числу граней выбранной формы. '+Object.values(helianaSpecialHuntVariants.polyhedrooze).map(v=>v.label+' — '+v.sides).join(', ')+'.'
   :maximum===null?'В таблице нет числового предела.':'С одного существа можно извлечь до '+maximum+' шт.';
 return {pages:[page],summary:name+'. Каждая единица увеличивает накопительную СЛ на '+dc+'. '+limit,
   hazard:part==='lifespark'?'Если извлечение начато, но не завершено, Мастер может применить особую способность донора ко всем участникам разделки.':undefined};
}
export function broodGuide(part:string):ComponentGuide {
 const pages=[361,365,367,530,532];
 const condition='Первое тело уже сгнило. Добычу получают после возрождения Праматери.';
 if(part==='detached-eye')return {pages,summary:condition+' Отделившийся глаз забирают отдельно при СЛ 0. Он не увеличивает сложность извлечения остальных частей.'};
 const rule=broodmotherParts[part as keyof typeof broodmotherParts];
 const risks=Object.entries(broodmotherContactRules).map(([level,v])=>level+'-й уровень — СЛ '+v.handlingDc+' и '+v.saveDc+', урон '+v.damage+', яиц '+v.eggs);
 return {...huntGuide('Праматерь',367,rule.componentDc,rule.available,part),pages,
   hazard:condition+' Каждый участник проверяет Ловкость (Ловкость рук), при контакте совершает спасбросок Телосложения. При провале — болезнь и некротический урон за первый час, при провале на 5 и больше — также яйца. СЛ указаны в порядке проверок. '+risks.join(' · ')+'.'};
}
