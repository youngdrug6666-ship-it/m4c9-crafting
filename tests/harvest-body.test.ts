import {test,expect} from 'vitest';
import {createCampaign,emptyWorkspace} from '../src/features/engine';
import {recordBody,checkBody} from '../src/features/harvestBody';
import {recordKibblesHarvest} from '../src/rulesets/kibblesRemains';
import {installPublicRuntime} from '../src/privateRuntime/tables';
installPublicRuntime();
const {parseWorkspace,exportWorkspace}=await import('../src/storage/workspace');

const start=createCampaign(emptyWorkspace(),'a','Группа');
const stamp={body:'one',donor:'dragon',system:'kibbles'} as const;
function apply(state:typeof start,id:string,method:string){
 const next=recordKibblesHarvest(state,'a',id,method,'Добыча','10 минут',new Date().toISOString(),[{id:'kibbles-hide',name:'Шкура',quantity:1}]);
 return recordBody(state,next,'a',stamp);
}
test('Два разных способа Кибблза сохраняются, повтор не начисляет добычу',()=>{
 const first=apply(start,'1','kibbles-basic');
 const saved=parseWorkspace(exportWorkspace(first));
 expect(()=>apply(saved,'2','kibbles-basic')).toThrow(/уже/);
 const second=apply(saved,'3','kibbles-exotic');
 expect(second.campaigns[0].entries[0].quantity).toBe(2);
 expect(saved.campaigns[0].entries[0].quantity).toBe(1);
 expect(()=>apply(second,'4','kibbles-remains')).toThrow();
});
test('Разрешение мастера не снимает защиту от повторов',()=>{
 const {history}=apply(start,'1','kibbles-exotic').campaigns[0];
 const other={...stamp,system:'heliana',method:'heliana'} as const;
 expect(checkBody(history,other)).toBeTruthy();
 expect(checkBody(history,{...other,override:true})).toBeUndefined();
 expect(checkBody(history,{...stamp,method:'kibbles-exotic',override:true})).toBeTruthy();
 expect(checkBody(history,{...other,body:'two'})).toBeUndefined();
});
