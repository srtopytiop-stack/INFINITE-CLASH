import { ENGINE_TABLES } from './cvs2Data';
import { calcCvS2Damage, getRatioLifeMult } from './damage';
import { sfx } from './audio';
import type {
  BattleMode,
  BoxTuple,
  FighterSummary,
  GrooveDef,
  Revision,
} from './types';

export type DummyMode =
  | 'CPU'
  | 'STAND'
  | 'CROUCH'
  | 'GUARD'
  | 'PARRY'
  | 'JUST_DEFEND'
  | 'COUNTER';

export type MoveId =
  | 'idle'
  | 'walk_fwd'
  | 'walk_back'
  | 'run'
  | 'crouch'
  | 'jump'
  | 'dash_fwd'
  | 'dash_back'
  | 'roll'
  | 'dodge'
  | 'hitstun'
  | 'blockstun'
  | 'guard_break'
  | 'dizzy'
  | 'knockdown'
  | 'ko'
  | 'charge_s'
  | 'lp'
  | 'hp'
  | 'lk'
  | 'hk'
  | 'cr_lp'
  | 'cr_hk'
  | 'j_hp'
  | 'hadouken'
  | 'shoryuken'
  | 'tatsu'
  | 'super';

export interface MoveSpec {
  id: MoveId;
  label: string;
  startup: number;
  active: number;
  recovery: number;
  pow: number;
  stun: number;
  waza: 'NORMAL' | 'SPECIAL' | 'SUPER';
  chip: boolean;
  low: boolean;
  overhead: boolean;
  launches: boolean;
  knockdown: boolean;
  hitstop: number;
  hitstun: number;
  blockstun: number;
  pushback: number;
  gaugeGain: number;
  guardDamage: number;
  box: BoxTuple; // [dx, dy, halfW, halfH] relative to facing right
  cancelable: boolean;
  invulnFrames?: [number, number];
  spawnProjectile?: boolean;
  velX?: number;
  velY?: number;
}

export const MOVES: Record<string, MoveSpec> = {
  lp: {
    id: 'lp',
    label: 'LP',
    startup: 4,
    active: 3,
    recovery: 7,
    pow: 4,
    stun: 6,
    waza: 'NORMAL',
    chip: false,
    low: false,
    overhead: false,
    launches: false,
    knockdown: false,
    hitstop: 6,
    hitstun: 11,
    blockstun: 8,
    pushback: 4.5,
    gaugeGain: 7,
    guardDamage: 4,
    box: [38, 72, 22, 11],
    cancelable: true,
  },
  hp: {
    id: 'hp',
    label: 'HP',
    startup: 7,
    active: 4,
    recovery: 15,
    pow: 13,
    stun: 14,
    waza: 'NORMAL',
    chip: false,
    low: false,
    overhead: false,
    launches: false,
    knockdown: false,
    hitstop: 11,
    hitstun: 19,
    blockstun: 14,
    pushback: 7.5,
    gaugeGain: 15,
    guardDamage: 12,
    box: [48, 68, 28, 15],
    cancelable: true,
  },
  lk: {
    id: 'lk',
    label: 'LK',
    startup: 5,
    active: 4,
    recovery: 9,
    pow: 5,
    stun: 7,
    waza: 'NORMAL',
    chip: false,
    low: true,
    overhead: false,
    launches: false,
    knockdown: false,
    hitstop: 7,
    hitstun: 13,
    blockstun: 9,
    pushback: 5,
    gaugeGain: 8,
    guardDamage: 5,
    box: [44, 30, 26, 12],
    cancelable: true,
  },
  hk: {
    id: 'hk',
    label: 'HK',
    startup: 9,
    active: 5,
    recovery: 18,
    pow: 14,
    stun: 16,
    waza: 'NORMAL',
    chip: false,
    low: false,
    overhead: false,
    launches: false,
    knockdown: false,
    hitstop: 12,
    hitstun: 21,
    blockstun: 15,
    pushback: 8.5,
    gaugeGain: 16,
    guardDamage: 14,
    box: [56, 58, 32, 16],
    cancelable: false,
  },
  cr_lp: {
    id: 'cr_lp',
    label: '2LP',
    startup: 4,
    active: 3,
    recovery: 7,
    pow: 4,
    stun: 5,
    waza: 'NORMAL',
    chip: false,
    low: true,
    overhead: false,
    launches: false,
    knockdown: false,
    hitstop: 6,
    hitstun: 11,
    blockstun: 8,
    pushback: 4.5,
    gaugeGain: 7,
    guardDamage: 4,
    box: [42, 34, 24, 10],
    cancelable: true,
  },
  cr_hk: {
    id: 'cr_hk',
    label: '2HK Sweep',
    startup: 7,
    active: 4,
    recovery: 20,
    pow: 13,
    stun: 15,
    waza: 'NORMAL',
    chip: false,
    low: true,
    overhead: false,
    launches: false,
    knockdown: true,
    hitstop: 12,
    hitstun: 26,
    blockstun: 14,
    pushback: 9,
    gaugeGain: 15,
    guardDamage: 13,
    box: [56, 14, 35, 11],
    cancelable: false,
  },
  j_hp: {
    id: 'j_hp',
    label: 'j.HP',
    startup: 6,
    active: 9,
    recovery: 6,
    pow: 12,
    stun: 13,
    waza: 'NORMAL',
    chip: false,
    low: false,
    overhead: true,
    launches: false,
    knockdown: false,
    hitstop: 11,
    hitstun: 20,
    blockstun: 13,
    pushback: 6,
    gaugeGain: 14,
    guardDamage: 11,
    box: [36, 40, 28, 22],
    cancelable: false,
  },
  hadouken: {
    id: 'hadouken',
    label: '236P Hadouken',
    startup: 13,
    active: 2,
    recovery: 24,
    pow: 11,
    stun: 10,
    waza: 'SPECIAL',
    chip: true,
    low: false,
    overhead: false,
    launches: false,
    knockdown: false,
    hitstop: 10,
    hitstun: 18,
    blockstun: 14,
    pushback: 7,
    gaugeGain: 14,
    guardDamage: 9,
    box: [0, 0, 0, 0],
    cancelable: false,
    spawnProjectile: true,
  },
  shoryuken: {
    id: 'shoryuken',
    label: '623P Shoryuken',
    startup: 4,
    active: 14,
    recovery: 22,
    pow: 19,
    stun: 18,
    waza: 'SPECIAL',
    chip: true,
    low: false,
    overhead: false,
    launches: true,
    knockdown: true,
    hitstop: 14,
    hitstun: 28,
    blockstun: 16,
    pushback: 10,
    gaugeGain: 18,
    guardDamage: 14,
    box: [28, 74, 24, 38],
    cancelable: false,
    invulnFrames: [1, 7],
    velX: 3.2,
    velY: 9.2,
  },
  tatsu: {
    id: 'tatsu',
    label: '214K Hurricane',
    startup: 9,
    active: 18,
    recovery: 16,
    pow: 14,
    stun: 13,
    waza: 'SPECIAL',
    chip: true,
    low: false,
    overhead: false,
    launches: true,
    knockdown: true,
    hitstop: 11,
    hitstun: 24,
    blockstun: 13,
    pushback: 9,
    gaugeGain: 16,
    guardDamage: 11,
    box: [4, 54, 48, 16],
    cancelable: false,
    velX: 5.2,
    velY: 2.2,
  },
  super: {
    id: 'super',
    label: '236236P Super',
    startup: 8,
    active: 6,
    recovery: 24,
    pow: 34,
    stun: 0,
    waza: 'SUPER',
    chip: true,
    low: false,
    overhead: false,
    launches: true,
    knockdown: true,
    hitstop: 18,
    hitstun: 34,
    blockstun: 22,
    pushback: 14,
    gaugeGain: 0,
    guardDamage: 12,
    box: [0, 0, 0, 0],
    cancelable: false,
    invulnFrames: [1, 14],
    spawnProjectile: true,
  },
};

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  lp: boolean;
  hp: boolean;
  lk: boolean;
  hk: boolean;
  hadouken: boolean;
  shoryuken: boolean;
  tatsu: boolean;
  superBtn: boolean;
  rollBtn: boolean;
  parryBtn: boolean;
  grooveBtn: boolean; // Custom Combo / MAX / S-Charge
}

