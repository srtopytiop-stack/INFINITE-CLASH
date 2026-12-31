import type { GrooveAbilities, GrooveDef, GrooveId } from './types';

export const GROOVES: Record<Exclude<GrooveId, 'CUSTOM'>, GrooveDef> = {
  C: {
    id: 'C',
    label: 'C',
    fullName: 'Capcom Classic',
    faction: 'capcom',
    color: '#38bdf8',
    accent: '#0284c7',
    gaugeType: 'C_LEVEL3',
    gaugeMax: 300,
    guardGaugeMax: 100,
    gaugeDesc: '3 stockable levels. Fills by attacking and special moves.',
    superRule: 'Lv1 / Lv2 / Lv3 based on button & available levels.',
    abilities: {
      moveType: 'dash',
      shortHop: false,
      airGuard: true,
      evade: 'roll',
      safeFall: false,
      delayedWakeup: true,
      parry: false,
      justDefend: false,
      guardCancelAttack: true,
      guardCancelRoll: false,
      customCombo: false,
      maxMode: false,
      rage: false,
    },
  },
  A: {
    id: 'A',
    label: 'A',
    fullName: 'Alpha / Zero',
    faction: 'capcom',
    color: '#facc15',
    accent: '#ca8a04',
    gaugeType: 'A_BAR',
    gaugeMax: 200,
    guardGaugeMax: 100,
    gaugeDesc: '1 bar split at 50%. HP+HK at 100% triggers Original Combo.',
    superRule: 'Lv1 super costs half a bar (50%+ gauge).',
    abilities: {
      moveType: 'dash',
      shortHop: false,
      airGuard: false,
      evade: 'roll',
      safeFall: true,
      delayedWakeup: false,
      parry: false,
      justDefend: false,
      guardCancelAttack: true,
      guardCancelRoll: false,
      customCombo: true,
      maxMode: false,
      rage: false,
    },
  },
  P: {
    id: 'P',
    label: 'P',
    fullName: 'Parry / 3rd Strike',
    faction: 'capcom',
    color: '#f472b6',
    accent: '#db2777',
    gaugeType: 'P_BAR',
    gaugeMax: 300,
    guardGaugeMax: 72,
    gaugeDesc: '1 long bar — only counts when completely full. Smaller guard gauge.',
    superRule: 'Lv3 super only when full; consumes entire bar.',
    abilities: {
      moveType: 'dash',
      shortHop: true,
      airGuard: false,
      evade: 'none',
      safeFall: false,
      delayedWakeup: true,
      parry: true,
      justDefend: false,
      guardCancelAttack: false,
      guardCancelRoll: false,
      customCombo: false,
      maxMode: false,
      rage: false,
    },
  },
  S: {
    id: 'S',
    label: 'S',
    fullName: 'SNK Extra',
    faction: 'snk',
    color: '#fb923c',
    accent: '#ea580c',
    gaugeType: 'S_CHARGE',
    gaugeMax: 100,
    guardGaugeMax: 100,
    gaugeDesc: 'Hold HP+HK to charge MAX manually (faster below 30% life).',
    superRule: 'Lv1 when low life or MAX; Lv3 when both.',
    abilities: {
      moveType: 'run',
      shortHop: true,
      airGuard: false,
      evade: 'dodge',
      safeFall: false,
      delayedWakeup: true,
      parry: false,
      justDefend: false,
      guardCancelAttack: true,
      guardCancelRoll: false,
      customCombo: false,
      maxMode: true,
      rage: false,
    },
  },
  N: {
    id: 'N',
    label: 'N',
    fullName: 'Neo / Advanced',
    faction: 'snk',
    color: '#34d399',
    accent: '#059669',
    gaugeType: 'N_STOCK3',
    gaugeMax: 300,
    guardGaugeMax: 100,
    gaugeDesc: '3 stocks. HP+HK spends 1 stock for 15s MAX mode (+20% dmg).',
    superRule: 'Lv1 costs 1 stock; Lv3 while in MAX (ends MAX).',
    abilities: {
      moveType: 'run',
      shortHop: true,
      airGuard: false,
      evade: 'roll',
      safeFall: true,
      delayedWakeup: false,
      parry: false,
      justDefend: false,
      guardCancelAttack: true,
      guardCancelRoll: true,
      customCombo: false,
      maxMode: true,
      rage: false,
    },
  },
  K: {
    id: 'K',
    label: 'K',
    fullName: 'KOF / Garou',
    faction: 'snk',
    color: '#ef4444',
    accent: '#b91c1c',
    gaugeType: 'K_RAGE',
    gaugeMax: 100,
    guardGaugeMax: 72,
    gaugeDesc: 'Fills when taking damage. Full = 18s Rage (+30-35% dmg, 7/8 def).',
    superRule: 'Lv3 super while in Rage (ends Rage).',
    abilities: {
      moveType: 'run',
      shortHop: true,
      airGuard: false,
      evade: 'none',
      safeFall: true,
      delayedWakeup: false,
      parry: false,
      justDefend: true,
      guardCancelAttack: false,
      guardCancelRoll: false,
      customCombo: false,
      maxMode: false,
      rage: true,
    },
  },
};

