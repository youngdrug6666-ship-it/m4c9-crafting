export function v3CorpseKeys(campaignId: string, marker: string) {
  const corpseId = marker.trim().toLocaleLowerCase('ru');
  if (!corpseId || corpseId.length > 100) throw new Error('Укажите отметку туши длиной до 100 символов');
  const key = encodeURIComponent(JSON.stringify([campaignId, corpseId]));
  return { corpseId, table: 'hamund-v3-table:' + key, unlisted: 'hamund-v3-unlisted:' + key,
    clockwork: 'hamund-v3-clockwork:' + key };
}