export function createEmptyInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    lp: false,
    hp: false,
    lk: false,
    hk: false,
    hadouken: false,
    shoryuken: false,
    tatsu: false,
    superBtn: false,
    rollBtn: false,
    parryBtn: false,
    grooveBtn: false,
  };
}

export interface Spark {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
  radius: number;
  kind: 'hit' | 'guard' | 'parry' | 'jd' | 'super' | 'dust';
}

export interface Callout {
  text: string;
  color: string;
  side: 0 | 1;
  life: number;
  maxLife: number;
}

export interface Projectile {
  id: number;
  owner: 0 | 1;
  x: number;
  y: number;
  vx: number;
  halfW: number;
  halfH: number;
  isSuper: boolean;
  hitsLeft: number;
  hitCooldown: number;
  color: string;
  life: number;
}

export interface AfterImage {
  x: number;
  y: number;
  facing: 1 | -1;
  move: MoveId;
  frame: number;
  color: string;
  alpha: number;
}

export interface FighterState {
  side: 0 | 1;
  fighter: FighterSummary;
  groove: GrooveDef;
  ratio: 1 | 2 | 3 | 4;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  stun: number;
  stunMax: number;
  stunResetTimer: number;
  guardGauge: number;
  guardGaugeMax: number;
  guardRecoverTimer: number;
  gauge: number;
  gaugeMax: number;
  move: MoveId;
  moveFrame: number;
  moveHitConnected: boolean;
  stunTimer: number;
  invulnTimer: number;
  parryWindow: number;
  parryCooldown: number;
  jdWindow: number;
  jdCooldown: number;
  customComboTimer: number; // A-Groove
  maxTimer: number; // S/N-Groove
  rageTimer: number; // K-Groove
  comboCount: number;
  comboDamage: number;
  comboTimer: number;
  lastTapDir: 'fwd' | 'back' | null;
  lastTapTimer: number;
  motionHistory: { dir: number; frame: number }[];
  prevInput: InputState;
  afterImages: AfterImage[];
  wins: number;
  lastActionLabel: string;
}

export interface ArenaConfig {
  p1Fighter: FighterSummary;
  p2Fighter: FighterSummary;
  p1Groove: GrooveDef;
  p2Groove: GrooveDef;
  p1Ratio: 1 | 2 | 3 | 4;
  p2Ratio: 1 | 2 | 3 | 4;
  battleMode: BattleMode;
  revision: Revision;
  dummyMode: DummyMode;
  aiLevel: number;
  roundSeconds: number; // 0 = infinite
  autoRefill: boolean;
  showBoxes: boolean;
}

export interface ArenaSnapshot {
  frame: number;
  round: number;
  timer: number;
  phase: 'INTRO' | 'FIGHT' | 'KO' | 'ROUND_OVER';
  winner: 0 | 1 | 'DRAW' | null;
  lastDamageText: string;
  p1: {
    hp: number;
    maxHp: number;
    gauge: number;
    gaugeMax: number;
    stun: number;
    stunMax: number;
    guard: number;
    guardMax: number;
    combo: number;
    comboDmg: number;
    move: string;
    stateTag: string;
    wins: number;
  };
  p2: {
    hp: number;
    maxHp: number;
    gauge: number;
    gaugeMax: number;
    stun: number;
    stunMax: number;
    guard: number;
    guardMax: number;
    combo: number;
    comboDmg: number;
    move: string;
    stateTag: string;
    wins: number;
  };
}

export const STAGE_HALF_W = 295;
const GRAVITY = -0.46;

export class CvS2FightEngine {
  public config: ArenaConfig;
  public fighters: [FighterState, FighterState];
  public projectiles: Projectile[] = [];
  public sparks: Spark[] = [];
  public callouts: Callout[] = [];
  public frame = 0;
  public round = 1;
  public timerFrames = 99 * 60;
  public phase: 'INTRO' | 'FIGHT' | 'KO' | 'ROUND_OVER' = 'FIGHT';
  public phaseTimer = 0;
  public hitstop = 0;
  public superFlash = 0;
  public superFlashSide: 0 | 1 = 0;
  public slowMo = 0;
  public shakeX = 0;
  public winner: 0 | 1 | 'DRAW' | null = null;
  public lastDamageText = 'Ready — Fight!';
  private nextProjId = 1;

  constructor(config: ArenaConfig) {
    this.config = config;
    this.fighters = [
      this.createFighterState(0, config.p1Fighter, config.p1Groove, config.p1Ratio),
      this.createFighterState(1, config.p2Fighter, config.p2Groove, config.p2Ratio),
    ];
    this.resetRound(false);
  }

  private createFighterState(
    side: 0 | 1,
    fighter: FighterSummary,
    groove: GrooveDef,
    ratio: 1 | 2 | 3 | 4
  ): FighterState {
    const mult = getRatioLifeMult(ratio, this.config.battleMode, fighter, true, this.config.revision);
    const maxHp = Math.round(fighter.vitality * mult);
    return {
      side,
      fighter,
      groove,
      ratio,
      x: side === 0 ? -115 : 115,
      y: 0,
      vx: 0,
      vy: 0,
      facing: side === 0 ? 1 : -1,
      hp: maxHp,
      maxHp,
      stun: 0,
      stunMax: fighter.stunMax,
      stunResetTimer: 0,
      guardGauge: groove.guardGaugeMax,
      guardGaugeMax: groove.guardGaugeMax,
      guardRecoverTimer: 0,
      gauge: groove.id === 'P' ? 0 : groove.gaugeMax * (this.config.dummyMode !== 'CPU' ? 0.5 : 0.35),
      gaugeMax: groove.gaugeMax,
      move: 'idle',
      moveFrame: 0,
      moveHitConnected: false,
      stunTimer: 0,
      invulnTimer: 0,
      parryWindow: 0,
      parryCooldown: 0,
      jdWindow: 0,
      jdCooldown: 0,
      customComboTimer: 0,
      maxTimer: 0,
      rageTimer: 0,
      comboCount: 0,
      comboDamage: 0,
      comboTimer: 0,
      lastTapDir: null,
      lastTapTimer: 0,
      motionHistory: [],
      prevInput: createEmptyInput(),
      afterImages: [],
      wins: 0,
      lastActionLabel: 'IDLE',
    };
  }

