import fightersRaw from '../data/fighters.json';
import engineTablesRaw from '../data/engineTables.json';
import type { FighterFullData, FighterSummary } from './types';

export const FIGHTERS: FighterSummary[] = fightersRaw as FighterSummary[];

export const ENGINE_TABLES = engineTablesRaw as {
  dmPowTbl: number[][];
  plYureTbl: number[];
  guardRec: number[][];
};

const fighterCache = new Map<string, FighterFullData>();

export async function loadFighterData(hex: string): Promise<FighterFullData> {
  const cached = fighterCache.get(hex);
  if (cached) return cached;
  const res = await fetch(`/data/fighters/pl${hex}.json`);
  if (!res.ok) {
    throw new Error(`Failed to load fighter pl${hex}`);
  }
  const data = (await res.json()) as FighterFullData;
  fighterCache.set(hex, data);
  return data;
}

export function getFighterById(id: number): FighterSummary {
  return FIGHTERS[id] ?? FIGHTERS[0];
}
