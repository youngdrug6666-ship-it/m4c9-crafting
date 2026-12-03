export interface Quest {
  pdfPage: number;
  column: number;
  ordinal: number;
  target: string;
  request: string;
  reward: string;
  candidateHarvestIds: [string];
  harvestPdfPage: number;
  harvestUnit: string;
  reviewStatus: 'fields-verified';
  linkStatus: 'matched-reviewed-fields';
  challengeHeading?: string;
}

export const questKey = (quest: Quest) => [quest.pdfPage, quest.column, quest.ordinal].join(':');

/** EN PDF 120: the printed reward is paid for each complete request the requester accepts. */
export function v3QuestRewardTotal(reward: string, acceptedRequests: number) {
  const match = reward.trim().match(/^(\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)\s+([зсм]м)\.?$/);
  if (!match || !Number.isSafeInteger(acceptedRequests) || acceptedRequests < 1) return undefined;
  const amount = Number(match[1].replace(/[^0-9]/g, '')) * acceptedRequests;
  return Number.isSafeInteger(amount) ? { amount, currency: match[2] } : undefined;
}

export function parseV3Quests(text: string): Quest[] {
  const quests = JSON.parse(text) as Quest[];
  if (!Array.isArray(quests) || !quests.length || quests.some(quest =>
    !quest || quest.reviewStatus !== 'fields-verified' || quest.linkStatus !== 'matched-reviewed-fields' ||
    !Number.isInteger(quest.pdfPage) || quest.pdfPage < 147 || quest.pdfPage > 163 ||
    (quest.challengeHeading !== undefined && (typeof quest.challengeHeading !== 'string' ||
      !/^(?:<1|[1-9]|1[0-9]|2[0-5])$/.test(quest.challengeHeading))) ||
    ![1, 2].includes(quest.column) || !Number.isInteger(quest.ordinal) || quest.ordinal < 1 ||
    ![quest.target, quest.request, quest.reward, quest.harvestUnit].every(value => typeof value === 'string' && value.trim()) ||
    !Array.isArray(quest.candidateHarvestIds) || quest.candidateHarvestIds.length !== 1 ||
    typeof quest.candidateHarvestIds[0] !== 'string' || !quest.candidateHarvestIds[0].startsWith('hamund-v3-') ||
    !Number.isInteger(quest.harvestPdfPage) || quest.harvestPdfPage < 9 || quest.harvestPdfPage > 99
  ) || new Set(quests.map(questKey)).size !== quests.length) throw new Error('Повреждённый пакет заданий тома III');
  return quests;
}

export function mergeV3Quests(current: readonly Quest[], incoming: readonly Quest[]): Quest[] {
  const merged = new Map(current.map(quest => [questKey(quest), quest]));
  for (const quest of incoming) {
    const key = questKey(quest);
    const prior = merged.get(key);
    if (prior) {
      const { challengeHeading: oldHeading, ...oldFields } = prior;
      const { challengeHeading: newHeading, ...newFields } = quest;
      if (JSON.stringify(oldFields) !== JSON.stringify(newFields) ||
          (oldHeading !== undefined && newHeading !== undefined && oldHeading !== newHeading)) {
        throw new Error('Конфликт задания тома III: ' + key);
      }
      if (oldHeading !== undefined || newHeading === undefined) continue;
    }
    merged.set(key, quest);
  }
  return [...merged.values()];
}
