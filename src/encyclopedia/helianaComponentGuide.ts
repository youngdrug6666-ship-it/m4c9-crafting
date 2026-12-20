import {helianaTradeValue} from '../rulesets/helianaTrade';
import {helianaHarvestSuppliesGp} from '../rulesets/helianaHarvesting';

export function unitTrade(dc:number,tier?:Exclude<Parameters<typeof helianaTradeValue>[0],number>){
 if(!Number.isSafeInteger(dc)||dc<=0||(!tier&&![5,10,15,20,25].includes(dc)))return;
 const ordinary=helianaTradeValue(tier??dc,false);
 const supplied=helianaTradeValue(tier??dc,true);
 const supplies=helianaHarvestSuppliesGp([{componentDc:dc,started:true}]);
 return {ordinary,supplied,supplies};
}
import {helianaHarvestSkills,helianaAllowsSpellcastingHarvest} from '../rulesets/helianaHarvesting';
import {helianaElementalHarvestHazard} from '../rulesets/helianaHarvestHazards';
import {helianaEdibleKind} from '../rulesets/helianaCooking';
import {ingredientLabels} from '../data/helianaCookingLabels';
import {helianaCreatureTypeLabel} from '../data/helianaLabels';
import type {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';

type Component = ReturnType<typeof parseHelianaTypeHarvest>[number];
export interface ComponentGuide {
  trade?:ReturnType<typeof unitTrade>;
  purpose?:string;
  summary: string;
  hazard?: string;
  terrain?: string[];
  scroll?: boolean;
  valuation?: boolean;
  swordExample?: boolean;
  productionId?: string;
  sourceFormula?: {page:number; originalPages?:number[]; method?:string; check?:string; rarity?:string; use?:string; name:string; ingredients:string[]; hours:number; checks:number; dc:number; price:string; note?:string};
  requirement?: boolean;
  pages: number[];
}
const skills:Record<string,string> = {
  Arcana:'Магия', Survival:'Выживание', Religion:'Религия', Investigation:'Расследование',
  Medicine:'Медицина', Nature:'Природа',
};
const elementalEffects:Record<string,string> = {
  'Lightning Bolt':'Молния','Depth Charge':'Глубинный заряд',Fireball:'Огненный шар','Wind Wall':'Стена ветров',
};
function hazard(row:Component){
  if(!row.volatile)return;
  const elemental=helianaElementalHarvestHazard(row.materialId);
  if(elemental)return `При неудачной добыче Мастер может вызвать мгновенный эффект «${elementalEffects[elemental.effect]}» (СЛ ${elemental.dc}). Он затрагивает только участников разделки и сам не является заклинанием.`;
  if(row.materialId==='heliana:fey:psyche')return 'Если добычу начали, но не завершили, разделывающий совершает спасбросок Харизмы СЛ 15. При провале психика феи захватывает тело. Хозяин недееспособен, но сохраняет осознание происходящего. Фея не получает его знаний, классовых умений и владений. Одержимость прекращается при 0 хитов, добровольном уходе феи бонусным действием или её изгнании.';
  return 'Если добычу начали, но не завершили, Мастер может применить ко всем участникам разделки особую способность существа. СЛ спасброска и последствия берутся из характеристик донора.';
}
export function helianaComponentGuide(row:Component):ComponentGuide {
  const skill=skills[helianaHarvestSkills[row.creatureType]];
  const food=helianaEdibleKind(row);
  const uses=food ? `Кулинарная категория — ${ingredientLabels[food]}. ${row.marker.includes('+')?'Подходит также для ремесла.':'В таблице отмечен только как пищевой ингредиент.'}`
    :row.marker==='**'?'В этой книге используется только для предметов из частей чудовищ.':'В таблице не отмечен как пищевой ингредиент.';
  const casting=helianaAllowsSpellcastingHarvest(row.creatureType)?' При извлечении вместо Ловкости можно использовать базовую характеристику заклинаний.':'';
  return {
    trade:unitTrade(row.componentDc),
    purpose:food?'Кулинария · '+ingredientLabels[food]:row.marker==='**'?'Для предметов из частей чудовищ':undefined,
    summary:`Тип донора — ${helianaCreatureTypeLabel(row.creatureType)}. Оценка — Интеллект (${skill}), извлечение — Ловкость (${skill}).${casting} За каждую выбранную единицу прибавьте ${row.componentDc} к накопительной СЛ. ${uses}`,
    hazard:hazard(row),
    pages:[89,90,91,92,93,98,row.pdfPage,...(row.volatile?[95]:[])],
  };
}
