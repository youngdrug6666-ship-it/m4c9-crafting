import {expect,test} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {installPublicRuntime} from '../src/privateRuntime/tables';

test('В каждом блюде пороги изъянов и преимуществ соответствуют таблице Хелианы',async()=>{
 installPublicRuntime();
 const {MealOutcomes}=await import('../src/pages/CookingReferencePage');
 const {helianaDishes,helianaCookingDc}=await import('../src/rulesets/helianaCooking');
 expect(helianaDishes.length).toBeGreaterThan(0);
 for(const dish of helianaDishes){
  const dc=helianaCookingDc(dish);
  for(const tier of [0,1,2,3]){
   const html=renderToStaticMarkup(createElement(MealOutcomes,{dc,tier}));
   expect(html).toContain('до '+(dc-13)+' включительно');
   for(const [offset,label] of [[-12,'3 изъяна'],[-8,'2 изъяна'],[-4,'1 изъян']] as const){
    expect(html).toContain((dc+offset)+'–'+(dc+offset+3)+'</dt><dd>'+label);
   }
   expect(html.match(/<dd>/g)?.length).toBe(5+tier);
   expect(html).toContain('от '+(dc+[0,5,9,13][tier])+'</dt><dd>'+['Без изъянов и преимуществ','1 преимущество','2 преимущества','3 преимущества'][tier]);
  }
 }
});
test('Переход из подбора не даёт отсутствующую эссенцию, трофей или замену',async()=>{
 installPublicRuntime();
 const {mealPreset}=await import('../src/pages/CookingReferencePage');
 const {helianaDishes,helianaCookingTiers}=await import('../src/rulesets/helianaCooking');
 for(const d of helianaDishes){
  for(const essence of ['','deific','unknown']){
   const state=mealPreset(d,new URLSearchParams({essence,part0:'',part1:'unlisted'}),[]);
   expect(state.tier).toBe(-1);
   expect(state.parts).toEqual({});
   expect(state.missingTrophy).toBe(!!d.boss);
  }
  for(const [tier,essence] of helianaCookingTiers.entries()){
   const state=mealPreset(d,new URLSearchParams({essence,part0:d.boss??''}),[]);
   expect(state.tier).toBe(tier);
   expect(state.missingTrophy).toBe(false);
  }
  expect(mealPreset(d,new URLSearchParams(),[]).tier).toBe(0);
 }
});
