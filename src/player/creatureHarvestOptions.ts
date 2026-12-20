import {profiles} from '../encyclopedia/anatomyStatus';
import type {PlayerRecord} from './catalog';
import {harvestType} from '../encyclopedia/anatomy';
import {essenceTiers,helianaEssenceForCr} from '../rulesets/helianaHarvesting';
import type QuickHeliana from '../components/QuickHeliana';
const normalize=(s:string)=>s.trim().toLowerCase().replaceAll('ё','е');
function hasInlineHarvest(source:string):source is 'hamund-v1-ru'|'hamund-v2-ru'|'hamund-v3-ru'{
 return ['hamund-v1-ru','hamund-v2-ru','hamund-v3-ru'].includes(source);
}
export const sizeLabels: Record<string,string> = {
  tiny:'Крошечный',small:'Маленький',medium:'Средний',large:'Большой',huge:'Огромный',gargantuan:'Громадный',
};
const kibblesCreatureTables: Record<string, {method: 'remains' | 'exotic' | 'individual'; type: string}> = {
  humanoid:{method:'individual',type:'Гуманоид'},
  celestial:{method:'remains', type:'Небожитель'},
  fiend:{method:'remains', type:'Исчадие'},
  elemental:{method:'remains', type:'Элементаль'},
  dragon:{method:'exotic', type:'Дракон / Великан / Монстр'},
  giant:{method:'exotic', type:'Дракон / Великан / Монстр'},
  monstrosity:{method:'exotic', type:'Дракон / Великан / Монстр'},
  construct:{method:'exotic', type:'Конструкт'},
  aberration:{method:'exotic', type:'Аберрация'},
  undead:{method:'exotic', type:'Нежить'},
  plant:{method:'exotic', type:'Растение'},
};
export function creatureHarvestOptions(row: PlayerRecord) {
  const fixedSource = hasInlineHarvest(row.source) ? row.source : undefined;
  const type=harvestType(row.creatureType);
  const sizeLabel = normalize(row.size ?? '');
  const size = sizeLabel && (Object.keys(sizeLabels) as Parameters<typeof QuickHeliana>[0]["size"][]).find(key =>
    normalize(key) === sizeLabel || normalize(sizeLabels[key]) === sizeLabel);
  const [numerator, denominator = '1'] = row.challenge?.split('/') ?? [];
  const rating = numerator ? Number(numerator) / Number(denominator) : NaN;
  const challenge = Number.isFinite(rating) && rating >= 0 ? rating : undefined;
  const generic = profiles[row.id]?.body!=='snow'&&(fixedSource || row.source==='tracker');
  const kibblesTable = generic && profiles[row.id]?.body!=='incorporeal' && type && challenge !== undefined ? kibblesCreatureTables[type] : undefined;
  const essence = generic && type && size && challenge !== undefined && essenceTiers.length
    ? helianaEssenceForCr(challenge) : undefined;
  const basic=!!(generic&&size&&size!=='tiny'&&type&&!(type==='plant'&&size==='small')&&['beast','monstrosity','dragon','plant'].includes(type));
  return {generic,basic,fixedSource, type, size, challenge, kibblesTable, essence};
}

/** Only for untyped tracker entries. An effect using an actor token is not proof of a body. */
export function harvestLimit(row: Pick<PlayerRecord,'source'|'name'|'id'>) {
  if(row.source!=='tracker') return;
  if(profiles[row.id]?.body==='snow') return 'Симулякр при разрушении превращается в снег и лёд. Тела для обычной разделки не остаётся.';
  const name=row.name;
  if(name==='Планарное воплощение') return 'Сначала определите план и форму воплощения. От формы зависит тип существа. Уточните у мастера, что осталось после гибели.';
  if(/^(?:Взрывн(?:ая|ой) )?(?:огнемёт|защитник|силовая баллиста|мистическая пушка)$/iu.test(name))
    return 'Это устройство. Обсудите с мастером, какие детали уцелели. Таблицу разделки конструктов нельзя применять только из-за наличия у пушки хитов.';
  if(/^(?:.+ барьер|Столп|Стоячий камень|Воплощённый объект)$/.test(name))
    return 'Это объект. Свойства и количество пригодного материала зависят от того, из чего он создан и что уцелело. Их определяет мастер.';
  if(/^(?:Призрачное оружие - .+|Магическая рука|Щупальце глубин|Эхо|Двойник(?: жреца)?|(?:Стеклянная )?Рука)$/.test(name))
    return 'Это проявление способности или заклинания. Оно не подтверждает наличие отдельного тела. Не используйте тип и добычу создателя.';
  if(name.startsWith('Дух ')||name==='Симбионт')
    return 'Уточните у мастера, осталось ли самостоятельное тело и к какому типу оно относится. Тип призывателя или носителя для расчёта не подходит.';
  return 'Тип существа не указан. Сверьте его с характеристиками персонажа у мастера. Для таблиц добычи одного имени и показателя опасности недостаточно.';
}
