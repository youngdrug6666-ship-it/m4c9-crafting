import raw from './anatomyProfiles.json?raw';
import type {PlayerRecord} from '../player/catalog';

export const anatomyLabels={
 confirmed:'Анатомия подтверждена',plausible:'Есть основания',decision:'Решает мастер',
 unknown:'Недостаточно данных',excluded:'Неприменимо',
};
export type AnatomyStatus=keyof typeof anatomyLabels;
type Profile={type?:string;body:string;parts:Record<string,[AnatomyStatus,string]>};
export const profiles:Record<string,Profile>=JSON.parse(raw);
const reasons:Record<string,string>={
 furred:'Ориентир — обычное строение этого млекопитающего. Проверьте конкретную форму и сохранность туши.',
 bird:'Ориентир — строение птицы этого вида. Особенности конкретного существа важнее общей оценки.',
 arthropod:'Ориентир — строение членистоногого. Уточните пригодность наружного покрова у мастера.',
 snake:'Ориентир — строение змеи. Наличие ядовитой железы проверяется отдельно.',
 marine:'Ориентир — строение морского млекопитающего. Уточните особенности конкретного существа.',
 type:'Часть встречается в таблице этого типа. Наличие у конкретного существа не подтверждено.',
 attack:'В атаках существа упоминается эта часть тела. Проверьте её наличие и пригодность после смерти.',
 skeletal:'Учитывайте строение скелета. Мягкие ткани нельзя считать обычной добычей.',
 incorporeal:'В характеристиках есть бестелесное перемещение. Для бестелесной формы обычные органы не предполагаются.',
 special:'Наличие или сохранность этого компонента мастер проверяет отдельно.',
 construct:'Уточните материал и устройство конструкта. Обычная анатомия живого существа не предполагается.',
 elemental:'Сверьте стихию и физическую форму существа. Состав останков определяет мастер.',
};
export function anatomyStatus(donor:PlayerRecord,part:PlayerRecord){
 const profile=profiles[donor.id];
 const [system,type,key]=part.id.split(':');
 if(!profile||type!==profile.type||system!=='heliana'||!Object.hasOwn(profile.parts,key))return;
 const [status,reason]=profile.parts[key];
 return {status,reason:status==='confirmed'?'В таблице Хамунда есть соответствующая часть тела. Это не разрешает заменять материалы разных систем.':reasons[reason],
   evidence:status==='confirmed'?reason:undefined};
}
