import { privateTable } from "../privateRuntime/tables";
// Mordenkainen’s Tome of Foes (2018), Russian 1.01 statblock headings.
// Source lines are recorded in statblock-kinds-148.private.json and statblock-sizes-177.private.json.
import { hamundV3StatblockMetadata } from './hamundV3StatblockMetadata';
export type V3HarvestSize = 'standard' | 'huge' | 'gargantuan';

export const verifiedV3HarvestSizes: Readonly<Partial<Record<string, V3HarvestSize>>> = privateTable<Readonly<Partial<Record<string, V3HarvestSize>>>>("src/data/hamundV3HarvestSizes.ts#verifiedV3HarvestSizes@f7f13f497892");

export function v3HarvestSize(monsterId: string): V3HarvestSize | undefined {
  const bookSize = hamundV3StatblockMetadata[monsterId]?.size;
  return verifiedV3HarvestSizes[monsterId] ?? (bookSize?.startsWith('Огром') ? 'huge'
    : bookSize?.startsWith('Громад') ? 'gargantuan' : bookSize ? 'standard' : undefined);
}
