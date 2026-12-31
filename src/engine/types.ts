export interface JumpSpec {
  vx: number;
  vy: number;
  gx: number;
  gy: number;
}

export interface FighterSummary {
  id: number;
  hex: string;
  constName: string;
  name: string;
  side: 'capcom' | 'snk';
  vitality: number;
  stunMax: number;
  stunReset: number;
  downTimerAdd: number;
  wallJump: boolean;
  isFemale: boolean;
  isSecretBoss: boolean;
  isPenaltyChar: boolean;
  walkFwd: number;
  walkBack: number;
  runSpd: number;
  rollBack: number;
  rollFwd: number;
  dashFwdX: number;
  dashFwdY: number;
  dashBackX: number;
  dashBackY: number;
  jumpNeutral: JumpSpec;
  jumpBack: JumpSpec;
  jumpFwd: JumpSpec;
  attackCount: number;
  normalCount: number;
  specialCount: number;
  superRows: number;
  maxPow: number;
}

export type BoxTuple = [number, number, number, number]; // x, y, halfW, halfH

export type FrameBoxTuple = [number, number, number, number, number]; // body0, body1, body2, push, catch

export interface HitDataRow {
  box: BoxTuple;
  pow: number;
  back: number;
  vec: number;
  rl: number;
  stun: number;
  react: number;
  type: number;
  se: number;
  stop: number;
  gauge: number;
  chip: number;
  waza: string;
  mark: number;
  gNg: number;
  bNg: number;
  uNg: number;
  aNg: number;
  juggle: number;
  gPow: number;
  quake: number;
  down: number;
  slow: number;
  cancel: number;
  combo: number;
}

export interface AnimFrame {
  t: number; // duration in frames
  flag: number; // 0x40 FRAME_END, 0x80 FRAME_LOOP
  pno: number;
  hit: number; // index into frameBoxes
  atck: number; // index into hitData (0 = none)
  act: number;
  jphos: number;
  guard: number;
}

export interface FighterAnim {
  name: string;
  kind: 'atck' | 'own';
  index: number;
  hasHit: boolean;
  totalFrames: number;
  frames: AnimFrame[];
}

export interface FighterFullData {
  id: number;
  hex: string;
  name: string;
  body0: BoxTuple[];
  body1: BoxTuple[];
  body2: BoxTuple[];
  push: BoxTuple[];
  frameBoxes: FrameBoxTuple[];
  hitData: HitDataRow[];
  anims: FighterAnim[];
}

export type GrooveId = 'C' | 'A' | 'P' | 'S' | 'N' | 'K' | 'CUSTOM';
export type Revision = 'JP_ARCADE' | 'REV2_DC_US';
export type BattleMode = 'RATIO' | 'THREE_ON_THREE' | 'SINGLE';

export interface GrooveAbilities {
  moveType: 'dash' | 'run';
  shortHop: boolean;
  airGuard: boolean;
  evade: 'none' | 'roll' | 'dodge';
  safeFall: boolean;
  delayedWakeup: boolean;
  parry: boolean;
  justDefend: boolean;
  guardCancelAttack: boolean;
  guardCancelRoll: boolean;
  customCombo: boolean;
  maxMode: boolean;
  rage: boolean;
}

export interface GrooveDef {
  id: GrooveId;
  label: string;
  fullName: string;
  faction: 'capcom' | 'snk' | 'custom';
  color: string;
  accent: string;
  gaugeType: 'C_LEVEL3' | 'A_BAR' | 'P_BAR' | 'S_CHARGE' | 'N_STOCK3' | 'K_RAGE';
  gaugeMax: number;
  guardGaugeMax: number;
  gaugeDesc: string;
  superRule: string;
  abilities: GrooveAbilities;
}
