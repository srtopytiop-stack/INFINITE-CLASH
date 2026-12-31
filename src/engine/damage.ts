import { ENGINE_TABLES } from './cvs2Data';
import type { BattleMode, FighterSummary, GrooveId, Revision } from './types';

export interface CalcDamageInput {
  attacker: FighterSummary;
  defender: FighterSummary;
  power: number; // HIT_DATA.pow (0..127 clamped to table)
  waza: string; // 'NORMAL' | 'SPECIAL' | 'SUPER'
  aiLevel: number; // 0..31 (player uses middle column 16)
  isPlayerAttacker: boolean;
  comboHits: number; // 1 = first hit
  isCounterHit: boolean;
  isGuarded: boolean;
  hasChip: boolean;
  isCustomCombo: boolean;
  attackerGroove: GrooveId;
  attackerGaugeRatio: number; // 0..1
  attackerMaxActive: boolean;
  attackerRageActive: boolean;
  attackerHpRatio: number; // 0..1
  attackerRatio: 1 | 2 | 3 | 4;
  defenderGroove: GrooveId;
  defenderRageActive: boolean;
  defenderHpRatio: number; // 0..1
  defenderRatio: 1 | 2 | 3 | 4;
  battleMode: BattleMode;
  revision: Revision;
  isCpuBoss: boolean;
  damageSetting: number; // 0.7..1.3 (default 1.0)
}

export interface CalcDamageStep {
  label: string;
  multiplier: string;
  value: number;
  note?: string;
}

export interface CalcDamageResult {
  rawBaseDamage: number;
  finalDamage: number;
  finalUnits: number; // CvS2 internal vitality units (approx 100x visual)
  defenderMaxVital: number;
  percentOfMax: number;
  steps: CalcDamageStep[];
}

export function getRatioLifeMult(
  ratio: 1 | 2 | 3 | 4,
  mode: BattleMode,
  fighter: FighterSummary,
  isHuman: boolean,
  revision: Revision
): number {
  let mult = 1.0;
  if (mode === 'RATIO') {
    if (ratio === 1) mult = 0.8;
    else if (ratio === 2) mult = 1.0;
    else if (ratio === 3) mult = 1.17;
    else if (ratio === 4) mult = 1.4;
  } else if (mode === 'THREE_ON_THREE') {
    mult = 0.8;
  } else {
    mult = 1.0;
  }

  // Player penalties from docs/HOW_THE_GAME_WORKS.md
  if (isHuman && fighter.isPenaltyChar) {
    if (revision === 'REV2_DC_US' && fighter.id === 45) {
      mult *= 0.5; // Shin Gouki on DC/Rev2
    } else if (revision === 'REV2_DC_US' && fighter.id === 46) {
      mult *= 0.6; // God Rugal on DC/Rev2
    } else {
      mult *= 0.8;
    }
  }
  return mult;
}

export function getRatioAttackMult(
  attRatio: 1 | 2 | 3 | 4,
  defRatio: 1 | 2 | 3 | 4,
  mode: BattleMode
): number {
  if (mode !== 'RATIO') return 1.0;
  let mult = 1.0;
  if (attRatio === 1) mult = 0.82;
  else if (attRatio === 2) mult = 1.0;
  else if (attRatio === 3) mult = 1.17;
  else if (attRatio === 4) {
    mult = 1.3;
    if (defRatio === 4) mult *= 0.8;
  }
  return mult;
}

/**
 * Implements CvS2's calc_main damage pipeline using the real extracted dm_pow_tbl
 * from src/chrmove.c and the exact rules documented in docs/HOW_THE_GAME_WORKS.md.
 */
