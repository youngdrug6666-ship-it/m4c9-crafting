import data from './creatureMetadata.json';

const byId = new Map(data.flatMap(row => row.recordIds.map(id => [id, row] as const)));
const byEnglish = new Map(data.filter(row => row.verificationStatus === 'confirmed').map(row => [row.englishName.toLowerCase(), row] as const));

/** Explicit source IDs take priority over a supplied English alias. */
export function findCreatureMetadata(id: string, englishName?: string) {
  return byId.get(id) ?? (englishName ? byEnglish.get(englishName.trim().toLowerCase()) : undefined);
}
