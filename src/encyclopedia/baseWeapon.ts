import data from './baseWeaponProfiles.json';
import overrides from './baseWeaponOverrides.json';
import type {SourceReference} from './types';
export interface BaseWeaponProfile {
 id:string;name:string;englishName:string;category:'simple-melee'|'simple-ranged'|'martial-melee'|'martial-ranged';
 purchasePrice:{amount:number;currency:'gp'|'sp'|'cp'};damage:string|null;damageType:'bludgeoning'|'piercing'|'slashing'|null;
 weightLb:number|null;properties:string[];normalRangeFt:number|null;longRangeFt:number|null;versatileDamage:string|null;references:SourceReference[];
}
export const baseWeaponProfiles=data as BaseWeaponProfile[];
const byId=new Map(baseWeaponProfiles.map(profile=>[profile.id,profile]));
export function findBaseWeaponProfiles(ids:readonly string[]=[]):BaseWeaponProfile[]{
 return [...new Set(ids)].flatMap(id=>{const p=byId.get(id);return p?[p]:[];});
}
const exact=overrides as Record<string,string[]>;
export function resolveBaseWeaponIds(fallback:readonly string[]=[],identities:readonly string[]=[]):readonly string[]{
 for(const id of identities){const choice=exact[id];if(choice)return choice.every(p=>fallback.includes(p))?choice:[];}
 return fallback;
}
export const weaponPropertyNames:Record<string,string>={ammunition:'Боеприпас',finesse:'Фехтовальное',heavy:'Тяжёлое',light:'Лёгкое',loading:'Перезарядка',reach:'Досягаемость',special:'Особое',thrown:'Метательное','two-handed':'Двуручное',versatile:'Универсальное'};
export const weaponPropertyRules:Record<string,string>={
 ammunition:'Для дальнобойной атаки нужен боеприпас, расходуемый при каждой атаке. Его извлечение входит в атаку; для заряжания одноручного оружия нужна свободная рука. Потратив 1 минуту на поиск после боя, можно вернуть половину израсходованных боеприпасов. В рукопашной такое оружие считается импровизированным; пращу для такой атаки нужно зарядить.',
 finesse:'Для бросков атаки и урона можно выбрать Силу или Ловкость. В обоих бросках используется одна и та же выбранная характеристика.',
 heavy:'Существа Маленького размера совершают атаки этим оружием с помехой.',
 light:'Лёгкое оружие удобно для боя с оружием в каждой руке. Остальные правила боя двумя оружиями продолжают действовать.',
 loading:'При атаке действием, бонусным действием или реакцией можно выпустить только один боеприпас независимо от обычного числа атак.',
 reach:'Оружие увеличивает досягаемость на 5 футов для атак им и определения досягаемости атак по возможности.',
 thrown:'Оружие можно метать для дальнобойной атаки. Для метания рукопашного оружия используются та же характеристика атаки и урона, что и в ближнем бою; фехтовальное оружие сохраняет выбор Силы или Ловкости.',
 'two-handed':'Для атаки оружием нужны две руки.',
 versatile:'Оружием можно атаковать одной или двумя руками; при рукопашной атаке двумя руками используется указанный дополнительный кубик урона.',
};
export function specialWeaponRules(profile:BaseWeaponProfile):string[]{
 if(profile.id==='lance')return ['Атаки по целям в пределах 5 футов совершаются с помехой. Если вы не верхом, для использования длинного копья нужны две руки.'];
 if(profile.id==='net')return ['Попадание опутывает существо Большого или меньшего размера до освобождения. Сеть не действует на бесформенных существ и существ Огромного или большего размера.','Существо может действием совершить проверку Силы СЛ 10, освобождая себя или другое существо в пределах досягаемости. Нанесение сети с КД 10 не менее 5 рубящего урона также освобождает цель, не причиняя ей вреда, и уничтожает сеть.','При использовании действия, бонусного действия или реакции для атаки сетью можно совершить лишь одну атаку независимо от их обычного числа.'];
 return [];
}
