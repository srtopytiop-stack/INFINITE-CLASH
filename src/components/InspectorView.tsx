import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Search,
  Layers,
} from 'lucide-react';
import { FIGHTERS, loadFighterData } from '../engine/cvs2Data';
import type { BoxTuple, FighterAnim, FighterFullData, HitDataRow } from '../engine/types';

export const InspectorView: React.FC = () => {
  const [selectedId, setSelectedId] = useState(0);
  const [search, setSearch] = useState('');
  const [sideFilter, setSideFilter] = useState<'all' | 'capcom' | 'snk' | 'boss'>('all');
  const [data, setData] = useState<FighterFullData | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'anims' | 'hitdata'>('anims');
  const [animIdx, setAnimIdx] = useState(0);
  const [hitRowIdx, setHitRowIdx] = useState(1);
  const [tickFrame, setTickFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showBody, setShowBody] = useState(true);
  const [showPush, setShowPush] = useState(true);
  const [showHit, setShowHit] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const fighter = FIGHTERS[selectedId];

  const filteredFighters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FIGHTERS.filter((f) => {
      if (sideFilter === 'capcom' && f.side !== 'capcom') return false;
      if (sideFilter === 'snk' && f.side !== 'snk') return false;
      if (sideFilter === 'boss' && !f.isPenaltyChar) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.hex.includes(q)) return false;
      return true;
    });
  }, [search, sideFilter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadFighterData(fighter.hex)
      .then((res) => {
        if (!active) return;
        setData(res);
        setAnimIdx(0);
        setHitRowIdx(Math.min(1, Math.max(0, res.hitData.length - 1)));
        setTickFrame(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fighter.hex]);

  const currentAnim: FighterAnim | null =
    data && data.anims.length > 0 ? data.anims[animIdx] ?? data.anims[0] : null;

  // Frame playback at 60fps (slowed slightly to 30fps so hitboxes are readable, or exact steps)
  useEffect(() => {
    if (!playing || tab !== 'anims' || !currentAnim) return;
    const id = window.setInterval(() => {
      setTickFrame((f) => (f + 1) % Math.max(1, currentAnim.totalFrames));
    }, 1000 / 24);
    return () => window.clearInterval(id);
  }, [playing, tab, currentAnim]);

  // Resolve current AnimFrame from tickFrame
  const activeFrameInfo = useMemo(() => {
    if (!currentAnim) return null;
    let acc = 0;
    for (let i = 0; i < currentAnim.frames.length; i++) {
      const fr = currentAnim.frames[i];
      if (tickFrame < acc + fr.t) {
        return { frame: fr, index: i, startTick: acc };
      }
      acc += fr.t;
    }
    const last = currentAnim.frames[currentAnim.frames.length - 1];
    return { frame: last, index: currentAnim.frames.length - 1, startTick: acc };
  }, [currentAnim, tickFrame]);

  const activeHitRow: HitDataRow | null = useMemo(() => {
    if (!data) return null;
    if (tab === 'hitdata') return data.hitData[hitRowIdx] ?? null;
    if (activeFrameInfo && activeFrameInfo.frame.atck > 0) {
      return data.hitData[activeFrameInfo.frame.atck] ?? null;
    }
    return null;
  }, [data, tab, hitRowIdx, activeFrameInfo]);

  // Draw boxes on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const originX = W * 0.45;
    const originY = H - 70;
    const zoom = 2.4;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0d14';
    ctx.fillRect(0, 0, W, H);

    // Coordinate grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let gx = -180; gx <= 180; gx += 20) {
      ctx.beginPath();
      ctx.moveTo(originX + gx * zoom, 0);
      ctx.lineTo(originX + gx * zoom, H);
      ctx.stroke();
    }
    for (let gy = -20; gy <= 160; gy += 20) {
      ctx.beginPath();
      ctx.moveTo(0, originY - gy * zoom);
      ctx.lineTo(W, originY - gy * zoom);
      ctx.stroke();
    }

    // Ground & center axes
    ctx.strokeStyle = 'rgba(250,204,21,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(W, originY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // In CvS2 data, negative x faces right! Flip so fighter faces right cleanly.
    const drawBox = (b: BoxTuple | undefined, fill: string, stroke: string, label?: string) => {
      if (!b || (b[2] === 0 && b[3] === 0)) return;
      const dx = -b[0];
      const dy = b[1];
      const hw = b[2];
      const hh = b[3];
      const x = originX + (dx - hw) * zoom;
      const y = originY - (dy + hh) * zoom;
      const w = hw * 2 * zoom;
      const h = hh * 2 * zoom;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (label) {
        ctx.fillStyle = stroke;
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(label, x + 4, y + 12);
      }
    };

    const fbIdx = tab === 'anims' && activeFrameInfo ? activeFrameInfo.frame.hit : 1;
    const fb = data.frameBoxes[fbIdx] ?? data.frameBoxes[1];

    if (fb && showBody) {
      drawBox(data.body0[fb[0]], 'rgba(34,197,94,0.14)', '#22c55e', 'HEAD');
      drawBox(data.body1[fb[1]], 'rgba(34,197,94,0.14)', '#16a34a', 'BODY');
      drawBox(data.body2[fb[2]], 'rgba(34,197,94,0.14)', '#15803d', 'FEET');
    }
    if (fb && showPush) {
      drawBox(data.push[fb[3]], 'rgba(56,189,248,0.16)', '#38bdf8', 'PUSH');
    }
    if (showHit && activeHitRow) {
      drawBox(activeHitRow.box, 'rgba(239,68,68,0.28)', '#ef4444', `HIT pow:${activeHitRow.pow}`);
    }

    // Origin marker
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(originX, originY, 4, 0, Math.PI * 2);
    ctx.fill();
  }, [data, tab, activeFrameInfo, activeHitRow, showBody, showPush, showHit]);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Left: All 48 Fighters Roster */}
      <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 xl:col-span-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-display text-lg font-extrabold uppercase tracking-wide text-amber-400">
            48 Fighters
          </span>
          <span className="font-mono text-[10px] text-zinc-400">
            pl00–pl2f
          </span>
        </div>

        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fighter or hex..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-1.5 pl-8 pr-2 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="mb-2 grid grid-cols-4 gap-1">
          {(['all', 'capcom', 'snk', 'boss'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSideFilter(s)}
              className={`rounded py-1 text-[10px] font-bold uppercase ${
                sideFilter === s
                  ? 'bg-amber-400 text-black'
                  : 'bg-zinc-950 text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="max-h-[540px] space-y-1 overflow-y-auto pr-1">
          {filteredFighters.map((f) => {
            const active = f.id === selectedId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedId(f.id)}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-amber-400 bg-amber-400/15 text-white'
                    : 'border-transparent bg-zinc-950/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800/70'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-zinc-500">
                      {f.hex.toUpperCase()}
                    </span>
                    <span className="text-xs font-bold">{f.name}</span>
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    HP {f.vitality} · {f.attackCount} rows
                  </div>
                </div>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                    f.side === 'capcom'
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {f.side === 'capcom' ? 'CAP' : 'SNK'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Canvas Hitbox Visualizer & Real Data */}
      <div className="space-y-4 xl:col-span-9">
        {/* Fighter Stats Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-xs font-bold text-black">
                pl{fighter.hex}
              </span>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
                {fighter.name}
              </h2>
              {fighter.wallJump && (
                <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-300">
                  Wall Jump
                </span>
              )}
              {fighter.isSecretBoss && (
                <span className="rounded bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-red-300">
                  Secret Boss
                </span>
              )}
            </div>
            <div className="mt-1 font-mono text-[11px] text-zinc-400">
              {fighter.constName} · Extracted directly from data/pl{fighter.hex}_hit.c &amp; pl{fighter.hex}_tbl.c
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="rounded-lg bg-zinc-950 px-3 py-1.5">
              <div className="font-mono text-[10px] text-zinc-500">VITALITY</div>
              <div className="font-display text-xl font-extrabold text-amber-300">
                {fighter.vitality}
              </div>
            </div>
            <div className="rounded-lg bg-zinc-950 px-3 py-1.5">
              <div className="font-mono text-[10px] text-zinc-500">STUN</div>
              <div className="font-display text-xl font-extrabold text-orange-400">
                {fighter.stunMax}
              </div>
            </div>
            <div className="rounded-lg bg-zinc-950 px-3 py-1.5">
              <div className="font-mono text-[10px] text-zinc-500">RUN / WALK</div>
              <div className="font-display text-xl font-extrabold text-sky-400">
                {fighter.runSpd.toFixed(1)}/{fighter.walkFwd.toFixed(1)}
              </div>
            </div>
            <div className="rounded-lg bg-zinc-950 px-3 py-1.5">
              <div className="font-mono text-[10px] text-zinc-500">HIT ROWS</div>
              <div className="font-display text-xl font-extrabold text-rose-400">
                {fighter.attackCount}
              </div>
            </div>
          </div>
        </div>

        {/* Visualizer Canvas */}
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#0a0d14]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/70 px-4 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('anims')}
                className={`rounded px-2.5 py-1 text-xs font-bold ${
                  tab === 'anims' ? 'bg-amber-400 text-black' : 'bg-zinc-800 text-zinc-300'
                }`}
              >
                Animations ({data?.anims.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setTab('hitdata')}
                className={`rounded px-2.5 py-1 text-xs font-bold ${
                  tab === 'hitdata' ? 'bg-amber-400 text-black' : 'bg-zinc-800 text-zinc-300'
                }`}
              >
                HIT_DATA ({data?.hitData.length ?? 0})
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Layers className="h-3.5 w-3.5 text-zinc-400" />
              <label className="flex items-center gap-1 text-emerald-400">
                <input type="checkbox" checked={showBody} onChange={(e) => setShowBody(e.target.checked)} className="accent-emerald-500" />
                Body
              </label>
              <label className="flex items-center gap-1 text-sky-400">
                <input type="checkbox" checked={showPush} onChange={(e) => setShowPush(e.target.checked)} className="accent-sky-500" />
                Push
              </label>
              <label className="flex items-center gap-1 text-rose-400">
                <input type="checkbox" checked={showHit} onChange={(e) => setShowHit(e.target.checked)} className="accent-rose-500" />
                Hit
              </label>
            </div>
          </div>

          <div className="relative">
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-950/70 font-mono text-xs text-amber-300">
                Loading pl{fighter.hex}.json...
              </div>
            )}
            <canvas ref={canvasRef} width={720} height={340} className="block w-full" />
          </div>

          {/* Animation Timeline Controls */}
          {tab === 'anims' && currentAnim && (
            <div className="space-y-2 border-t border-zinc-800 bg-zinc-900/70 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setTickFrame((f) => (f - 1 + currentAnim.totalFrames) % currentAnim.totalFrames);
                    }}
                    className="rounded bg-zinc-800 p-1.5 text-zinc-200 hover:bg-zinc-700"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="rounded bg-amber-400 p-1.5 text-black hover:bg-amber-300"
                  >
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setTickFrame((f) => (f + 1) % currentAnim.totalFrames);
                    }}
                    className="rounded bg-zinc-800 p-1.5 text-zinc-200 hover:bg-zinc-700"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="ml-2 font-mono text-xs text-white">
                    {currentAnim.name} · Frame {tickFrame + 1}/{currentAnim.totalFrames}
                  </span>
                </div>

                {activeFrameInfo && (
                  <div className="font-mono text-[11px] text-zinc-400">
                    pic:{activeFrameInfo.frame.pno} · hit_tbl:{activeFrameInfo.frame.hit} · atck:{activeFrameInfo.frame.atck} · act:{activeFrameInfo.frame.act}
                  </div>
                )}
              </div>

              {/* Color-coded Frame Strip */}
              <div className="flex h-6 w-full overflow-hidden rounded border border-zinc-700 bg-zinc-950">
                {currentAnim.frames.map((fr, idx) => {
                  const pct = (fr.t / currentAnim.totalFrames) * 100;
                  const isActive = activeFrameInfo?.index === idx;
                  const bg = fr.atck > 0 ? 'bg-rose-500' : 'bg-zinc-700';
                  return (
                    <button
                      key={idx}
                      type="button"
                      title={`Seg ${idx}: ${fr.t}f, atck=${fr.atck}`}
                      onClick={() => {
                        setPlaying(false);
                        let acc = 0;
                        for (let k = 0; k < idx; k++) acc += currentAnim.frames[k].t;
                        setTickFrame(acc);
                      }}
                      style={{ width: `${Math.max(pct, 1.5)}%` }}
                      className={`border-r border-zinc-950 transition ${bg} ${
                        isActive ? 'ring-2 ring-inset ring-amber-300 brightness-125' : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Selector list & Active Hit Row Detail */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
            <div className="mb-2 font-display text-sm font-extrabold uppercase tracking-wide text-zinc-300">
              {tab === 'anims' ? 'Select Animation Module' : 'Select HIT_DATA Row'}
            </div>
            <div className="max-h-60 overflow-y-auto pr-1">
              {tab === 'anims' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {data?.anims.map((a, idx) => (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => {
                        setAnimIdx(idx);
                        setTickFrame(0);
                      }}
                      className={`flex items-center justify-between rounded px-2.5 py-1.5 text-left font-mono text-[11px] ${
                        idx === animIdx
                          ? 'bg-amber-400 font-bold text-black'
                          : 'bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <span>{a.name.replace(`pl${fighter.hex}_`, '')}</span>
                      <span className={idx === animIdx ? 'text-black/75' : a.hasHit ? 'text-rose-400' : 'text-zinc-500'}>
                        {a.totalFrames}f
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-1">
                  {data?.hitData.map((h, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setHitRowIdx(idx)}
                      className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left font-mono text-[11px] ${
                        idx === hitRowIdx
                          ? 'bg-amber-400 font-bold text-black'
                          : 'bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <span>#{idx} · {h.waza}</span>
                      <span>pow {h.pow} · stop {h.stop} · g+{h.gauge}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
            <div className="mb-2 font-display text-sm font-extrabold uppercase tracking-wide text-zinc-300">
              Active Attack Properties (HIT_DATA)
            </div>
            {activeHitRow ? (
              <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                {[
                  ['WAZA', activeHitRow.waza],
                  ['POWER', activeHitRow.pow],
                  ['HITSTOP', activeHitRow.stop],
                  ['GAUGE+', activeHitRow.gauge],
                  ['CHIP', activeHitRow.chip],
                  ['STUN', activeHitRow.stun],
                  ['PUSHBACK', activeHitRow.back],
                  ['REACT', activeHitRow.react],
                  ['JUGGLE', activeHitRow.juggle],
                  ['BOX (X,Y)', `${activeHitRow.box[0]}, ${activeHitRow.box[1]}`],
                  ['SIZE (W×H)', `${activeHitRow.box[2] * 2}×${activeHitRow.box[3] * 2}`],
                  ['CANCEL', activeHitRow.cancel],
                ].map(([k, v]) => (
                  <div key={String(k)} className="rounded bg-zinc-950 px-2.5 py-1.5">
                    <div className="text-[9px] text-zinc-500">{k}</div>
                    <div className="font-bold text-zinc-100">{String(v)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-40 items-center justify-center rounded bg-zinc-950 font-mono text-xs text-zinc-500">
                No active attack box on this frame. Scrub to a red frame segment or open HIT_DATA.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