export function calcCvS2Damage(input: CalcDamageInput): CalcDamageResult {
  const powIdx = Math.max(0, Math.min(127, Math.round(input.power)));
  const colIdx = input.isPlayerAttacker ? 16 : Math.max(0, Math.min(31, Math.round(input.aiLevel)));
  const tableVal = ENGINE_TABLES.dmPowTbl[powIdx][colIdx];

  // CvS2 internal damage scale: table value × 100 approx maps to ~14400 vitality
  const steps: CalcDamageStep[] = [];
  let dmg = tableVal;

  steps.push({
    label: 'dm_pow_tbl Base',
    multiplier: `pow[${powIdx}][${colIdx}]`,
    value: round2(dmg),
    note: input.isPlayerAttacker ? 'Human uses col 16' : `CPU level ${colIdx}`,
  });

  // Step 2: Combo scaling (skipped for supers)
  if (input.waza !== 'SUPER') {
    if (input.isCustomCombo && input.comboHits > 1) {
      const ccScale = Math.max(0.18, Math.pow(0.76, input.comboHits - 1));
      dmg *= ccScale;
      steps.push({
        label: 'Original Combo Scaling',
        multiplier: `×${ccScale.toFixed(2)}`,
        value: round2(dmg),
        note: `Fast A-Groove decay at hit ${input.comboHits}`,
      });
    } else if (input.comboHits > 5) {
      const scale = Math.max(0.25, (29 - input.comboHits) / 24);
      dmg *= scale;
      steps.push({
        label: 'Combo Scaling',
        multiplier: `×${scale.toFixed(3)}`,
        value: round2(dmg),
        note: `(29 - ${input.comboHits}) / 24`,
      });
    }
  } else {
    steps.push({
      label: 'Combo Scaling',
      multiplier: '×1.00',
      value: round2(dmg),
      note: 'Supers bypass combo scaling',
    });
  }

  // Step 3: Counter hit
  if (input.isCounterHit) {
    dmg *= 1.2;
    steps.push({
      label: 'Counter Hit',
      multiplier: '×1.20',
      value: round2(dmg),
    });
  }

  // Step 4: Attacker groove bonus
  let gMult = 1.0;
  let gNote = '';
  if (input.attackerGroove === 'C') {
    if (input.revision === 'JP_ARCADE') {
      // Famous JP arcade bug: steps don't align, caps at ×1.02
      gMult = 1 + 0.02 * Math.min(1, input.attackerGaugeRatio);
      gNote = 'JP arcade C-groove alignment bug (max ×1.02)';
    } else {
      gMult = 1 + 0.05 * Math.min(1, input.attackerGaugeRatio);
      gNote = 'Rev2/DC fixed C-groove bonus (max ×1.05)';
    }
  } else if (input.attackerGroove === 'S' && input.attackerMaxActive) {
    gMult = 1.15;
    gNote = 'S-Groove MAX active';
  } else if (input.attackerGroove === 'N' && input.attackerMaxActive) {
    gMult = 1.2;
    gNote = 'N-Groove MAX active';
  } else if (input.attackerGroove === 'K' && input.attackerRageActive) {
    gMult = input.attackerHpRatio <= 0.3 ? 1.35 : 1.3;
    gNote = input.attackerHpRatio <= 0.3 ? 'K-Groove Rage + low life' : 'K-Groove Rage active';
  }

  if (gMult !== 1.0) {
    dmg *= gMult;
    steps.push({
      label: `Attacker Groove (${input.attackerGroove})`,
      multiplier: `×${gMult.toFixed(2)}`,
      value: round2(dmg),
      note: gNote,
    });
  }

  // K defender in rage takes 7/8
  if (input.defenderGroove === 'K' && input.defenderRageActive) {
    dmg *= 7 / 8;
    steps.push({
      label: 'Defender K-Rage Armor',
      multiplier: '×0.875 (7/8)',
      value: round2(dmg),
    });
  }

  // Step 5: Ratio + attacker low-life + boss + damage setting
  const ratioMult = getRatioAttackMult(input.attackerRatio, input.defenderRatio, input.battleMode);
  if (ratioMult !== 1.0) {
    dmg *= ratioMult;
    steps.push({
      label: `Ratio Attack (R${input.attackerRatio} vs R${input.defenderRatio})`,
      multiplier: `×${ratioMult.toFixed(2)}`,
      value: round2(dmg),
      note: input.attackerRatio === 4 && input.defenderRatio === 4 ? 'Includes ×0.80 R4vR4 cap' : undefined,
    });
  }

  if (input.attackerHpRatio <= 0.3) {
    const gutsAtt = input.attackerHpRatio <= 0.15 ? 1.1 : 1.05;
    dmg *= gutsAtt;
    steps.push({
      label: 'Attacker Low-Life Boost',
      multiplier: `×${gutsAtt.toFixed(2)}`,
      value: round2(dmg),
    });
  }

  if (input.isCpuBoss && input.attacker.isSecretBoss) {
    dmg *= 1.5;
    steps.push({
      label: 'Boss Multiplier',
      multiplier: '×1.50',
      value: round2(dmg),
      note: 'CPU Shin Gouki / God Rugal',
    });
  }

  if (Math.abs(input.damageSetting - 1.0) > 0.001) {
    dmg *= input.damageSetting;
    steps.push({
      label: 'Operator Damage Setting',
      multiplier: `×${input.damageSetting.toFixed(2)}`,
      value: round2(dmg),
    });
  }

  // Step 6: Defender low-life guts
  if (input.defenderHpRatio <= 0.15) {
    dmg *= 0.75;
    steps.push({
      label: 'Defender Guts (≤15% HP)',
      multiplier: '×0.75',
      value: round2(dmg),
    });
  } else if (input.defenderHpRatio <= 0.3) {
    dmg *= 0.9;
    steps.push({
      label: 'Defender Guts (≤30% HP)',
      multiplier: '×0.90',
      value: round2(dmg),
    });
  }

  // Step 7: Guard chip
  if (input.isGuarded) {
    if (input.hasChip) {
      dmg *= 1 / 8;
      steps.push({
        label: 'Guard Chip (kezuri)',
        multiplier: '×0.125 (1/8)',
        value: round2(dmg),
      });
    } else {
      dmg = 0;
      steps.push({
        label: 'Blocked (No Chip)',
        multiplier: '×0.00',
        value: 0,
      });
    }
  }

  const finalDamage = Math.max(0, Math.round(dmg));
  const finalUnits = finalDamage * 100;
  const defLifeMult = getRatioLifeMult(
    input.defenderRatio,
    input.battleMode,
    input.defender,
    true,
    input.revision
  );
  const defenderMaxVital = Math.round(input.defender.vitality * defLifeMult);
  const percentOfMax = defenderMaxVital > 0 ? round2((finalUnits / defenderMaxVital) * 100) : 0;

  return {
    rawBaseDamage: tableVal,
    finalDamage,
    finalUnits,
    defenderMaxVital,
    percentOfMax,
    steps,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
