interface TrinketRow {
  roll: number;
  result: string;
  value: string | null;
  weight: string | null;
}

export interface TrinketTable {
  pdfPage: number;
  group: string;
  die: 8;
  status: 'visual-table-review';
  rows: TrinketRow[];
}

export function correctV3TrinketTable(table: TrinketTable): TrinketTable {
  // English PDF 53, corresponding to PDF 60 in the translation.
  if (table.pdfPage === 60 && table.group === 'Мизел' && table.rows[5]?.value === '2 см') {
    return {...table, rows:table.rows.map(row=>row.roll===6 ? {...row,value:'2 мм'} : row)};
  }
  return table;
}

export function parseV3Trinkets(text: string): TrinketTable[] {
  const tables = JSON.parse(text) as TrinketTable[];
  if (!Array.isArray(tables) || !tables.length || tables.some(table =>
    !table || table.status !== 'visual-table-review' || table.die !== 8 ||
    ![12, 15, 29, 35, 36, 60, 62, 78, 86].includes(table.pdfPage) ||
    typeof table.group !== 'string' || !table.group.trim() ||
    !Array.isArray(table.rows) || table.rows.length !== 8 ||
    table.rows.some((row, index) => !row || row.roll !== index + 1 ||
      typeof row.result !== 'string' || !row.result.trim() ||
      ![row.value, row.weight].every(field => field === null || typeof field === 'string')) ||
    new Set(tables.map(table => table?.group)).size !== tables.length
  )) throw new Error('Файл должен содержать сверенные таблицы d8 третьего тома.');
  return tables.map(correctV3TrinketTable);
}

export function mergeV3Trinkets(existing: readonly TrinketTable[], incoming: readonly TrinketTable[]): TrinketTable[] {
  const merged = new Map(existing.map(correctV3TrinketTable).map(table => [table.group, table]));
  for (const table of incoming.map(correctV3TrinketTable)) {
    const previous = merged.get(table.group);
    if (previous && JSON.stringify(previous) !== JSON.stringify(table)) {
      throw new Error('Конфликт таблицы безделушек: ' + table.group);
    }
    merged.set(table.group, table);
  }
  return [...merged.values()];
}
