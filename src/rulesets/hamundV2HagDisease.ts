export const hagDiseaseSourcePdfPage = 30;
export const hagDiseaseSaveDc = 15;
export const isHamundV2Hag = (id: string) => id === 'hamund-v2-annis-hag' || id === 'hamund-v2-bheur-hag';

export interface HagDiseaseState {
  phase: 'infected' | 'recovering' | 'recovered';
  daysInfected: number;
  temporaryChanges: number;
  permanentChanges: number;
}

function passesHagSave(total: number): boolean {
  if (!Number.isFinite(total)) throw new Error('Укажите итог спасброска Телосложения');
  return total >= hagDiseaseSaveDc;
}

/** PDF 30: exposure follows ingestion or a harvesting attempt that recovered nothing. */
export function hagDiseaseOnExposure(total: number): HagDiseaseState | undefined {
  if (passesHagSave(total)) return undefined;
  return { phase: 'infected', daysInfected: 0, temporaryChanges: 1, permanentChanges: 0 };
}

/** Advance a single 24-hour interval. A recovery interval does not require a save. */
export function advanceHagDiseaseDay(state: HagDiseaseState, saveTotal?: number): HagDiseaseState {
  if (state.phase === 'recovered') return state;
  if (state.phase === 'recovering') {
    const temporaryChanges = Math.max(0, state.temporaryChanges - 1);
    return { ...state, temporaryChanges, phase: temporaryChanges ? 'recovering' : 'recovered' };
  }
  if (saveTotal === undefined) throw new Error('Нужен ежедневный спасбросок Телосложения');
  if (passesHagSave(saveTotal)) {
    return { ...state, phase: state.temporaryChanges ? 'recovering' : 'recovered' };
  }
  const daysInfected = state.daysInfected + 1;
  const changes = state.temporaryChanges + 1;
  const permanent = daysInfected % 7 === 0;
  return {
    phase: 'infected',
    daysInfected,
    temporaryChanges: permanent ? 0 : changes,
    permanentChanges: state.permanentChanges + (permanent ? changes : 0),
  };
}

export interface HagDiseaseCase {
  id: string;
  character: string;
  state: HagDiseaseState;
}

export function latestHagCases(history: readonly import('../types/catalog').OperationRecord[]) {
  const cases = new Map<string, HagDiseaseCase>();
  for (const operation of history) {
    const disease = operation.hagDisease;
    if (disease && !cases.has(disease.id)) cases.set(disease.id, disease);
  }
  return [...cases.values()];
}

export function recordHagDiseaseDay(workspace: import('../types/catalog').WorkspaceState,
  campaignId: string, caseId: string, previousId: string, operationId: string, timestamp: string, total?: number) {
  const campaign = workspace.campaigns.find(c => c.id === campaignId);
  const latest = campaign?.history.find(op => op.hagDisease?.id === caseId);
  if (latest?.id === operationId) return workspace;
  if (!latest?.hagDisease || latest.id !== previousId || workspace.campaigns.some(c=>c.history.some(h=>h.id===operationId))) {
    throw new Error('Запись болезни изменилась. Проверьте последний день');
  }
  if (latest.hagDisease.state.phase === 'recovered') return workspace;
  const disease = { ...latest.hagDisease, state: advanceHagDiseaseDay(latest.hagDisease.state, total) };
  return { ...workspace, campaigns: workspace.campaigns.map(c => c.id !== campaignId ? c : {
    ...c, history: [{
      id: operationId, campaignId, kind: 'hag-disease' as const, subjectId: caseId,
      outcome: 'success' as const, timestamp, summary: `Болезнь карги · ${disease.character} · PDF30`,
      changes: [], hagDisease: disease,
    }, ...c.history],
  }) };
}

export function recordHagIngestion(workspace: import('../types/catalog').WorkspaceState,
  campaignId: string, operationId: string, characterName: string, total: number, timestamp: string) {
  const character = characterName.trim();
  if (!character) throw new Error('Укажите имя персонажа');
  const disease = hagDiseaseOnExposure(total);
  const summary = `${character} · проглатывание жидкости карги · PDF30`;
  const prior = workspace.campaigns.flatMap(c => c.history).find(h => h.id === operationId);
  if (prior) {
    if (prior.campaignId !== campaignId || prior.kind !== 'hag-disease' ||
        prior.subjectId !== operationId || prior.summary !== summary ||
        prior.outcome !== (disease ? 'failure' : 'success')) throw new Error('ID операции принадлежит другому действию');
    return workspace;
  }
  if (!workspace.campaigns.some(c=>c.id===campaignId)) throw new Error('Кампания не найдена');
  return { ...workspace, campaigns: workspace.campaigns.map(c => c.id !== campaignId ? c : {
    ...c, history: [{
      id: operationId, campaignId, kind: 'hag-disease' as const, subjectId: operationId,
      outcome: disease ? 'failure' as const : 'success' as const, timestamp, summary, changes: [],
      ...(disease ? { hagDisease: { id: operationId, character, state: disease } } : {}),
    }, ...c.history],
  }) };
}
