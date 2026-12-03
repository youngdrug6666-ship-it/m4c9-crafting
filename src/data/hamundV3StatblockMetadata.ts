import { privateTable } from "../privateRuntime/tables";
export const hamundV3StatblockMetadata: Readonly<Record<string, {challenge: string; kind: string | null; source: string; mtofPdfPage?: number; size?: string}>> = privateTable<Readonly<Record<string, {challenge: string; kind: string | null; source: string; mtofPdfPage?: number; size?: string}>>>("src/data/hamundV3StatblockMetadata.ts#hamundV3StatblockMetadata@6d3303d279dc");

// Mordenkainen's Tome of Foes (2018), Russian 1.01, headings in the corresponding stat blocks.
const additionalVerifiedKinds: Readonly<Record<string, string>> = privateTable<Readonly<Record<string, string>>>("src/data/hamundV3StatblockMetadata.ts#additionalVerifiedKinds@4d5fa2e57671");

export function v3StatblockKind(monsterId: string): string | undefined {
  return hamundV3StatblockMetadata[monsterId]?.kind ?? additionalVerifiedKinds[monsterId];
}
