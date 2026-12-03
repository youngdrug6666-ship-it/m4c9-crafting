import { hamundV3StatblockMetadata } from '../data/hamundV3StatblockMetadata';
import type { VerifiedV3Row } from './hamundV3Catalog';
import type { Quest } from './hamundV3Quests';

export function resolveV3Challenges(v3Rows: readonly VerifiedV3Row[], v3Quests: readonly Quest[]) {
  const rows = new Map(v3Rows.map(row => [row.id, row]));
  const matched = new Map<string, string>();
  const conflicted = new Set<string>();
  for (const quest of v3Quests) {
    const row = rows.get(quest.candidateHarvestIds[0]);
    if (!quest.challengeHeading || !row || row.source.pdfPage !== quest.harvestPdfPage || row.unit !== quest.harvestUnit) continue;
    const prior = matched.get(row.monsterId);
    if (prior && prior !== quest.challengeHeading) conflicted.add(row.monsterId);
    matched.set(row.monsterId, quest.challengeHeading);
  }
  for (const id of conflicted) matched.delete(id);
  for (const { monsterId } of v3Rows) {
    const metadata = hamundV3StatblockMetadata[monsterId];
    if (metadata) matched.set(monsterId, metadata.challenge);
  }
  return matched;
}
