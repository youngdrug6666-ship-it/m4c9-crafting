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
