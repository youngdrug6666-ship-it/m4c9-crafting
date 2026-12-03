import { privateTable } from "../privateRuntime/tables";
import { v3StatblockKind } from '../data/hamundV3StatblockMetadata';

export interface V3SpellHarvest {
  character: string;
  spell: string;
  statblockPage: number;
  challenge: number;
  total: number;
}

export function v3ChallengeNumber(challenge?: string): number | undefined {
  if (!challenge || !/^\d+(?:\/[248])?$/.test(challenge)) return undefined;
  const [whole, divisor = 1] = challenge.split('/').map(Number);
  const value = whole / divisor;
  return Number.isFinite(value) && value <= 30 ? value : undefined;
}

/** Harvest Spells · Hamund III EN PDF 119. The GM verifies the named spell in the 2018 statblock. */
export function v3SpellHarvest(monsterId: string, challengeLabel: string | undefined, total: number | undefined,
  input: { character: string; spell: string; statblockPage: number; featureConfirmed: boolean; innateConfirmed: boolean }): V3SpellHarvest {
  const kind = v3StatblockKind(monsterId);
  const challenge = v3ChallengeNumber(challengeLabel);
  if (!kind || kind === 'Гуманоид' || challenge === undefined || total === undefined || !Number.isFinite(total) || total < challenge) {
    throw new Error('Нужна проверка разделки негуманоида с итогом не ниже его точного ПО');
  }
  const character = input.character.trim();
  const spell = input.spell.trim();
  if (!character || !spell || !Number.isSafeInteger(input.statblockPage) || input.statblockPage < 1 || !input.featureConfirmed || !input.innateConfirmed) {
    throw new Error(privateTable<string>("src/rulesets/hamundV3SpellHarvest.ts#text@6cc89879fd89f25c"));
  }
  return { character, spell, statblockPage: input.statblockPage, challenge, total };
}
