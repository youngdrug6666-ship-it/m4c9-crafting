import { privateTable } from "../privateRuntime/tables";
import type {InventoryLine,WorkspaceState} from '../types/catalog';
import {updateLine} from '../features/engine';

// Vol2 PDF85: a distinct tool identity; no implied compatibility with Vol1 stock.
export const hamundV2SpiritPaperId='hamund-v2-tool-spirit-paper';
export const isV2SpiritPaper=(e:InventoryLine)=>e.materialId===hamundV2SpiritPaperId&&e.ruleSetId==='hamund-v2'&&e.sourceBookId==='hamund-v2-ru'&&e.unit==='лист';
export function v2SpiritPaperStock(state:WorkspaceState,campaignId:string):number{
 return state.campaigns.find(c=>c.id===campaignId)?.entries.find(isV2SpiritPaper)?.quantity??0;
}
/** Manual count reconciliation, not an invented recipe or automatic gold purchase. Repeating a count never doubles it. */
export function setV2SpiritPaperStock(state:WorkspaceState,campaignId:string,quantity:number):WorkspaceState{
 if(!Number.isInteger(quantity)||quantity<0)throw new Error('Укажите целое неотрицательное число чистых листов');
 if(!state.campaigns.some(c=>c.id===campaignId))throw new Error('Выберите кампанию');
 if(v2SpiritPaperStock(state,campaignId)===quantity)return state;
 return updateLine(state,campaignId,{materialId:hamundV2SpiritPaperId,materialName:'Духовная бумага · том2',quantity,unit:'лист',ruleSetId:'hamund-v2',sourceBookId:'hamund-v2-ru',note:privateTable<string>("src/rulesets/hamundV2SpiritPaper.ts#text@ce3eaf3759487608")});
}