  public updateConfig(config: ArenaConfig, hardReset = false) {
    const fighterChanged =
      config.p1Fighter.id !== this.config.p1Fighter.id ||
      config.p2Fighter.id !== this.config.p2Fighter.id ||
      config.p1Groove.id !== this.config.p1Groove.id ||
      config.p2Groove.id !== this.config.p2Groove.id ||
      config.p1Groove.gaugeType !== this.config.p1Groove.gaugeType ||
      config.p2Groove.gaugeType !== this.config.p2Groove.gaugeType ||
      config.p1Ratio !== this.config.p1Ratio ||
      config.p2Ratio !== this.config.p2Ratio ||
      config.battleMode !== this.config.battleMode ||
      config.revision !== this.config.revision;

    this.config = config;
    if (hardReset || fighterChanged) {
      const w0 = this.fighters[0].wins;
      const w1 = this.fighters[1].wins;
      this.fighters = [
        this.createFighterState(0, config.p1Fighter, config.p1Groove, config.p1Ratio),
        this.createFighterState(1, config.p2Fighter, config.p2Groove, config.p2Ratio),
      ];
      if (!hardReset) {
        this.fighters[0].wins = w0;
        this.fighters[1].wins = w1;
      } else {
        this.round = 1;
      }
      this.resetRound(false);
    }
  }

  public resetRound(keepGauge = true) {
    const savedG0 = this.fighters[0].gauge;
    const savedG1 = this.fighters[1].gauge;
    const w0 = this.fighters[0].wins;
    const w1 = this.fighters[1].wins;

    this.fighters[0] = this.createFighterState(0, this.config.p1Fighter, this.config.p1Groove, this.config.p1Ratio);
    this.fighters[1] = this.createFighterState(1, this.config.p2Fighter, this.config.p2Groove, this.config.p2Ratio);
    this.fighters[0].wins = w0;
    this.fighters[1].wins = w1;

    if (keepGauge) {
      this.fighters[0].gauge = savedG0;
      this.fighters[1].gauge = savedG1;
    }

    this.projectiles = [];
    this.sparks = [];
    this.callouts = [];
    this.hitstop = 0;
    this.superFlash = 0;
    this.slowMo = 0;
    this.shakeX = 0;
    this.winner = null;
    this.phase = 'FIGHT';
    this.phaseTimer = 0;
    this.timerFrames = this.config.roundSeconds > 0 ? this.config.roundSeconds * 60 : 99 * 60;
    this.lastDamageText = `Round ${this.round} — Fight!`;
  }

