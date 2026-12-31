import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  Keyboard,
} from 'lucide-react';
import { FIGHTERS } from '../engine/cvs2Data';
import { GROOVES, GROOVE_ORDER } from '../engine/grooves';
import {
  CvS2FightEngine,
  STAGE_HALF_W,
  createEmptyInput,
  type ArenaConfig,
  type ArenaSnapshot,
  type DummyMode,
  type FighterState,
  type InputState,
} from '../engine/fightEngine';
import { isAudioMuted, setAudioMuted } from '../engine/audio';
import type { BattleMode, GrooveDef, GrooveId, Revision } from '../engine/types';

interface ArenaViewProps {
  customGroove: GrooveDef;
  revision: Revision;
  onChangeRevision: (r: Revision) => void;
}

const CANVAS_W = 960;
const CANVAS_H = 420;
const FLOOR_Y = 362;
const SCALE = 1.48;

function drawFighterSilhouette(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  cx: number,
  cy: number,
  colorPrimary: string,
  colorAccent: string,
  alpha = 1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(f.facing * SCALE, SCALE);
  ctx.globalAlpha = alpha;

  const isCrouch = f.move === 'crouch' || f.move === 'cr_lp' || f.move === 'cr_hk';
  const isDown = f.move === 'knockdown' || f.move === 'ko';
  const isHit = f.move === 'hitstun' || f.move === 'guard_break' || f.move === 'dizzy';
  const isBlock = f.move === 'blockstun';
  const isRoll = f.move === 'roll';
  const t = f.moveFrame;

  // Shadow on floor
  if (alpha > 0.9 && f.y < 120) {
    ctx.save();
    ctx.translate(0, f.y);
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.42 - f.y * 0.003)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(12, 24 - f.y * 0.08), 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Aura for MAX / Rage / Original Combo
  if (alpha > 0.9 && (f.customComboTimer > 0 || f.maxTimer > 0 || f.rageTimer > 0)) {
    const auraColor = f.customComboTimer > 0 ? '#facc15' : f.rageTimer > 0 ? '#ef4444' : '#34d399';
    ctx.save();
    const pulse = 1 + Math.sin(Date.now() * 0.02) * 0.08;
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(0, -48, 28 * pulse, 52 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (isRoll) {
    ctx.translate(0, -28);
    ctx.rotate((t * 0.45) % (Math.PI * 2));
    ctx.fillStyle = colorPrimary;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colorAccent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 1.2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (isDown) {
    ctx.fillStyle = colorPrimary;
    ctx.fillRect(-30, -14, 48, 13);
    ctx.fillStyle = colorAccent;
    ctx.beginPath();
    ctx.arc(-28, -11, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const bob =
    f.move === 'idle'
      ? Math.sin(Date.now() * 0.008 + f.side * 2) * 2
      : f.move === 'walk_fwd' || f.move === 'walk_back' || f.move === 'run'
      ? Math.abs(Math.sin(Date.now() * 0.018)) * -4
      : 0;

  const hipY = isCrouch ? -24 : -38 + bob;
  const shoulderY = isCrouch ? -48 : -72 + bob;
  const headY = isCrouch ? -60 : -85 + bob;
  const leanX = isHit ? -10 : isBlock ? -4 : f.move === 'run' ? 12 : f.move === 'hadouken' ? 6 : 0;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Back leg
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-4, hipY);
  if (f.move === 'cr_hk') {
    ctx.lineTo(-14, -14);
    ctx.lineTo(-22, -4);
  } else if (f.move === 'tatsu') {
    ctx.lineTo(-34, -46);
  } else {
    const stride = f.move === 'walk_fwd' || f.move === 'run' ? Math.sin(Date.now() * 0.02) * 14 : 0;
    ctx.lineTo(-12 - stride * 0.5, hipY * 0.45);
    ctx.lineTo(-15 - stride, -3);
  }
  ctx.stroke();

  // Front leg
  ctx.strokeStyle = colorPrimary;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(4, hipY);
  if (f.move === 'hk') {
    ctx.lineTo(28, -56);
    ctx.lineTo(62, -60);
  } else if (f.move === 'lk') {
    ctx.lineTo(24, -30);
    ctx.lineTo(48, -28);
  } else if (f.move === 'cr_hk') {
    ctx.lineTo(34, -14);
    ctx.lineTo(68, -10);
  } else if (f.move === 'tatsu') {
    ctx.lineTo(28, -52);
    ctx.lineTo(48, -52);
  } else {
    const stride = f.move === 'walk_fwd' || f.move === 'run' ? Math.sin(Date.now() * 0.02) * 14 : 0;
    ctx.lineTo(12 + stride * 0.5, hipY * 0.45);
    ctx.lineTo(14 + stride, -3);
  }
  ctx.stroke();

  // Torso (gi / jacket)
  ctx.fillStyle = colorPrimary;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-13 + leanX * 0.4, hipY + 2);
  ctx.lineTo(-16 + leanX, shoulderY);
  ctx.lineTo(16 + leanX, shoulderY);
  ctx.lineTo(13 + leanX * 0.4, hipY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Belt / sash
  ctx.fillStyle = colorAccent;
  ctx.fillRect(-14 + leanX * 0.4, hipY - 4, 28, 7);

  // Flowing headband / scarf tails
  const wave = Math.sin(Date.now() * 0.02 + f.side) * 5;
  ctx.strokeStyle = colorAccent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-6 + leanX, headY - 3);
  ctx.quadraticCurveTo(-18 + leanX, headY - 6 + wave, -28 + leanX, headY + 4 - wave);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#fde68a';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(leanX, headY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair / headband
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(leanX, headY - 3, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colorAccent;
  ctx.fillRect(leanX - 11, headY - 5, 22, 4);

  // Arms
  ctx.strokeStyle = colorPrimary;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(8 + leanX, shoulderY + 4);
  if (f.move === 'lp' || f.move === 'cr_lp') {
    ctx.lineTo(44, shoulderY + 4);
  } else if (f.move === 'hp') {
    ctx.lineTo(54, shoulderY + 8);
  } else if (f.move === 'j_hp') {
    ctx.lineTo(40, shoulderY + 26);
  } else if (f.move === 'shoryuken') {
    ctx.lineTo(24, shoulderY - 36);
  } else if (f.move === 'hadouken' || f.move === 'super') {
    ctx.lineTo(38, shoulderY + 12);
  } else if (isBlock) {
    ctx.lineTo(14, shoulderY - 8);
  } else {
    ctx.lineTo(20 + leanX, shoulderY + 16);
    ctx.lineTo(24 + leanX, shoulderY + 2);
  }
  ctx.stroke();

  // Glove / fist highlight
  if (f.move === 'lp' || f.move === 'hp' || f.move === 'cr_lp' || f.move === 'shoryuken') {
    const fx = f.move === 'hp' ? 56 : f.move === 'shoryuken' ? 24 : 46;
    const fy = f.move === 'shoryuken' ? shoulderY - 38 : shoulderY + 6;
    ctx.fillStyle = colorAccent;
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Guard / Parry / JD flash shield
  if (f.parryWindow > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, -54, 24, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else if (f.jdWindow > 0) {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, -54, 24, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else if (isBlock) {
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, shoulderY - 18);
    ctx.lineTo(22, hipY + 10);
    ctx.stroke();
  }

  ctx.restore();
}

export const ArenaView: React.FC<ArenaViewProps> = ({
  customGroove,
  revision,
  onChangeRevision,
}) => {
  const [p1Id, setP1Id] = useState(0); // Ryu
  const [p2Id, setP2Id] = useState(17); // Iori Yagami
  const [p1GrooveId, setP1GrooveId] = useState<GrooveId>('C');
  const [p2GrooveId, setP2GrooveId] = useState<GrooveId>('K');
  const [p1Ratio, setP1Ratio] = useState<1 | 2 | 3 | 4>(2);
  const [p2Ratio, setP2Ratio] = useState<1 | 2 | 3 | 4>(2);
  const [battleMode, setBattleMode] = useState<BattleMode>('RATIO');
  const [dummyMode, setDummyMode] = useState<DummyMode>('CPU');
  const [aiLevel, setAiLevel] = useState(16);
  const [autoRefill, setAutoRefill] = useState(true);
  const [showBoxes, setShowBoxes] = useState(true);
  const [muted, setMuted] = useState(isAudioMuted());
  const [showControls, setShowControls] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<InputState>(createEmptyInput());
  const engineRef = useRef<CvS2FightEngine | null>(null);
  const [snap, setSnap] = useState<ArenaSnapshot | null>(null);

  const getGroove = (id: GrooveId): GrooveDef =>
    id === 'CUSTOM' ? customGroove : GROOVES[id];

  const currentConfig: ArenaConfig = {
    p1Fighter: FIGHTERS[p1Id],
    p2Fighter: FIGHTERS[p2Id],
    p1Groove: getGroove(p1GrooveId),
    p2Groove: getGroove(p2GrooveId),
    p1Ratio,
    p2Ratio,
    battleMode,
    revision,
    dummyMode,
    aiLevel,
    roundSeconds: 99,
    autoRefill,
    showBoxes,
  };

  useEffect(() => {
    if (!engineRef.current) {
      engineRef.current = new CvS2FightEngine(currentConfig);
      setSnap(engineRef.current.getSnapshot());
    } else {
      engineRef.current.updateConfig(currentConfig, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    p1Id,
    p2Id,
    p1GrooveId,
    p2GrooveId,
    p1Ratio,
    p2Ratio,
    battleMode,
    revision,
    dummyMode,
    aiLevel,
    autoRefill,
    showBoxes,
    customGroove,
  ]);

  // Keyboard bindings
  useEffect(() => {
    const mapKey = (code: string, down: boolean) => {
      const inp = inputRef.current;
      switch (code) {
        case 'KeyA':
        case 'ArrowLeft':
          inp.left = down;
          break;
        case 'KeyD':
        case 'ArrowRight':
          inp.right = down;
          break;
        case 'KeyW':
        case 'ArrowUp':
          inp.up = down;
          break;
        case 'KeyS':
        case 'ArrowDown':
          inp.down = down;
          break;
        case 'KeyJ':
          inp.lp = down;
          break;
        case 'KeyK':
          inp.hp = down;
          break;
        case 'KeyU':
          inp.lk = down;
          break;
        case 'KeyI':
          inp.hk = down;
          break;
        case 'KeyL':
          inp.hadouken = down;
          break;
        case 'KeyO':
          inp.shoryuken = down;
          break;
        case 'KeyP':
          inp.tatsu = down;
          break;
        case 'Space':
          inp.superBtn = down;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          inp.rollBtn = down;
          break;
        case 'KeyE':
          inp.parryBtn = down;
          break;
        case 'KeyQ':
          inp.grooveBtn = down;
          break;
        default:
          return false;
      }
      return true;
    };

    const onDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (mapKey(e.code, true)) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
      }
    };
    const onUp = (e: KeyboardEvent) => {
      mapKey(e.code, false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Main 60fps fixed-timestep game loop + renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;
    const stepMs = 1000 / 60;
    let snapTick = 0;

    const render = (engine: CvS2FightEngine) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.translate(engine.shakeX, 0);

      // Stage backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      if (engine.superFlash > 0) {
        sky.addColorStop(0, '#09090b');
        sky.addColorStop(0.6, '#18181b');
        sky.addColorStop(1, '#27272a');
      } else {
        sky.addColorStop(0, '#101420');
        sky.addColorStop(0.55, '#1e2436');
        sky.addColorStop(1, '#3b2420');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(-16, 0, CANVAS_W + 32, FLOOR_Y);

      // Subtle CvS2 diamond horizon graphic
      ctx.save();
      ctx.strokeStyle = engine.superFlash > 0 ? 'rgba(250,204,21,0.35)' : 'rgba(250,204,21,0.08)';
      ctx.lineWidth = 1.5;
      for (let x = -200; x < CANVAS_W + 200; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 220, FLOOR_Y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 220, 0);
        ctx.lineTo(x, FLOOR_Y);
        ctx.stroke();
      }
      ctx.restore();

      // Super Flash radial burst
      if (engine.superFlash > 0) {
        const sf = engine.fighters[engine.superFlashSide];
        const sfxX = CANVAS_W / 2 + sf.x * SCALE;
        const sfxY = FLOOR_Y - sf.y * SCALE - 80;
        const r = (28 - engine.superFlash) * 26;
        const grad = ctx.createRadialGradient(sfxX, sfxY, 8, sfxX, sfxY, Math.max(40, r));
        grad.addColorStop(0, 'rgba(255,255,255,0.92)');
        grad.addColorStop(0.3, `${sf.groove.color}aa`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Arena floor with perspective grid
      const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, CANVAS_H);
      floorGrad.addColorStop(0, '#272b36');
      floorGrad.addColorStop(1, '#0f1218');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(-16, FLOOR_Y, CANVAS_W + 32, CANVAS_H - FLOOR_Y);

      ctx.strokeStyle = 'rgba(250,204,21,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, FLOOR_Y);
      ctx.lineTo(CANVAS_W + 16, FLOOR_Y);
      ctx.stroke();

      // Stage tick marks
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      for (let gx = -STAGE_HALF_W; gx <= STAGE_HALF_W; gx += 40) {
        const sx = CANVAS_W / 2 + gx * SCALE;
        ctx.beginPath();
        ctx.moveTo(sx, FLOOR_Y);
        ctx.lineTo(CANVAS_W / 2 + gx * SCALE * 1.18, CANVAS_H);
        ctx.stroke();
      }

      // Fighters
      const [p1, p2] = engine.fighters;
      const p1Col = p1.fighter.side === 'capcom' ? '#f8fafc' : '#cbd5e1';
      const p1Acc = '#ef4444';
      const p2Col = p2.fighter.side === 'snk' ? '#1e293b' : '#334155';
      const p2Acc = '#0ea5e9';

      for (const ai of p1.afterImages) {
        drawFighterSilhouette(ctx, { ...p1, x: ai.x, y: ai.y, facing: ai.facing, move: ai.move, moveFrame: ai.frame }, CANVAS_W / 2 + ai.x * SCALE, FLOOR_Y - ai.y * SCALE, '#facc15', '#fef08a', ai.alpha);
      }
      for (const ai of p2.afterImages) {
        drawFighterSilhouette(ctx, { ...p2, x: ai.x, y: ai.y, facing: ai.facing, move: ai.move, moveFrame: ai.frame }, CANVAS_W / 2 + ai.x * SCALE, FLOOR_Y - ai.y * SCALE, '#facc15', '#fef08a', ai.alpha);
      }

      drawFighterSilhouette(ctx, p1, CANVAS_W / 2 + p1.x * SCALE, FLOOR_Y - p1.y * SCALE, p1Col, p1Acc);
      drawFighterSilhouette(ctx, p2, CANVAS_W / 2 + p2.x * SCALE, FLOOR_Y - p2.y * SCALE, p2Col, p2Acc);

      // Hitbox / Hurtbox / Pushbox overlay
      if (engine.config.showBoxes) {
        for (const f of engine.fighters) {
          // Hurtbox (green)
          const hb = engine.getHurtBox(f);
          ctx.fillStyle = 'rgba(34,197,94,0.14)';
          ctx.strokeStyle = 'rgba(34,197,94,0.85)';
          ctx.lineWidth = 1.5;
          ctx.fillRect(
            CANVAS_W / 2 + (hb[0] - hb[2]) * SCALE,
            FLOOR_Y - (hb[1] + hb[3]) * SCALE,
            hb[2] * 2 * SCALE,
            hb[3] * 2 * SCALE
          );
          ctx.strokeRect(
            CANVAS_W / 2 + (hb[0] - hb[2]) * SCALE,
            FLOOR_Y - (hb[1] + hb[3]) * SCALE,
            hb[2] * 2 * SCALE,
            hb[3] * 2 * SCALE
          );

          // Pushbox (blue)
          ctx.strokeStyle = 'rgba(56,189,248,0.65)';
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(
            CANVAS_W / 2 + (f.x - 19) * SCALE,
            FLOOR_Y - (f.y + 62) * SCALE,
            38 * SCALE,
            62 * SCALE
          );
          ctx.setLineDash([]);

          // Active Hitbox (red)
          const ab = engine.getActiveHitBox(f);
          if (ab) {
            ctx.fillStyle = 'rgba(239,68,68,0.32)';
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.fillRect(
              CANVAS_W / 2 + (ab[0] - ab[2]) * SCALE,
              FLOOR_Y - (ab[1] + ab[3]) * SCALE,
              ab[2] * 2 * SCALE,
              ab[3] * 2 * SCALE
            );
            ctx.strokeRect(
              CANVAS_W / 2 + (ab[0] - ab[2]) * SCALE,
              FLOOR_Y - (ab[1] + ab[3]) * SCALE,
              ab[2] * 2 * SCALE,
              ab[3] * 2 * SCALE
            );
          }
        }
      }

      // Projectiles
      for (const pr of engine.projectiles) {
        const px = CANVAS_W / 2 + pr.x * SCALE;
        const py = FLOOR_Y - pr.y * SCALE;
        const rx = pr.halfW * SCALE;
        const ry = pr.halfH * SCALE;
        const g = ctx.createRadialGradient(px, py, 3, px, py, rx * 1.4);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, pr.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(px, py, rx * 1.4, ry * 1.3, 0, 0, Math.PI * 2);
        ctx.fill();

        if (engine.config.showBoxes) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px - rx, py - ry, rx * 2, ry * 2);
        }
      }

      // Sparks
      for (const sp of engine.sparks) {
        const progress = 1 - sp.life / sp.maxLife;
        const sx = CANVAS_W / 2 + sp.x * SCALE;
        const sy = FLOOR_Y - sp.y * SCALE;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = sp.kind === 'parry' || sp.kind === 'jd' ? 4 : 3;
        ctx.beginPath();
        ctx.arc(sx, sy, sp.radius * (0.4 + progress * 1.1), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Callouts
      for (const co of engine.callouts) {
        const prog = 1 - co.life / co.maxLife;
        const cx = co.side === 0 ? CANVAS_W * 0.25 : CANVAS_W * 0.75;
        const cy = 128 - prog * 28;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog * 0.85);
        ctx.font = 'italic 800 32px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#09090b';
        ctx.strokeText(co.text, cx, cy);
        ctx.fillStyle = co.color;
        ctx.fillText(co.text, cx, cy);
        ctx.restore();
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;
      acc += dt;
      const engine = engineRef.current;
      if (engine) {
        while (acc >= stepMs) {
          engine.step(inputRef.current);
          acc -= stepMs;
        }
        render(engine);
        snapTick++;
        if (snapTick % 3 === 0) {
          setSnap(engine.getSnapshot());
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const triggerBtn = (key: keyof InputState, down: boolean) => {
    inputRef.current[key] = down;
  };

  const p1Groove = getGroove(p1GrooveId);
  const p2Groove = getGroove(p2GrooveId);

  return (
    <div className="space-y-4">
      {/* Main Canvas Stage with overlaid arcade HUD */}
      <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-[#0b0d12] shadow-2xl">
        {/* Top Arcade HUD */}
        {snap && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-3 px-4 pt-3">
            {/* P1 Bars */}
            <div className="flex-1 space-y-1">
              <div className="flex items-end justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex h-6 w-6 items-center justify-center rounded font-display text-sm font-extrabold text-black"
                    style={{ backgroundColor: p1Groove.color }}
                  >
                    {p1Groove.label}
                  </span>
                  <span className="font-display text-xl font-extrabold tracking-wide uppercase text-white drop-shadow">
                    {FIGHTERS[p1Id].name}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-amber-400">
                    R{p1Ratio}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-zinc-300">
                  {Math.round(snap.p1.hp / 100)}/{Math.round(snap.p1.maxHp / 100)}
                </span>
              </div>
              <div className="h-4 w-full -skew-x-12 overflow-hidden border border-zinc-700 bg-zinc-950/90 p-0.5">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.max(0, (snap.p1.hp / snap.p1.maxHp) * 100)}%`,
                    background:
                      snap.p1.hp / snap.p1.maxHp <= 0.3
                        ? 'linear-gradient(90deg,#dc2626,#f97316)'
                        : 'linear-gradient(90deg,#eab308,#fde047)',
                  }}
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-zinc-900/90">
                  <div
                    className="h-full bg-orange-500 transition-all duration-75"
                    style={{ width: `${Math.min(100, (snap.p1.stun / snap.p1.stunMax) * 100)}%` }}
                  />
                </div>
                <div className="h-1.5 w-20 overflow-hidden rounded bg-zinc-900/90">
                  <div
                    className="h-full bg-sky-400 transition-all duration-75"
                    style={{ width: `${Math.min(100, (snap.p1.guard / snap.p1.guardMax) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-zinc-400">{snap.p1.stateTag}</span>
              </div>
              {snap.p2.combo >= 2 && (
                <div className="pt-1 font-display text-2xl font-extrabold italic text-amber-400 drop-shadow">
                  {snap.p2.combo} HITS · {snap.p2.comboDmg} DMG
                </div>
              )}
            </div>

            {/* Timer */}
            <div className="flex flex-col items-center px-2 pt-0.5">
              <div className="flex h-12 w-14 items-center justify-center rounded border-2 border-amber-400/80 bg-zinc-950/90 font-display text-4xl font-extrabold leading-none text-amber-300 shadow-lg">
                {dummyMode === 'CPU' ? String(snap.timer).padStart(2, '0') : '∞'}
              </div>
              <div className="mt-1 font-mono text-[10px] font-semibold tracking-widest text-zinc-400">
                RD {snap.round} · {snap.p1.wins}-{snap.p2.wins}
              </div>
            </div>

            {/* P2 Bars */}
            <div className="flex-1 space-y-1">
              <div className="flex items-end justify-between text-xs">
                <span className="font-mono text-[11px] text-zinc-300">
                  {Math.round(snap.p2.hp / 100)}/{Math.round(snap.p2.maxHp / 100)}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-sky-400">
                    R{p2Ratio}
                  </span>
                  <span className="font-display text-xl font-extrabold tracking-wide uppercase text-white drop-shadow">
                    {FIGHTERS[p2Id].name}
                  </span>
                  <span
                    className="inline-flex h-6 w-6 items-center justify-center rounded font-display text-sm font-extrabold text-black"
                    style={{ backgroundColor: p2Groove.color }}
                  >
                    {p2Groove.label}
                  </span>
                </div>
              </div>
              <div className="flex h-4 w-full skew-x-12 justify-end overflow-hidden border border-zinc-700 bg-zinc-950/90 p-0.5">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.max(0, (snap.p2.hp / snap.p2.maxHp) * 100)}%`,
                    background:
                      snap.p2.hp / snap.p2.maxHp <= 0.3
                        ? 'linear-gradient(90deg,#f97316,#dc2626)'
                        : 'linear-gradient(90deg,#fde047,#eab308)',
                  }}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-zinc-400">{snap.p2.stateTag}</span>
                <div className="h-1.5 w-20 overflow-hidden rounded bg-zinc-900/90">
                  <div
                    className="h-full bg-sky-400 transition-all duration-75"
                    style={{ width: `${Math.min(100, (snap.p2.guard / snap.p2.guardMax) * 100)}%` }}
                  />
                </div>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-zinc-900/90">
                  <div
                    className="h-full bg-orange-500 transition-all duration-75"
                    style={{ width: `${Math.min(100, (snap.p2.stun / snap.p2.stunMax) * 100)}%` }}
                  />
                </div>
              </div>
              {snap.p1.combo >= 2 && (
                <div className="pt-1 text-right font-display text-2xl font-extrabold italic text-sky-400 drop-shadow">
                  {snap.p1.combo} HITS · {snap.p1.comboDmg} DMG
                </div>
              )}
            </div>
          </div>
        )}

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block w-full select-none"
        />

        {/* Bottom Super / Groove Meters overlaid at floor edge */}
        {snap && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex items-center justify-between gap-6 px-4">
            <div className="flex w-64 flex-col gap-1">
              <div className="flex justify-between font-mono text-[10px] font-semibold">
                <span style={{ color: p1Groove.color }}>
                  {p1Groove.id === 'CUSTOM' ? 'CUSTOM' : `${p1Groove.id}-GROOVE`}
                </span>
                <span className="text-zinc-300">
                  {p1Groove.gaugeType === 'C_LEVEL3' || p1Groove.gaugeType === 'N_STOCK3'
                    ? `LV ${Math.floor(snap.p1.gauge / 100)}`
                    : `${Math.round((snap.p1.gauge / snap.p1.gaugeMax) * 100)}%`}
                </span>
              </div>
              <div className="h-2.5 w-full -skew-x-12 overflow-hidden border border-zinc-700 bg-zinc-950/90">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.min(100, (snap.p1.gauge / snap.p1.gaugeMax) * 100)}%`,
                    backgroundColor: p1Groove.color,
                  }}
                />
              </div>
            </div>

            <div className="rounded bg-zinc-950/85 px-3 py-1 font-mono text-[11px] text-amber-300 backdrop-blur-sm">
              {snap.lastDamageText}
            </div>

            <div className="flex w-64 flex-col gap-1">
              <div className="flex justify-between font-mono text-[10px] font-semibold">
                <span className="text-zinc-300">
                  {p2Groove.gaugeType === 'C_LEVEL3' || p2Groove.gaugeType === 'N_STOCK3'
                    ? `LV ${Math.floor(snap.p2.gauge / 100)}`
                    : `${Math.round((snap.p2.gauge / snap.p2.gaugeMax) * 100)}%`}
                </span>
                <span style={{ color: p2Groove.color }}>
                  {p2Groove.id === 'CUSTOM' ? 'CUSTOM' : `${p2Groove.id}-GROOVE`}
                </span>
              </div>
              <div className="flex h-2.5 w-full skew-x-12 justify-end overflow-hidden border border-zinc-700 bg-zinc-950/90">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.min(100, (snap.p2.gauge / snap.p2.gaugeMax) * 100)}%`,
                    backgroundColor: p2Groove.color,
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons Strip (mouse / touch + keyboard mirror) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'LP', sub: 'J', key: 'lp' as const, cls: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
            { label: 'HP', sub: 'K', key: 'hp' as const, cls: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
            { label: 'LK', sub: 'U', key: 'lk' as const, cls: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
            { label: 'HK', sub: 'I', key: 'hk' as const, cls: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
            { label: '236P', sub: 'L', key: 'hadouken' as const, cls: 'bg-sky-600/90 hover:bg-sky-500 text-white' },
            { label: '623P', sub: 'O', key: 'shoryuken' as const, cls: 'bg-rose-600/90 hover:bg-rose-500 text-white' },
            { label: '214K', sub: 'P', key: 'tatsu' as const, cls: 'bg-emerald-600/90 hover:bg-emerald-500 text-white' },
            { label: 'SUPER', sub: 'SPACE', key: 'superBtn' as const, cls: 'bg-amber-400 hover:bg-amber-300 text-black' },
            { label: 'ROLL', sub: 'SHIFT', key: 'rollBtn' as const, cls: 'bg-zinc-700 hover:bg-zinc-600 text-zinc-100' },
            { label: 'PARRY/JD', sub: 'E', key: 'parryBtn' as const, cls: 'bg-indigo-600/90 hover:bg-indigo-500 text-white' },
            { label: 'MAX/CC', sub: 'Q', key: 'grooveBtn' as const, cls: 'bg-purple-600/90 hover:bg-purple-500 text-white' },
          ].map((btn) => (
            <button
              key={btn.key}
              type="button"
              onMouseDown={() => triggerBtn(btn.key, true)}
              onMouseUp={() => triggerBtn(btn.key, false)}
              onMouseLeave={() => triggerBtn(btn.key, false)}
              onTouchStart={(e) => {
                e.preventDefault();
                triggerBtn(btn.key, true);
              }}
              onTouchEnd={() => triggerBtn(btn.key, false)}
              className={`flex flex-col items-center rounded-md px-2.5 py-1.5 text-xs font-bold transition active:scale-95 ${btn.cls}`}
            >
              <span className="leading-none">{btn.label}</span>
              <span className="mt-0.5 font-mono text-[9px] opacity-75">{btn.sub}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
          >
            <Keyboard className="h-3.5 w-3.5" />
            Keys
          </button>
          <button
            type="button"
            onClick={() => setShowBoxes((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition ${
              showBoxes
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-zinc-700 bg-zinc-800 text-zinc-300'
            }`}
          >
            {showBoxes ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            Boxes
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              setAudioMuted(next);
            }}
            className="inline-flex items-center justify-center rounded-md border border-zinc-700 bg-zinc-800 p-1.5 text-zinc-200 hover:bg-zinc-700"
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              engineRef.current?.resetRound(false);
              if (engineRef.current) setSnap(engineRef.current.getSnapshot());
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-bold text-black hover:bg-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {showControls && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/90 p-3 font-mono text-xs text-zinc-300">
          <strong className="text-amber-400">Move:</strong> WASD / Arrows (double-tap dash/run) ·{' '}
          <strong className="text-amber-400">Normals:</strong> J (LP), K (HP), U (LK), I (HK) ·{' '}
          <strong className="text-amber-400">Real Motions:</strong> 236P Hadouken, 623P Shoryuken, 214K Tatsu, 236236P Super ·{' '}
          <strong className="text-amber-400">Shortcuts:</strong> L (Hadouken), O (Shoryuken), P (Tatsu), Space (Super), Shift (Roll), E (Parry/JD), Q (Custom Combo / MAX / S-Charge)
        </div>
      )}

      {/* Match Configuration Panel */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* P1 Config */}
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-extrabold tracking-wide uppercase text-amber-400">
              Player 1 Setup
            </span>
            <span className="font-mono text-[11px] text-zinc-400">
              HP {FIGHTERS[p1Id].vitality} · Stun {FIGHTERS[p1Id].stunMax}
            </span>
          </div>
          <select
            value={p1Id}
            onChange={(e) => setP1Id(Number(e.target.value))}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          >
            {FIGHTERS.map((f) => (
              <option key={f.id} value={f.id}>
                [{f.hex.toUpperCase()}] {f.name} ({f.side.toUpperCase()})
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {[...GROOVE_ORDER, 'CUSTOM' as const].map((gid) => {
              const g = getGroove(gid);
              const active = p1GrooveId === gid;
              return (
                <button
                  key={gid}
                  type="button"
                  onClick={() => setP1GrooveId(gid)}
                  className={`rounded px-2.5 py-1 font-display text-sm font-extrabold transition ${
                    active
                      ? 'text-black ring-2 ring-white/70'
                      : 'border border-zinc-700 bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                  }`}
                  style={active ? { backgroundColor: g.color } : undefined}
                >
                  {g.label}
                </button>
              );
            })}
            <div className="ml-auto flex gap-1">
              {([1, 2, 3, 4] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setP1Ratio(r)}
                  className={`rounded px-2 py-1 font-mono text-xs font-bold ${
                    p1Ratio === r
                      ? 'bg-amber-400 text-black'
                      : 'border border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  R{r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mode / Rules */}
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-display text-lg font-extrabold tracking-wide uppercase text-zinc-100">
              <Shield className="h-4 w-4 text-amber-400" />
              Rules & Training
            </span>
            <select
              value={revision}
              onChange={(e) => onChangeRevision(e.target.value as Revision)}
              className="rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-amber-300"
            >
              <option value="JP_ARCADE">JP Arcade (cvs2mf)</option>
              <option value="REV2_DC_US">Rev2 / Dreamcast</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-zinc-400">
              Opponent Mode
              <select
                value={dummyMode}
                onChange={(e) => setDummyMode(e.target.value as DummyMode)}
                className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
              >
                <option value="CPU">VS CPU</option>
                <option value="STAND">Dummy: Stand</option>
                <option value="CROUCH">Dummy: Crouch</option>
                <option value="GUARD">Dummy: Guard All</option>
                <option value="PARRY">Dummy: Auto Parry</option>
                <option value="JUST_DEFEND">Dummy: Auto Just Defend</option>
                <option value="COUNTER">Dummy: Force Counter</option>
              </select>
            </label>
            <label className="text-[11px] text-zinc-400">
              Battle Mode
              <select
                value={battleMode}
                onChange={(e) => setBattleMode(e.target.value as BattleMode)}
                className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
              >
                <option value="RATIO">Ratio (R1–R4)</option>
                <option value="THREE_ON_THREE">3-on-3 (×0.8 HP)</option>
                <option value="SINGLE">Single (×1.0 HP)</option>
              </select>
            </label>
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="flex flex-1 items-center gap-2 text-[11px] text-zinc-400">
              <span>CPU Lv {aiLevel}</span>
              <input
                type="range"
                min={0}
                max={31}
                value={aiLevel}
                onChange={(e) => setAiLevel(Number(e.target.value))}
                className="flex-1 accent-amber-400"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={autoRefill}
                onChange={(e) => setAutoRefill(e.target.checked)}
                className="accent-amber-400"
              />
              Refill
            </label>
            <button
              type="button"
              onClick={() => {
                if (engineRef.current) {
                  engineRef.current.fighters[0].gauge = engineRef.current.fighters[0].gaugeMax;
                  engineRef.current.fighters[1].gauge = engineRef.current.fighters[1].gaugeMax;
                  setSnap(engineRef.current.getSnapshot());
                }
              }}
              className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-zinc-700"
            >
              <Play className="h-3 w-3" /> Max Meter
            </button>
          </div>
        </div>

        {/* P2 Config */}
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-extrabold tracking-wide uppercase text-sky-400">
              Player 2 Setup
            </span>
            <span className="font-mono text-[11px] text-zinc-400">
              HP {FIGHTERS[p2Id].vitality} · Stun {FIGHTERS[p2Id].stunMax}
            </span>
          </div>
          <select
            value={p2Id}
            onChange={(e) => setP2Id(Number(e.target.value))}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
          >
            {FIGHTERS.map((f) => (
              <option key={f.id} value={f.id}>
                [{f.hex.toUpperCase()}] {f.name} ({f.side.toUpperCase()})
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {GROOVE_ORDER.map((gid) => {
              const g = GROOVES[gid];
              const active = p2GrooveId === gid;
              return (
                <button
                  key={gid}
                  type="button"
                  onClick={() => setP2GrooveId(gid)}
                  className={`rounded px-2.5 py-1 font-display text-sm font-extrabold transition ${
                    active
                      ? 'text-black ring-2 ring-white/70'
                      : 'border border-zinc-700 bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                  }`}
                  style={active ? { backgroundColor: g.color } : undefined}
                >
                  {g.label}
                </button>
              );
            })}
            <div className="ml-auto flex gap-1">
              {([1, 2, 3, 4] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setP2Ratio(r)}
                  className={`rounded px-2 py-1 font-mono text-xs font-bold ${
                    p2Ratio === r
                      ? 'bg-sky-400 text-black'
                      : 'border border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  R{r}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
