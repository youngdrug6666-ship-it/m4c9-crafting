import type {InventoryLine, WorkspaceState} from '../types/catalog';
import {lineKey, updateLine} from './engine';

export function recordMaterialTrade(state: WorkspaceState, campaignId: string, id: string, direction: 'sell'|'buy',
  material: Pick<InventoryLine,'materialId'|'materialName'|'ruleSetId'|'sourceBookId'|'unit'|'instance'>,
  quantity: number, unitPriceGp: number, timestamp: string): WorkspaceState {
  if (state.campaigns.some(campaign=>campaign.history.some(operation=>operation.id===id))) return state;
  const campaign = state.campaigns.find(row=>row.id===campaignId);
  if (!campaign) throw new Error('Кампания не найдена.');
  const totalGp = quantity * unitPriceGp;
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitPriceGp) || unitPriceGp < 0 || !Number.isFinite(totalGp)) {
    throw new Error('Проверьте количество и цену.');
  }
  const line = campaign.entries.find(row=>lineKey(row)===lineKey(material));
  if (material.instance && (direction !== 'sell' || quantity !== 1 || !line?.instance)) throw new Error('Выберите существующий экземпляр для продажи.');
  const delta = direction === 'sell' ? -quantity : quantity;
  const balance = (line?.quantity ?? 0) + delta;
  if (balance < 0) throw new Error('В общем запасе недостаточно материала.');
  const next = updateLine(state,campaignId,{...(line ?? material),quantity:balance});
  const summary = (direction === 'sell' ? 'Продажа' : 'Покупка')+' · '+(material.materialName ?? 'материал')+
    ' · '+totalGp.toLocaleString('ru-RU',{maximumFractionDigits:3})+' зм';
  return {...next,campaigns:next.campaigns.map(row=>row.id!==campaignId ? row : {...row,history:[{
    id,kind:'trade',campaignId,subjectId:material.materialId,outcome:'success',timestamp,summary,
    changes:[{materialId:material.materialId,materialName:material.materialName,unit:material.unit,quantity:delta,instance:line?.instance}],
  },...row.history]})};
}
