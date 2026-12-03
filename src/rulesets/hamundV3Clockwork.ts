import { privateTable } from "../privateRuntime/tables";
import type { OperationRecord, WorkspaceState } from '../types/catalog';
import { v3CorpseKeys } from './hamundV3Corpse';

export const v3Clockworks = new Set(['bronze-scout','iron-cobra','oaken-bolter','stone-defender']
  .map(id=>'hamund-v3-'+id));

export function recordV3ClockworkLifecycle(state: WorkspaceState, campaignId: string, monsterId: string,
  marker: string, event: 'repaired'|'destroyed', now: string): WorkspaceState {
  const {clockwork}=v3CorpseKeys(campaignId,marker);
  const campaign=state.campaigns.find(c=>c.id===campaignId);
  const saved=campaign?.history.find(record=>record.id===clockwork&&record.subjectId===monsterId&&record.outcome==='success');
  if (!campaign || !saved || !v3Clockworks.has(monsterId)) throw new Error('Сначала сохраните пригодный механизм с этой отметкой');
  const id=clockwork+':'+event;
  if (campaign.history.some(record=>record.id===id)) return state;
  if (event==='destroyed'&&!campaign.history.some(record=>record.id===clockwork+':repaired')) {
    throw new Error('Сначала отметьте завершение ремонта');
  }
  const record:OperationRecord={id,kind:'harvest',campaignId,subjectId:monsterId,outcome:'success',timestamp:now,changes:[],
    summary:event==='repaired'
      ? 'Ремонт завершён · механизм служит первому существу, которое увидел · EN PDF 14'
      : privateTable<string>("src/rulesets/hamundV3Clockwork.ts#text@ffa695851960e46f")};
  return {...state,campaigns:state.campaigns.map(c=>c===campaign?{...c,history:[record,...c.history]}:c)};
}

export function recordV3ClockworkSalvage(state: WorkspaceState, campaignId: string, monsterId: string,
  corpseMarker: string, roll: number, hitDice: number, now: string): WorkspaceState {
  if (!v3Clockworks.has(monsterId) || !Number.isInteger(roll) || roll < 1 || roll > 20 ||
      !Number.isSafeInteger(hitDice) || hitDice < 1) throw new Error('EN PDF 14: проверьте существо, бросок к20 и число Костей Хитов');
  const keys = v3CorpseKeys(campaignId,corpseMarker);
  const campaign = state.campaigns.find(c=>c.id===campaignId);
  if (!campaign) throw new Error('Выберите кампанию');
  const prior = campaign.history.find(record=>record.id===keys.clockwork);
  if (prior) {
    if (prior.subjectId!==monsterId) throw new Error('Отметка уже принадлежит другому механизму');
    return state;
  }
  if (campaign.history.some(record=>record.id===keys.table||record.id===keys.unlisted)) {
    throw new Error('Этот механизм уже разделан');
  }
  const success = roll >= 18;
  const record: OperationRecord = {id:keys.clockwork,kind:'harvest',campaignId,subjectId:monsterId,
    outcome:success?'success':'failure',timestamp:now,changes:[],
    summary:success
      ? `Механизм пригоден для ремонта · к20: ${roll} · ${hitDice} КХ · материалы 300 зм, работа жестянщика отдельно · EN PDF 14`
      : `Механизм непригоден для ремонта · к20: ${roll} · обычная разделка доступна · EN PDF 14`,
    ...(success?{duration:`${hitDice} нед. ремонта`}:{})};
  return {...state,campaigns:state.campaigns.map(c=>c===campaign?{...c,history:[record,...c.history]}:c)};
}