export const GROOVE_ORDER: Exclude<GrooveId, 'CUSTOM'>[] = ['C', 'A', 'P', 'S', 'N', 'K'];

export interface CustomGroovePointCost {
  key: keyof GrooveAbilities | 'gauge';
  label: string;
  cost: number;
  desc: string;
}

export const CUSTOM_POINT_BUDGET = 12;

export const CUSTOM_GAUGE_COSTS: Record<GrooveDef['gaugeType'], { label: string; cost: number }> = {
  C_LEVEL3: { label: 'C — 3-Level Stock', cost: 3 },
  A_BAR: { label: 'A — Custom Combo Bar', cost: 4 },
  P_BAR: { label: 'P — Full Lv3 Bar', cost: 2 },
  S_CHARGE: { label: 'S — Chargeable MAX', cost: 2 },
  N_STOCK3: { label: 'N — 3 Stocks + MAX', cost: 4 },
  K_RAGE: { label: 'K — Rage Meter', cost: 3 },
};

export const CUSTOM_ABILITY_COSTS: { key: keyof GrooveAbilities; label: string; cost: number }[] = [
  { key: 'shortHop', label: 'Short Hop', cost: 2 },
  { key: 'airGuard', label: 'Air Guard', cost: 2 },
  { key: 'parry', label: 'Parry (6f)', cost: 3 },
  { key: 'justDefend', label: 'Just Defend (8f)', cost: 3 },
  { key: 'safeFall', label: 'Safe Fall', cost: 1 },
  { key: 'delayedWakeup', label: 'Delayed Wakeup', cost: 1 },
  { key: 'guardCancelAttack', label: 'Guard Cancel Attack', cost: 2 },
  { key: 'guardCancelRoll', label: 'Guard Cancel Roll', cost: 2 },
];

export function calcCustomGrooveCost(
  gaugeType: GrooveDef['gaugeType'],
  abilities: GrooveAbilities
): number {
  let total = CUSTOM_GAUGE_COSTS[gaugeType].cost;
  if (abilities.moveType === 'run') total += 1;
  if (abilities.evade === 'roll') total += 2;
  if (abilities.evade === 'dodge') total += 1;
  for (const item of CUSTOM_ABILITY_COSTS) {
    if (abilities[item.key]) total += item.cost;
  }
  return total;
}

export function buildCustomGroove(
  gaugeType: GrooveDef['gaugeType'],
  abilities: GrooveAbilities
): GrooveDef {
  const base = GROOVES[gaugeType[0] as Exclude<GrooveId, 'CUSTOM'>];
  return {
    id: 'CUSTOM',
    label: '★',
    fullName: 'Custom Groove',
    faction: 'custom',
    color: '#a78bfa',
    accent: '#7c3aed',
    gaugeType,
    gaugeMax: base.gaugeMax,
    guardGaugeMax: gaugeType === 'P_BAR' || gaugeType === 'K_RAGE' ? 72 : 100,
    gaugeDesc: base.gaugeDesc,
    superRule: base.superRule,
    abilities: {
      ...abilities,
      customCombo: gaugeType === 'A_BAR',
      maxMode: gaugeType === 'S_CHARGE' || gaugeType === 'N_STOCK3',
      rage: gaugeType === 'K_RAGE',
    },
  };
}
