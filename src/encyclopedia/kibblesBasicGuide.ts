import {basicCovers,basicMaterials,basicSizes,kibblesBasicPlan,kibblesMeatGrades} from '../rulesets/kibblesBasic';
import type {ComponentGuide} from './helianaComponentGuide';

export function basicYieldGuide(id:string):ComponentGuide|undefined {
 const grade=kibblesMeatGrades.find(g=>g.id===id);
 const material=grade?basicMaterials.meat.id:id;
 if(!Object.values(basicMaterials).some(m=>m.id===material))return;
 const plant=material===basicMaterials.produce.id;
 const food=plant||material===basicMaterials.meat.id;
 const rows:string[]=[];
 for(const size of basicSizes){
  for(const cover of basicCovers){
   const {dc,yields}=kibblesBasicPlan(size,cover,plant);
   const item=yields.find(y=>y.id===material);
   if(!item||dc===null)continue;
   const quantity=item.dice?item.dice+'к'+item.sides:String(item.fixed);
   rows.push(size+' — СЛ '+dc+', '+quantity+' шт.');
   break;
  }
 }
 const condition=plant?'Источник — растения.':food?'Количество мяса зависит от размера существа.':'Покров должен соответствовать анатомии существа.';
 const upgrade=grade?' При ПО от '+grade.minCr+' можно заменить до половины обычного мяса. Для этого СЛ повышается на '+grade.extraDc+'. Если достигнута только базовая СЛ, мясо остаётся обычным.':'';
 return {pages:[17,20],summary:condition+' Базовая добыча по размеру. '+rows.join(' ')+upgrade};
}

import {kibblesCoverModifiers,kibblesResistantCovers,kibblesSturdyCovers} from '../rulesets/kibblesBasic';

export function specialCoverGuide(id:string):ComponentGuide|undefined {
 const part=kibblesResistantCovers.find(x=>x.id===id);
 const kind=part?.kind??(kibblesSturdyCovers.some(x=>x.id===id)?'sturdy':undefined);
 if(kind!=='sturdy'&&kind!=='dragon'&&kind!=='resistant')return;
 const cover=id.endsWith('-hide')?'Шкура':'Чешуя';
 const rows:string[]=[];
 for(const size of basicSizes){
  const {dc,yields}=kibblesBasicPlan(size,cover,false);
  const piece=yields.find(y=>y.id===(cover==='Шкура'?basicMaterials.hide.id:basicMaterials.scales.id));
  if(!piece||dc===null||(!piece.dice&&piece.fixed<2))continue;
  const amount=piece.dice?'до половины от '+piece.dice+'к'+piece.sides:'до '+Math.floor(piece.fixed/2)+' шт.';
  rows.push(size+' — СЛ '+(dc+kibblesCoverModifiers[kind].extraDc)+', '+amount);
 }
 return {pages:[20],summary:'Итоговая СЛ и предел замены по размеру. '+rows.join(' · ')+'. Доли округляйте вниз. Если достигнута только базовая СЛ, покров остаётся обычным.'};
}