  public step(p1Input: InputState) {
    this.frame++;

    // Slow motion on KO (runs every 3rd frame)
    if (this.slowMo > 0) {
      this.slowMo--;
      if (this.slowMo % 3 !== 0) {
        this.updateEffectsOnly();
        return;
      }
    }

    // Super flash freezes everything except visuals
    if (this.superFlash > 0) {
      this.superFlash--;
      this.updateEffectsOnly();
      return;
    }

    // Hitstop freeze + authentic pl_yure_tbl shake!
    if (this.hitstop > 0) {
      this.hitstop--;
      const yure = ENGINE_TABLES.plYureTbl[Math.min(127, this.hitstop)] ?? 0;
      this.shakeX = (this.hitstop % 2 === 0 ? 1 : -1) * yure * 2.5;
      this.updateEffectsOnly();
      return;
    }
    this.shakeX = 0;

    if (this.phase === 'KO' || this.phase === 'ROUND_OVER') {
      this.phaseTimer++;
      this.updateEffectsOnly();
      if (this.phaseTimer > 125) {
        this.round++;
        this.resetRound(true);
      }
      return;
    }

    // Round clock
    if (this.config.roundSeconds > 0 && this.config.dummyMode === 'CPU') {
      this.timerFrames = Math.max(0, this.timerFrames - 1);
      if (this.timerFrames === 0) {
        const r0 = this.fighters[0].hp / this.fighters[0].maxHp;
        const r1 = this.fighters[1].hp / this.fighters[1].maxHp;
        if (Math.abs(r0 - r1) < 0.001) {
          this.winner = 'DRAW';
          this.pushCallout('DRAW GAME', '#facc15', 0);
        } else if (r0 > r1) {
          this.winner = 0;
          this.fighters[0].wins++;
          this.pushCallout('TIME OVER', '#38bdf8', 0);
        } else {
          this.winner = 1;
          this.fighters[1].wins++;
          this.pushCallout('TIME OVER', '#ef4444', 1);
        }
        this.phase = 'ROUND_OVER';
        this.phaseTimer = 0;
        return;
      }
    }

    const p2Input = this.computeP2Input();

    // Update facing when grounded & free
    for (const f of this.fighters) {
      const opp = this.fighters[f.side === 0 ? 1 : 0];
      if (f.y <= 0 && (f.move === 'idle' || f.move === 'walk_fwd' || f.move === 'walk_back' || f.move === 'crouch' || f.move === 'run')) {
        f.facing = opp.x >= f.x ? 1 : -1;
      }
    }

    // Step fighters in random order (authentic tie-breaker from docs)
    const order: [0, 1] | [1, 0] = Math.random() < 0.5 ? [0, 1] : [1, 0];
    this.updateFighter(this.fighters[order[0]], order[0] === 0 ? p1Input : p2Input);
    this.updateFighter(this.fighters[order[1]], order[1] === 0 ? p1Input : p2Input);

    // Push box separation (oshi_move)
    this.resolvePushBoxes();

    // Projectile updates & clashes (pshl_pshl_check)
    this.updateProjectiles();

    // Hit detection (hit_ck0)
    this.resolveFighterHits();
    this.resolveProjectileHits();

    // Effects
    this.updateEffectsOnly();

    // Training auto-refill
    if (this.config.autoRefill && this.config.dummyMode !== 'CPU') {
      for (const f of this.fighters) {
        if (f.comboTimer <= 0 && f.move !== 'hitstun' && f.move !== 'knockdown' && f.move !== 'dizzy') {
          if (f.hp < f.maxHp) {
            f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.04));
          }
          if (f.stun > 0) f.stun = Math.max(0, f.stun - 2);
          if (f.guardGauge < f.guardGaugeMax) f.guardGauge = Math.min(f.guardGaugeMax, f.guardGauge + 1.5);
        }
      }
    }

    this.fighters[0].prevInput = { ...p1Input };
    this.fighters[1].prevInput = { ...p2Input };
  }

  private updateEffectsOnly() {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      this.sparks[i].life--;
      if (this.sparks[i].life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].life--;
      if (this.callouts[i].life <= 0) this.callouts.splice(i, 1);
    }
    for (const f of this.fighters) {
      for (let i = f.afterImages.length - 1; i >= 0; i--) {
        f.afterImages[i].alpha -= 0.08;
        if (f.afterImages[i].alpha <= 0) f.afterImages.splice(i, 1);
      }
    }
  }

  private pushCallout(text: string, color: string, side: 0 | 1) {
    this.callouts.push({ text, color, side, life: 52, maxLife: 52 });
  }

  private spawnSpark(x: number, y: number, color: string, radius: number, kind: Spark['kind']) {
    this.sparks.push({ x, y, life: kind === 'parry' || kind === 'jd' ? 18 : 12, maxLife: kind === 'parry' || kind === 'jd' ? 18 : 12, color, radius, kind });
  }

  private numpadDir(f: FighterState, inp: InputState): number {
    const fwd = f.facing === 1 ? inp.right : inp.left;
    const back = f.facing === 1 ? inp.left : inp.right;
    const x = fwd ? 1 : back ? -1 : 0;
    const y = inp.up ? 1 : inp.down ? -1 : 0;
    return 5 + x + y * 3;
  }

  private checkMotion(f: FighterState, seq: number[]): boolean {
    const hist = f.motionHistory;
    if (hist.length === 0) return false;
    let si = seq.length - 1;
    let lastFrame = this.frame;
    for (let i = hist.length - 1; i >= 0 && si >= 0; i--) {
      const h = hist[i];
      if (lastFrame - h.frame > 16) return false;
      if (h.dir === seq[si]) {
        lastFrame = h.frame;
        si--;
      }
    }
    return si < 0;
  }

  private updateFighter(f: FighterState, inp: InputState) {
    const prev = f.prevInput;
    const onLP = inp.lp && !prev.lp;
    const onHP = inp.hp && !prev.hp;
    const onLK = inp.lk && !prev.lk;
    const onHK = inp.hk && !prev.hk;
    const onHad = inp.hadouken && !prev.hadouken;
    const onSho = inp.shoryuken && !prev.shoryuken;
    const onTat = inp.tatsu && !prev.tatsu;
    const onSup = inp.superBtn && !prev.superBtn;
    const onRoll = inp.rollBtn && !prev.rollBtn;
    const onParry = inp.parryBtn && !prev.parryBtn;
    const onGroove = inp.grooveBtn && !prev.grooveBtn;

    const fwd = f.facing === 1 ? inp.right : inp.left;
    const back = f.facing === 1 ? inp.left : inp.right;
    const prevFwd = f.facing === 1 ? prev.right : prev.left;
    const prevBack = f.facing === 1 ? prev.left : prev.right;
    const onFwd = fwd && !prevFwd;
    const onBack = back && !prevBack;
    const onDown = inp.down && !prev.down;

    // Motion history
    const dir = this.numpadDir(f, inp);
    const lastHist = f.motionHistory[f.motionHistory.length - 1];
    if (!lastHist || lastHist.dir !== dir) {
      f.motionHistory.push({ dir, frame: this.frame });
      if (f.motionHistory.length > 24) f.motionHistory.shift();
    }

    // Timers
    if (f.invulnTimer > 0) f.invulnTimer--;
    if (f.parryWindow > 0) f.parryWindow--;
    if (f.parryCooldown > 0) f.parryCooldown--;
    if (f.jdWindow > 0) f.jdWindow--;
    if (f.jdCooldown > 0) f.jdCooldown--;
    if (f.lastTapTimer > 0) f.lastTapTimer--;

    if (f.comboTimer > 0) {
      f.comboTimer--;
      if (f.comboTimer === 0) {
        f.comboCount = 0;
        f.comboDamage = 0;
      }
    }

    // Stun decay after stunReset frames
    if (f.stunResetTimer > 0) {
      f.stunResetTimer--;
    } else if (f.stun > 0 && f.move !== 'dizzy') {
      f.stun = Math.max(0, f.stun - 0.35);
    }

    // Guard gauge recovery
    if (f.guardRecoverTimer > 0) {
      f.guardRecoverTimer--;
    } else if (f.guardGauge < f.guardGaugeMax) {
      f.guardGauge = Math.min(f.guardGaugeMax, f.guardGauge + 0.45);
    }

    // Active groove timers (Original Combo, MAX, Rage)
    if (f.customComboTimer > 0) {
      f.customComboTimer--;
      f.gauge = (f.customComboTimer / 420) * f.gaugeMax;
      if (this.frame % 3 === 0) {
        f.afterImages.push({ x: f.x, y: f.y, facing: f.facing, move: f.move, frame: f.moveFrame, color: '#facc15', alpha: 0.65 });
      }
    }
    if (f.maxTimer > 0) {
      f.maxTimer--;
      if (f.groove.id === 'S' || f.groove.gaugeType === 'S_CHARGE') {
        f.gauge = (f.maxTimer / 600) * f.gaugeMax;
      }
    }
    if (f.rageTimer > 0) {
      f.rageTimer--;
      f.gauge = (f.rageTimer / 1080) * f.gaugeMax;
    }

    // Parry (P groove: 6f window on fwd/down tap)
    if (f.groove.abilities.parry && f.parryCooldown === 0 && (onFwd || onDown || onParry)) {
      f.parryWindow = 6;
      f.parryCooldown = 14;
      f.lastActionLabel = 'PARRY WINDOW (6f)';
    }

    // Just Defend (K groove: 8f window on back tap)
    if (f.groove.abilities.justDefend && f.jdCooldown === 0 && (onBack || onParry)) {
      f.jdWindow = 8;
      f.jdCooldown = 14;
      f.lastActionLabel = 'JD WINDOW (8f)';
    }

    // Handle stunned / hit / knockdown / dizzy / guard_break
    if (f.move === 'ko') {
      this.applyPhysics(f);
      return;
    }

    if (
      f.move === 'hitstun' ||
      f.move === 'blockstun' ||
      f.move === 'guard_break' ||
      f.move === 'dizzy' ||
      f.move === 'knockdown'
    ) {
      f.moveFrame++;
      f.stunTimer--;
      this.applyPhysics(f);
      if (f.move === 'blockstun' && f.groove.abilities.guardCancelAttack && onFwd && onHP && f.gauge >= f.gaugeMax * 0.33) {
        f.gauge -= f.gaugeMax * 0.33;
        this.startMove(f, 'shoryuken');
        this.pushCallout('GUARD CANCEL!', '#facc15', f.side);
        return;
      }
      if (f.stunTimer <= 0 && f.y <= 0) {
        if (f.move === 'dizzy') f.stun = 0;
        f.move = 'idle';
        f.moveFrame = 0;
        f.lastActionLabel = 'RECOVER';
      }
      return;
    }

    // Handle roll / dodge
    if (f.move === 'roll' || f.move === 'dodge') {
      f.moveFrame++;
      if (f.move === 'roll') {
        f.x += f.facing * f.fighter.rollFwd * 0.85;
      }
      this.clampStage(f);
      if (f.moveFrame >= 28) {
        f.move = 'idle';
        f.moveFrame = 0;
      }
      return;
    }

    // Handle S-Groove manual charge
    if (f.move === 'charge_s') {
      const rate = f.hp / f.maxHp <= 0.3 ? 1.55 : 0.95;
      f.gauge = Math.min(f.gaugeMax, f.gauge + rate);
      if (f.gauge >= f.gaugeMax) {
        f.maxTimer = 600;
        f.move = 'idle';
        this.pushCallout('MAX!', '#fb923c', f.side);
        sfx.superFlash();
        return;
      }
      if (!inp.grooveBtn && !(inp.hp && inp.hk)) {
        f.move = 'idle';
      }
      return;
    }

    // Handle active attack moves
    const currentSpec = MOVES[f.move];
    if (currentSpec) {
      f.moveFrame++;
      if (currentSpec.invulnFrames && f.moveFrame >= currentSpec.invulnFrames[0] && f.moveFrame <= currentSpec.invulnFrames[1]) {
        f.invulnTimer = 2;
      }
      if (currentSpec.spawnProjectile && f.moveFrame === currentSpec.startup) {
        this.spawnProjectile(f, currentSpec.id === 'super');
      }
      if (currentSpec.id === 'shoryuken' && f.moveFrame === currentSpec.startup) {
        f.vx = f.facing * (currentSpec.velX ?? 3);
        f.vy = currentSpec.velY ?? 9;
      }
      if (currentSpec.id === 'tatsu' && f.moveFrame >= currentSpec.startup && f.moveFrame <= currentSpec.startup + currentSpec.active) {
        f.vx = f.facing * (currentSpec.velX ?? 5);
        if (f.moveFrame === currentSpec.startup) f.vy = currentSpec.velY ?? 2;
      }

      // Canceling (special cancel or A-Groove Original Combo free cancel!)
      const allowCancel =
        (f.moveHitConnected && currentSpec.cancelable) ||
        (f.customComboTimer > 0 && f.moveHitConnected && f.move !== 'super');

      if (allowCancel) {
        if (this.tryStartSpecialOrSuper(f, inp, onHad, onSho, onTat, onSup, onLP, onHP, onLK, onHK)) {
          return;
        }
        if (f.customComboTimer > 0 && (onLP || onHP || onLK || onHK)) {
          const nextMove: MoveId = onHK ? 'hk' : onHP ? 'hp' : onLK ? 'lk' : 'lp';
          this.startMove(f, nextMove);
          return;
        }
      }

      this.applyPhysics(f);
      const total = currentSpec.startup + currentSpec.active + currentSpec.recovery;
      if (f.moveFrame >= total && (f.y <= 0 || currentSpec.id !== 'shoryuken')) {
        if (f.y > 0) {
          f.move = 'jump';
        } else {
          f.move = 'idle';
          f.y = 0;
          f.vy = 0;
        }
        f.moveFrame = 0;
      }
      return;
    }

    // Handle dash
    if (f.move === 'dash_fwd' || f.move === 'dash_back') {
      f.moveFrame++;
      f.vx = f.facing * (f.move === 'dash_fwd' ? f.fighter.dashFwdX * 0.85 : -f.fighter.dashBackX * 0.85);
      this.applyPhysics(f);
      if (f.moveFrame >= 12) {
        f.move = 'idle';
        f.vx = 0;
      }
      return;
    }

    // Check groove activation (HP+HK or grooveBtn)
    if (onGroove || (onHP && inp.hk) || (onHK && inp.hp)) {
      if (f.groove.gaugeType === 'A_BAR' && f.gauge >= f.gaugeMax * 0.99 && f.customComboTimer === 0) {
        f.customComboTimer = 420;
        this.superFlash = 14;
        this.superFlashSide = f.side;
        this.pushCallout('ORIGINAL COMBO!', '#facc15', f.side);
        sfx.superFlash();
        return;
      }
      if (f.groove.gaugeType === 'N_STOCK3' && f.gauge >= 100 && f.maxTimer === 0) {
        f.gauge -= 100;
        f.maxTimer = 900;
        this.pushCallout('MAX MODE!', '#34d399', f.side);
        sfx.superFlash();
        return;
      }
      if (f.groove.gaugeType === 'S_CHARGE' && f.y <= 0 && f.maxTimer === 0) {
        f.move = 'charge_s';
        f.vx = 0;
        f.lastActionLabel = 'CHARGING MAX';
        return;
      }
    }

    // Roll / Dodge
    if ((onRoll || (onLP && inp.lk)) && f.y <= 0 && f.groove.abilities.evade !== 'none') {
      f.move = f.groove.abilities.evade;
      f.moveFrame = 0;
      f.invulnTimer = 24;
      f.vx = 0;
      f.lastActionLabel = f.move === 'roll' ? 'ROLL (24f INV)' : 'DODGE';
      return;
    }

    // Try specials/supers first (exact CvS2 priority: supers → specials → normals)
    if (this.tryStartSpecialOrSuper(f, inp, onHad, onSho, onTat, onSup, onLP, onHP, onLK, onHK)) {
      return;
    }

    // Normal attacks
    if (f.y > 0) {
      if (onLP || onHP || onLK || onHK) {
        this.startMove(f, 'j_hp');
        return;
      }
    } else {
      if (inp.down) {
        if (onHK) {
          this.startMove(f, 'cr_hk');
          return;
        }
        if (onLP || onLK || onHP) {
          this.startMove(f, 'cr_lp');
          return;
        }
      } else {
        if (onLP) { this.startMove(f, 'lp'); return; }
        if (onHP) { this.startMove(f, 'hp'); return; }
        if (onLK) { this.startMove(f, 'lk'); return; }
        if (onHK) { this.startMove(f, 'hk'); return; }
      }
    }

    // Double-tap dash / run
    if (onFwd && f.y <= 0) {
      if (f.lastTapDir === 'fwd' && f.lastTapTimer > 0) {
        if (f.groove.abilities.moveType === 'run') {
          f.move = 'run';
          f.lastActionLabel = 'RUN';
        } else {
          f.move = 'dash_fwd';
          f.moveFrame = 0;
          f.lastActionLabel = 'DASH';
        }
      }
      f.lastTapDir = 'fwd';
      f.lastTapTimer = 12;
    }
    if (onBack && f.y <= 0) {
      if (f.lastTapDir === 'back' && f.lastTapTimer > 0) {
        f.move = 'dash_back';
        f.moveFrame = 0;
        f.invulnTimer = 6;
        f.lastActionLabel = 'BACKDASH';
      }
      f.lastTapDir = 'back';
      f.lastTapTimer = 12;
    }

    // Ground locomotion & jump
    if (f.y <= 0) {
      if (inp.up) {
        const j = fwd ? f.fighter.jumpFwd : back ? f.fighter.jumpBack : f.fighter.jumpNeutral;
        f.vx = f.facing * (fwd ? Math.abs(j.vx) : back ? -Math.abs(j.vx) : 0) * 0.95;
        f.vy = Math.abs(j.vy) * (f.groove.abilities.shortHop && !prev.up ? 1.15 : 1.38);
        f.move = 'jump';
        f.lastActionLabel = 'JUMP';
      } else if (inp.down) {
        f.vx = 0;
        f.move = 'crouch';
        f.lastActionLabel = 'CROUCH';
      } else if (fwd) {
        if (f.move === 'run') {
          f.vx = f.facing * f.fighter.runSpd * 0.9;
        } else {
          f.vx = f.facing * f.fighter.walkFwd * 0.95;
          f.move = 'walk_fwd';
          f.lastActionLabel = 'WALK FWD';
        }
      } else if (back) {
        f.vx = -f.facing * f.fighter.walkBack * 0.95;
        f.move = 'walk_back';
        f.lastActionLabel = 'WALK BACK';
      } else {
        f.vx = 0;
        f.move = 'idle';
        f.lastActionLabel = 'IDLE';
      }
    }

    this.applyPhysics(f);
  }

  private canSuper(f: FighterState): boolean {
    const gt = f.groove.gaugeType;
    if (gt === 'C_LEVEL3') return f.gauge >= 100;
    if (gt === 'A_BAR') return f.gauge >= 100;
    if (gt === 'P_BAR') return f.gauge >= 299;
    if (gt === 'S_CHARGE') return f.maxTimer > 0 || f.hp / f.maxHp <= 0.3;
    if (gt === 'N_STOCK3') return f.gauge >= 100 || f.maxTimer > 0;
    if (gt === 'K_RAGE') return f.rageTimer > 0;
    return false;
  }

  private spendSuper(f: FighterState) {
    const gt = f.groove.gaugeType;
    if (gt === 'C_LEVEL3') f.gauge = Math.max(0, f.gauge - 100);
    else if (gt === 'A_BAR') f.gauge = Math.max(0, f.gauge - 100);
    else if (gt === 'P_BAR') f.gauge = 0;
    else if (gt === 'S_CHARGE') { f.maxTimer = 0; f.gauge = 0; }
    else if (gt === 'N_STOCK3') {
      if (f.maxTimer > 0) f.maxTimer = 0;
      else f.gauge = Math.max(0, f.gauge - 100);
    } else if (gt === 'K_RAGE') { f.rageTimer = 0; f.gauge = 0; }
  }

  private tryStartSpecialOrSuper(
    f: FighterState,
    _inp: InputState,
    onHad: boolean,
    onSho: boolean,
    onTat: boolean,
    onSup: boolean,
    onLP: boolean,
    onHP: boolean,
    onLK: boolean,
    onHK: boolean
  ): boolean {
    const isPunch = onLP || onHP;
    const isKick = onLK || onHK;

    // Super check (236236P or shortcut button)
    if ((onSup || (isPunch && this.checkMotion(f, [2, 3, 6, 2, 3, 6]))) && this.canSuper(f)) {
      this.spendSuper(f);
      this.startMove(f, 'super');
      this.superFlash = 26;
      this.superFlashSide = f.side;
      this.pushCallout('SUPER COMBO!', f.groove.color, f.side);
      sfx.superFlash();
      return true;
    }

    // Shoryuken (623P or shortcut)
    if ((onSho || (isPunch && this.checkMotion(f, [6, 2, 3]))) && f.y <= 0) {
      this.startMove(f, 'shoryuken');
      return true;
    }

    // Hadouken (236P or shortcut)
    if ((onHad || (isPunch && this.checkMotion(f, [2, 3, 6]))) && !this.hasOwnProjectile(f.side)) {
      this.startMove(f, 'hadouken');
      return true;
    }

    // Tatsumaki (214K or shortcut)
    if (onTat || (isKick && this.checkMotion(f, [2, 1, 4]))) {
      this.startMove(f, 'tatsu');
      return true;
    }

    return false;
  }

  private hasOwnProjectile(side: 0 | 1): boolean {
    return this.projectiles.some((p) => p.owner === side);
  }

  private startMove(f: FighterState, move: MoveId) {
    f.move = move;
    f.moveFrame = 0;
    f.moveHitConnected = false;
    f.vx = 0;
    const spec = MOVES[move];
    if (spec) {
      f.lastActionLabel = spec.label;
      if (f.groove.id !== 'S' && f.groove.id !== 'K' && move !== 'super') {
        // Small whiff build
        this.addGauge(f, 2);
      }
    }
  }

  private addGauge(f: FighterState, amount: number, allowSK = false) {
    if (!allowSK && (f.groove.gaugeType === 'S_CHARGE' || f.groove.gaugeType === 'K_RAGE')) return;
    if (f.customComboTimer > 0 || f.rageTimer > 0) return;
    f.gauge = Math.min(f.gaugeMax, f.gauge + amount);
    if (f.groove.gaugeType === 'K_RAGE' && f.gauge >= f.gaugeMax && f.rageTimer === 0) {
      f.rageTimer = 1080;
      this.pushCallout('RAGE!', '#ef4444', f.side);
      sfx.superFlash();
    }
  }

  private spawnProjectile(f: FighterState, isSuper: boolean) {
    sfx.hadouken();
    this.projectiles.push({
      id: this.nextProjId++,
      owner: f.side,
      x: f.x + f.facing * 42,
      y: Math.max(54, f.y + 56),
      vx: f.facing * (isSuper ? 8.8 : 5.6),
      halfW: isSuper ? 26 : 16,
      halfH: isSuper ? 26 : 14,
      isSuper,
      hitsLeft: isSuper ? 5 : 1,
      hitCooldown: 0,
      color: isSuper ? f.groove.color : f.side === 0 ? '#38bdf8' : '#fb923c',
      life: 160,
    });
  }

  private applyPhysics(f: FighterState) {
    f.x += f.vx;
    if (f.y > 0 || f.vy !== 0) {
      f.y += f.vy;
      f.vy += GRAVITY;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
        f.vx *= 0.35;
        if (f.move === 'jump' || f.move === 'j_hp') {
          f.move = 'idle';
          f.moveFrame = 0;
        }
      }
    } else if (f.move === 'hitstun' || f.move === 'blockstun') {
      f.vx *= 0.82;
    }
    this.clampStage(f);
  }

  private clampStage(f: FighterState) {
    if (f.x < -STAGE_HALF_W) {
      f.x = -STAGE_HALF_W;
      if (f.vx < 0) f.vx = 0;
    }
    if (f.x > STAGE_HALF_W) {
      f.x = STAGE_HALF_W;
      if (f.vx > 0) f.vx = 0;
    }
  }

  private resolvePushBoxes() {
    const a = this.fighters[0];
    const b = this.fighters[1];
    if (Math.abs(a.y - b.y) > 74) return;
    const minDist = 42;
    const dx = b.x - a.x;
    const dist = Math.abs(dx);
    if (dist < minDist) {
      const push = (minDist - dist) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
      this.clampStage(a);
      this.clampStage(b);
    }
  }

  private updateProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx;
      p.life--;
      if (p.hitCooldown > 0) p.hitCooldown--;
      if (p.life <= 0 || Math.abs(p.x) > STAGE_HALF_W + 70) {
        this.projectiles.splice(i, 1);
      }
    }

    // Projectile vs projectile clash
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      for (let j = i - 1; j >= 0; j--) {
        const a = this.projectiles[i];
        const b = this.projectiles[j];
        if (!a || !b || a.owner === b.owner) continue;
        if (Math.abs(a.x - b.x) < a.halfW + b.halfW && Math.abs(a.y - b.y) < a.halfH + b.halfH) {
          this.spawnSpark((a.x + b.x) / 2, (a.y + b.y) / 2, '#facc15', 34, 'hit');
          sfx.block();
          a.hitsLeft--;
          b.hitsLeft--;
          if (a.hitsLeft <= 0) this.projectiles.splice(i, 1);
          if (b.hitsLeft <= 0) this.projectiles.splice(j, 1);
          break;
        }
      }
    }
  }

  public getHurtBox(f: FighterState): BoxTuple {
    const isCrouch = f.move === 'crouch' || f.move === 'cr_lp' || f.move === 'cr_hk';
    const isDown = f.move === 'knockdown' || f.move === 'ko';
    if (isDown) return [f.x, f.y + 14, 34, 14];
    if (isCrouch) return [f.x, f.y + 34, 24, 34];
    return [f.x, f.y + 49, 22, 49];
  }

  public getActiveHitBox(f: FighterState): BoxTuple | null {
    const spec = MOVES[f.move];
    if (!spec || spec.spawnProjectile) return null;
    if (f.moveFrame >= spec.startup && f.moveFrame < spec.startup + spec.active) {
      return [
        f.x + f.facing * spec.box[0],
        f.y + spec.box[1],
        spec.box[2],
        spec.box[3],
      ];
    }
    return null;
  }

  private boxesOverlap(a: BoxTuple, b: BoxTuple): boolean {
    return (
      Math.abs(a[0] - b[0]) < a[2] + b[2] &&
      Math.abs(a[1] - b[1]) < a[3] + b[3]
    );
  }

  private resolveFighterHits() {
    for (const att of this.fighters) {
      if (att.moveHitConnected) continue;
      const spec = MOVES[att.move];
      if (!spec || spec.spawnProjectile) continue;
      const hitBox = this.getActiveHitBox(att);
      if (!hitBox) continue;
      const def = this.fighters[att.side === 0 ? 1 : 0];
      if (def.invulnTimer > 0 || def.move === 'ko' || def.move === 'knockdown') continue;
      const hurtBox = this.getHurtBox(def);
      if (this.boxesOverlap(hitBox, hurtBox)) {
        att.moveHitConnected = true;
        this.applyHit(att, def, spec, (hitBox[0] + hurtBox[0]) / 2, (hitBox[1] + hurtBox[1]) / 2);
      }
    }
  }

  private resolveProjectileHits() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.hitCooldown > 0) continue;
      const att = this.fighters[p.owner];
      const def = this.fighters[p.owner === 0 ? 1 : 0];
      if (def.invulnTimer > 0 || def.move === 'ko' || def.move === 'knockdown') continue;
      const pBox: BoxTuple = [p.x, p.y, p.halfW, p.halfH];
      const hurtBox = this.getHurtBox(def);
      if (this.boxesOverlap(pBox, hurtBox)) {
        const spec = p.isSuper ? MOVES.super : MOVES.hadouken;
        this.applyHit(att, def, spec, p.x, p.y);
        p.hitsLeft--;
        p.hitCooldown = 7;
        if (p.hitsLeft <= 0) {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private applyHit(att: FighterState, def: FighterState, spec: MoveSpec, sx: number, sy: number) {
    // 1. Check Parry (P-groove)
    const dummyParry = def.side === 1 && this.config.dummyMode === 'PARRY';
    if (spec.waza !== 'SUPER' && (def.parryWindow > 0 || dummyParry) && def.groove.abilities.parry) {
      this.hitstop = 10;
      this.addGauge(def, 28, true);
      def.parryWindow = 0;
      def.move = 'idle';
      this.spawnSpark(sx, sy, '#38bdf8', 38, 'parry');
      this.pushCallout('PARRY!', '#38bdf8', def.side);
      this.lastDamageText = `${def.fighter.name} PARRIED ${spec.label}! (+Gauge)`;
      sfx.parry();
      return;
    }

    // 2. Check Just Defend (K-groove)
    const dummyJD = def.side === 1 && this.config.dummyMode === 'JUST_DEFEND';
    if ((def.jdWindow > 0 || dummyJD) && def.groove.abilities.justDefend) {
      this.hitstop = 9;
      def.hp = Math.min(def.maxHp, def.hp + Math.round(def.maxHp * 0.035));
      this.addGauge(def, 16, true);
      def.jdWindow = 0;
      def.move = 'blockstun';
      def.stunTimer = Math.max(4, spec.blockstun - 5);
      this.spawnSpark(sx, sy, '#34d399', 36, 'jd');
      this.pushCallout('JUST DEFEND!', '#34d399', def.side);
      this.lastDamageText = `${def.fighter.name} JUST DEFENDED ${spec.label}! (+HP, +Gauge)`;
      sfx.justDefend();
      return;
    }

    // 3. Check Guard
    const defInp = def.side === 1 ? this.computeP2Input() : def.prevInput;
    const holdingBack = def.facing === 1 ? defInp.left : defInp.right;
    const isCrouch = def.move === 'crouch' || defInp.down;
    const canGuardState =
      def.move === 'idle' ||
      def.move === 'walk_back' ||
      def.move === 'crouch' ||
      def.move === 'blockstun' ||
      (def.y > 0 && def.groove.abilities.airGuard);
    const guardHeightOk =
      (spec.low && isCrouch) || (spec.overhead && !isCrouch) || (!spec.low && !spec.overhead);

    const isGuarded =
      (holdingBack || (def.side === 1 && this.config.dummyMode === 'GUARD')) &&
      canGuardState &&
      (def.side === 1 && this.config.dummyMode === 'GUARD' ? true : guardHeightOk);

    // 4. Counter hit check
    const defAttacking = Boolean(MOVES[def.move]);
    const isCounter =
      defAttacking || (def.side === 1 && this.config.dummyMode === 'COUNTER');

    // Compute exact CvS2 damage!
    const nextCombo = isGuarded ? 0 : def.comboCount + 1;
    const dmgRes = calcCvS2Damage({
      attacker: att.fighter,
      defender: def.fighter,
      power: spec.pow,
      waza: spec.waza,
      aiLevel: this.config.aiLevel,
      isPlayerAttacker: att.side === 0,
      comboHits: Math.max(1, nextCombo),
      isCounterHit: !isGuarded && isCounter,
      isGuarded,
      hasChip: spec.chip,
      isCustomCombo: att.customComboTimer > 0,
      attackerGroove: att.groove.id,
      attackerGaugeRatio: att.gaugeMax > 0 ? att.gauge / att.gaugeMax : 0,
      attackerMaxActive: att.maxTimer > 0,
      attackerRageActive: att.rageTimer > 0,
      attackerHpRatio: att.hp / att.maxHp,
      attackerRatio: att.ratio,
      defenderGroove: def.groove.id,
      defenderRageActive: def.rageTimer > 0,
      defenderHpRatio: def.hp / def.maxHp,
      defenderRatio: def.ratio,
      battleMode: this.config.battleMode,
      revision: this.config.revision,
      isCpuBoss: att.side === 1 && this.config.dummyMode === 'CPU' && att.fighter.isSecretBoss,
      damageSetting: 1.0,
    });

    if (isGuarded) {
      def.hp = Math.max(1, def.hp - dmgRes.finalUnits);
      def.move = 'blockstun';
      def.moveFrame = 0;
      def.stunTimer = spec.blockstun;
      def.vx = att.facing * spec.pushback * 0.7;
      def.guardGauge -= spec.guardDamage * (def.y > 0 ? 1.6 : 1);
      def.guardRecoverTimer = 110;
      this.hitstop = Math.max(6, spec.hitstop - 3);
      this.addGauge(att, spec.gaugeGain * 0.5);
      if (def.groove.gaugeType === 'K_RAGE') this.addGauge(def, 6, true);
      this.spawnSpark(sx, sy, '#93c5fd', 22, 'guard');
      sfx.block();

      if (def.guardGauge <= 0) {
        def.guardGauge = def.guardGaugeMax;
        def.move = 'guard_break';
        def.stunTimer = 58;
        this.pushCallout('GUARD BREAK!', '#f87171', def.side);
        this.lastDamageText = `GUARD BREAK! ${def.fighter.name} exposed!`;
      } else {
        this.lastDamageText = `BLOCKED ${spec.label} — Chip ${dmgRes.finalDamage} (${dmgRes.percentOfMax.toFixed(1)}%)`;
      }
      return;
    }

    // Direct Hit!
    def.hp = Math.max(0, def.hp - dmgRes.finalUnits);
    def.comboCount = nextCombo;
    def.comboDamage += dmgRes.finalDamage;
    def.comboTimer = 54;
    def.stun = Math.min(def.stunMax, def.stun + spec.stun * (isCounter ? 1.2 : 1));
    def.stunResetTimer = def.fighter.stunReset;

    this.hitstop = spec.hitstop + (isCounter ? 3 : 0);
    this.addGauge(att, spec.gaugeGain);
    if (def.groove.gaugeType === 'K_RAGE') {
      this.addGauge(def, Math.max(8, dmgRes.finalDamage * 0.85), true);
    }

    if (isCounter) {
      this.pushCallout('COUNTER!', '#facc15', att.side);
      this.spawnSpark(sx, sy, '#facc15', 36, 'hit');
      sfx.counterHit();
    } else if (spec.pow >= 12) {
      this.spawnSpark(sx, sy, '#fb923c', 32, 'hit');
      sfx.heavyHit();
    } else {
      this.spawnSpark(sx, sy, '#fef08a', 22, 'hit');
      sfx.lightHit();
    }

    const hitDetail = `${att.fighter.name} ${spec.label}${isCounter ? ' [CH]' : ''} → ${dmgRes.finalDamage} dmg (${dmgRes.percentOfMax.toFixed(1)}%)`;
    this.lastDamageText = hitDetail;

    if (def.hp <= 0) {
      def.move = 'ko';
      def.vx = att.facing * 6;
      def.vy = 8.5;
      att.wins++;
      this.winner = att.side;
      this.phase = 'KO';
      this.phaseTimer = 0;
      this.slowMo = 45;
      this.pushCallout('K.O.!', '#ef4444', att.side);
      sfx.ko();
      return;
    }

    if (def.stun >= def.stunMax) {
      def.move = 'dizzy';
      def.moveFrame = 0;
      def.stunTimer = 95;
      def.stun = def.stunMax;
      this.pushCallout('DIZZY!', '#fb923c', def.side);
    } else if (spec.knockdown || spec.launches || def.y > 0) {
      def.move = 'knockdown';
      def.moveFrame = 0;
      def.stunTimer = 42;
      def.vx = att.facing * spec.pushback * 0.7;
      def.vy = spec.launches ? 8.2 : 5.0;
    } else {
      def.move = 'hitstun';
      def.moveFrame = 0;
      def.stunTimer = spec.hitstun + (isCounter ? 4 : 0);
      def.vx = att.facing * spec.pushback;
    }
  }

  private computeP2Input(): InputState {
    const inp = createEmptyInput();
    const mode = this.config.dummyMode;
    const p2 = this.fighters[1];
    const p1 = this.fighters[0];

    if (mode === 'STAND' || mode === 'COUNTER') return inp;
    if (mode === 'CROUCH') { inp.down = true; return inp; }
    if (mode === 'GUARD') {
      if (p2.facing === 1) inp.left = true;
      else inp.right = true;
      return inp;
    }
    if (mode === 'PARRY' || mode === 'JUST_DEFEND') return inp;

    // CPU AI scaled by aiLevel (0..31)
    const dist = Math.abs(p1.x - p2.x);
    const aggro = 0.015 + (this.config.aiLevel / 31) * 0.045;
    const blockChance = 0.15 + (this.config.aiLevel / 31) * 0.55;

    const p1Attacking = Boolean(MOVES[p1.move]) || this.projectiles.some((p) => p.owner === 0);
    if (p1Attacking && dist < 170 && Math.random() < blockChance) {
      if (p2.facing === 1) inp.left = true;
      else inp.right = true;
      if (Math.random() < 0.3) inp.down = true;
      return inp;
    }

    if (dist > 145) {
      if (p2.facing === 1) inp.right = true;
      else inp.left = true;
      if (Math.random() < aggro * 0.35 && !this.hasOwnProjectile(1)) {
        inp.hadouken = true;
      }
      if (Math.random() < 0.012) inp.up = true;
    } else if (dist > 82) {
      if (Math.random() < aggro) {
        const r = Math.random();
        if (r < 0.32) inp.hk = true;
        else if (r < 0.56) inp.hp = true;
        else if (r < 0.72) inp.tatsu = true;
        else if (r < 0.86 && this.canSuper(p2)) inp.superBtn = true;
        else inp.hadouken = true;
      } else {
        if (p2.facing === 1) inp.right = true;
        else inp.left = true;
      }
    } else {
      if (Math.random() < aggro * 1.1) {
        const r = Math.random();
        if (r < 0.28) inp.lp = true;
        else if (r < 0.52) inp.lk = true;
        else if (r < 0.72) inp.hp = true;
        else if (r < 0.86) inp.shoryuken = true;
        else if (this.canSuper(p2)) inp.superBtn = true;
        else {
          inp.down = true;
          inp.hk = true;
        }
      }
    }

    return inp;
  }

  public getSnapshot(): ArenaSnapshot {
    const tag = (f: FighterState) => {
      if (f.customComboTimer > 0) return 'ORIGINAL COMBO';
      if (f.rageTimer > 0) return 'RAGE';
      if (f.maxTimer > 0) return 'MAX';
      if (f.move === 'dizzy') return 'DIZZY';
      if (f.move === 'guard_break') return 'GUARD BREAK';
      return f.lastActionLabel;
    };
    return {
      frame: this.frame,
      round: this.round,
      timer: Math.ceil(this.timerFrames / 60),
      phase: this.phase,
      winner: this.winner,
      lastDamageText: this.lastDamageText,
      p1: {
        hp: this.fighters[0].hp,
        maxHp: this.fighters[0].maxHp,
        gauge: this.fighters[0].gauge,
        gaugeMax: this.fighters[0].gaugeMax,
        stun: this.fighters[0].stun,
        stunMax: this.fighters[0].stunMax,
        guard: this.fighters[0].guardGauge,
        guardMax: this.fighters[0].guardGaugeMax,
        combo: this.fighters[0].comboCount,
        comboDmg: this.fighters[0].comboDamage,
        move: this.fighters[0].move,
        stateTag: tag(this.fighters[0]),
        wins: this.fighters[0].wins,
      },
      p2: {
        hp: this.fighters[1].hp,
        maxHp: this.fighters[1].maxHp,
        gauge: this.fighters[1].gauge,
        gaugeMax: this.fighters[1].gaugeMax,
        stun: this.fighters[1].stun,
        stunMax: this.fighters[1].stunMax,
        guard: this.fighters[1].guardGauge,
        guardMax: this.fighters[1].guardGaugeMax,
        combo: this.fighters[1].comboCount,
        comboDmg: this.fighters[1].comboDamage,
        move: this.fighters[1].move,
        stateTag: tag(this.fighters[1]),
        wins: this.fighters[1].wins,
      },
    };
  }
}
