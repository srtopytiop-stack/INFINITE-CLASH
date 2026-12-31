import React, { useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import {
  CUSTOM_ABILITY_COSTS,
  CUSTOM_GAUGE_COSTS,
  CUSTOM_POINT_BUDGET,
  GROOVES,
  GROOVE_ORDER,
  buildCustomGroove,
  calcCustomGrooveCost,
} from '../engine/grooves';
import type { GrooveAbilities, GrooveDef } from '../engine/types';

interface GroovesViewProps {
  customGroove: GrooveDef;
  onSaveCustomGroove: (g: GrooveDef) => void;
  onJumpToArena: () => void;
}

const MATRIX_ROWS: { label: string; get: (a: GrooveAbilities) => string | boolean }[] = [
  { label: 'Dash or Run', get: (a) => a.moveType.toUpperCase() },
  { label: 'Short Hop', get: (a) => a.shortHop },
  { label: 'Air Guard', get: (a) => a.airGuard },
  { label: 'Roll / Dodge', get: (a) => (a.evade === 'none' ? false : a.evade.toUpperCase()) },
  { label: 'Safe Fall', get: (a) => a.safeFall },
  { label: 'Delayed Wakeup', get: (a) => a.delayedWakeup },
  { label: 'Parry (6f)', get: (a) => a.parry },
  { label: 'Just Defend (8f)', get: (a) => a.justDefend },
  { label: 'Guard Cancel Attack', get: (a) => a.guardCancelAttack },
  { label: 'Guard Cancel Roll', get: (a) => a.guardCancelRoll },
];

export const GroovesView: React.FC<GroovesViewProps> = ({
  customGroove,
  onSaveCustomGroove,
  onJumpToArena,
}) => {
  const [gaugeType, setGaugeType] = useState<GrooveDef['gaugeType']>(customGroove.gaugeType);
  const [abilities, setAbilities] = useState<GrooveAbilities>({ ...customGroove.abilities });

  const cost = calcCustomGrooveCost(gaugeType, abilities);
  const overBudget = cost > CUSTOM_POINT_BUDGET;

  const toggleAbility = (key: keyof GrooveAbilities) => {
    setAbilities((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      {/* 6-Groove Comparison Matrix */}
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60">
        <div className="border-b border-zinc-800 px-5 py-3">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-amber-400">
            The Six Grooves (`pl_ism_set`)
          </h2>
          <p className="text-xs text-zinc-400">
            Exact rule table derived from `src/pl_sub.c` and `docs/HOW_THE_GAME_WORKS.md`.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70">
                <th className="px-4 py-3 font-mono text-[11px] uppercase text-zinc-400">Ability</th>
                {GROOVE_ORDER.map((gid) => {
                  const g = GROOVES[gid];
                  return (
                    <th key={gid} className="px-3 py-3 text-center">
                      <span
                        className="inline-flex h-8 w-8 items-center justify-center rounded font-display text-lg font-extrabold text-black"
                        style={{ backgroundColor: g.color }}
                      >
                        {g.label}
                      </span>
                      <div className="mt-1 font-mono text-[9px] uppercase text-zinc-400">
                        {g.faction}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.label} className="hover:bg-zinc-800/40">
                  <td className="px-4 py-2.5 font-medium text-zinc-200">{row.label}</td>
                  {GROOVE_ORDER.map((gid) => {
                    const val = row.get(GROOVES[gid].abilities);
                    return (
                      <td key={gid} className="px-3 py-2.5 text-center">
                        {val === true ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-400" />
                        ) : val === false ? (
                          <X className="mx-auto h-3.5 w-3.5 text-zinc-700" />
                        ) : (
                          <span className="font-mono text-[10px] font-bold text-amber-300">
                            {val}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-zinc-950/40">
                <td className="px-4 py-3 font-medium text-zinc-200">Super Rule</td>
                {GROOVE_ORDER.map((gid) => (
                  <td key={gid} className="max-w-[140px] px-2 py-3 text-center text-[10px] text-zinc-400">
                    {GROOVES[gid].superRule}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Dreamcast Custom Groove Edit */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-400" />
              <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
                Custom Groove Edit (Dreamcast Mode)
              </h3>
            </div>
            <p className="text-xs text-zinc-400">
              Build a custom groove within the {CUSTOM_POINT_BUDGET}-point tournament limit, then test it live in the Arena.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right font-mono">
              <div className="text-[10px] text-zinc-500">POINTS USED</div>
              <div className={`text-xl font-bold ${overBudget ? 'text-rose-400' : 'text-emerald-400'}`}>
                {cost} / {CUSTOM_POINT_BUDGET}
              </div>
            </div>
            <button
              type="button"
              disabled={overBudget}
              onClick={() => {
                onSaveCustomGroove(buildCustomGroove(gaugeType, abilities));
                onJumpToArena();
              }}
              className="rounded-lg bg-purple-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Equip in Arena ★
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <div className="font-mono text-[11px] font-bold uppercase text-zinc-400">
              1. Gauge Type
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CUSTOM_GAUGE_COSTS) as GrooveDef['gaugeType'][]).map((gt) => {
                const item = CUSTOM_GAUGE_COSTS[gt];
                const active = gaugeType === gt;
                return (
                  <button
                    key={gt}
                    type="button"
                    onClick={() => setGaugeType(gt)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-purple-400 bg-purple-500/20 text-white'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <span className="font-semibold">{item.label}</span>
                    <span className="font-mono text-[10px] text-amber-300">{item.cost}pt</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <div className="mb-1.5 font-mono text-[11px] font-bold uppercase text-zinc-400">
                  2. Movement
                </div>
                <div className="flex gap-1.5">
                  {(['dash', 'run'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAbilities((prev) => ({ ...prev, moveType: m }))}
                      className={`flex-1 rounded-lg border py-2 text-xs font-bold uppercase ${
                        abilities.moveType === m
                          ? 'border-purple-400 bg-purple-500/20 text-white'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      {m} {m === 'run' ? '(1pt)' : '(0pt)'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 font-mono text-[11px] font-bold uppercase text-zinc-400">
                  3. Evade
                </div>
                <div className="flex gap-1">
                  {(['none', 'dodge', 'roll'] as const).map((ev) => (
                    <button
                      key={ev}
                      type="button"
                      onClick={() => setAbilities((prev) => ({ ...prev, evade: ev }))}
                      className={`flex-1 rounded-lg border py-2 text-[10px] font-bold uppercase ${
                        abilities.evade === ev
                          ? 'border-purple-400 bg-purple-500/20 text-white'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      {ev}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 font-mono text-[11px] font-bold uppercase text-zinc-400">
              4. Groove Abilities
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CUSTOM_ABILITY_COSTS.map((item) => {
                const active = Boolean(abilities[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleAbility(item.key)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/15 text-white'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <span className="font-semibold">{item.label}</span>
                    <span className="font-mono text-[10px] text-amber-300">{item.cost}pt</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
