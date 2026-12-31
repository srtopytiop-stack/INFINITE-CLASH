import React, { useMemo, useState } from 'react';
import { ENGINE_TABLES, FIGHTERS } from '../engine/cvs2Data';
import { calcCvS2Damage } from '../engine/damage';
import { GROOVE_ORDER } from '../engine/grooves';
import type { BattleMode, GrooveId, Revision } from '../engine/types';

interface DamageLabViewProps {
  revision: Revision;
  onChangeRevision: (r: Revision) => void;
}

export const DamageLabView: React.FC<DamageLabViewProps> = ({
  revision,
  onChangeRevision,
}) => {
  const [attId, setAttId] = useState(0); // Ryu
  const [defId, setDefId] = useState(45); // Shin Gouki
  const [power, setPower] = useState(14);
  const [waza, setWaza] = useState<'NORMAL' | 'SPECIAL' | 'SUPER'>('NORMAL');
  const [attGroove, setAttGroove] = useState<Exclude<GrooveId, 'CUSTOM'>>('C');
  const [defGroove, setDefGroove] = useState<Exclude<GrooveId, 'CUSTOM'>>('K');
  const [attRatio, setAttRatio] = useState<1 | 2 | 3 | 4>(2);
  const [defRatio, setDefRatio] = useState<1 | 2 | 3 | 4>(2);
  const [battleMode, setBattleMode] = useState<BattleMode>('RATIO');
  const [comboHits, setComboHits] = useState(1);
  const [isCounter, setIsCounter] = useState(false);
  const [isGuarded, setIsGuarded] = useState(false);
  const [hasChip, setHasChip] = useState(false);
  const [isCustomCombo, setIsCustomCombo] = useState(false);
  const [attGaugePct, setAttGaugePct] = useState(100);
  const [attMax, setAttMax] = useState(false);
  const [attRage, setAttRage] = useState(false);
  const [defRage, setDefRage] = useState(false);
  const [attHpPct, setAttHpPct] = useState(100);
  const [defHpPct, setDefHpPct] = useState(100);
  const [isPlayerAtt, setIsPlayerAtt] = useState(true);
  const [aiLevel, setAiLevel] = useState(16);

  const att = FIGHTERS[attId];
  const def = FIGHTERS[defId];

  const baseInput = {
    attacker: att,
    defender: def,
    power,
    waza,
    aiLevel,
    isPlayerAttacker: isPlayerAtt,
    comboHits,
    isCounterHit: isCounter,
    isGuarded,
    hasChip,
    isCustomCombo,
    attackerGroove: attGroove,
    attackerGaugeRatio: attGaugePct / 100,
    attackerMaxActive: attMax,
    attackerRageActive: attRage,
    attackerHpRatio: attHpPct / 100,
    attackerRatio: attRatio,
    defenderGroove: defGroove,
    defenderRageActive: defRage,
    defenderHpRatio: defHpPct / 100,
    defenderRatio: defRatio,
    battleMode,
    isCpuBoss: !isPlayerAtt && att.isSecretBoss,
    damageSetting: 1.0,
  };

  const jpRes = useMemo(
    () => calcCvS2Damage({ ...baseInput, revision: 'JP_ARCADE' }),
    [
      att, def, power, waza, aiLevel, isPlayerAtt, comboHits, isCounter, isGuarded, hasChip,
      isCustomCombo, attGroove, attGaugePct, attMax, attRage, attHpPct, attRatio,
      defGroove, defRage, defHpPct, defRatio, battleMode,
    ]
  );

  const rev2Res = useMemo(
    () => calcCvS2Damage({ ...baseInput, revision: 'REV2_DC_US' }),
    [
      att, def, power, waza, aiLevel, isPlayerAtt, comboHits, isCounter, isGuarded, hasChip,
      isCustomCombo, attGroove, attGaugePct, attMax, attRage, attHpPct, attRatio,
      defGroove, defRage, defHpPct, defRatio, battleMode,
    ]
  );

  const activeRes = revision === 'JP_ARCADE' ? jpRes : rev2Res;
  const powRow = ENGINE_TABLES.dmPowTbl[Math.max(0, Math.min(127, power))];
  const maxBar = Math.max(1, ...powRow);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Controls */}
      <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-amber-400">
            calc_main Inputs
          </h2>
          <select
            value={revision}
            onChange={(e) => onChangeRevision(e.target.value as Revision)}
            className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-[11px] text-amber-300"
          >
            <option value="JP_ARCADE">JP Arcade</option>
            <option value="REV2_DC_US">Rev2 / Dreamcast</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-zinc-400">
            Attacker
            <select
              value={attId}
              onChange={(e) => setAttId(Number(e.target.value))}
              className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
            >
              {FIGHTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-zinc-400">
            Defender
            <select
              value={defId}
              onChange={(e) => setDefId(Number(e.target.value))}
              className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
            >
              {FIGHTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.vitality})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs text-zinc-400">
            Mode
            <select
              value={battleMode}
              onChange={(e) => setBattleMode(e.target.value as BattleMode)}
              className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
            >
              <option value="RATIO">Ratio</option>
              <option value="THREE_ON_THREE">3-on-3</option>
              <option value="SINGLE">Single</option>
            </select>
          </label>
          <label className="text-xs text-zinc-400">
            Att Groove / Ratio
            <div className="mt-1 flex gap-1">
              <select
                value={attGroove}
                onChange={(e) => setAttGroove(e.target.value as Exclude<GrooveId, 'CUSTOM'>)}
                className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-xs text-white"
              >
                {GROOVE_ORDER.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <select
                value={attRatio}
                onChange={(e) => setAttRatio(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="w-12 rounded border border-zinc-700 bg-zinc-950 px-1 py-1.5 text-xs text-amber-300"
              >
                {[1, 2, 3, 4].map((r) => <option key={r} value={r}>R{r}</option>)}
              </select>
            </div>
          </label>
          <label className="text-xs text-zinc-400">
            Def Groove / Ratio
            <div className="mt-1 flex gap-1">
              <select
                value={defGroove}
                onChange={(e) => setDefGroove(e.target.value as Exclude<GrooveId, 'CUSTOM'>)}
                className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-xs text-white"
              >
                {GROOVE_ORDER.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <select
                value={defRatio}
                onChange={(e) => setDefRatio(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="w-12 rounded border border-zinc-700 bg-zinc-950 px-1 py-1.5 text-xs text-sky-300"
              >
                {[1, 2, 3, 4].map((r) => <option key={r} value={r}>R{r}</option>)}
              </select>
            </div>
          </label>
        </div>

        <div className="space-y-3 rounded-lg bg-zinc-950/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Attack Power (`HIT_DATA.pow`): <strong className="font-mono text-white">{power}</strong></span>
            <div className="flex gap-1">
              {(['NORMAL', 'SPECIAL', 'SUPER'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWaza(w)}
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    waza === w ? 'bg-amber-400 text-black' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <input type="range" min={1} max={127} value={power} onChange={(e) => setPower(Number(e.target.value))} className="w-full accent-amber-400" />

          <div className="grid grid-cols-2 gap-3 text-xs text-zinc-400">
            <label>
              Combo Hit #: <strong className="font-mono text-white">{comboHits}</strong>
              <input type="range" min={1} max={20} value={comboHits} onChange={(e) => setComboHits(Number(e.target.value))} className="mt-1 w-full accent-amber-400" />
            </label>
            <label>
              Att Gauge: <strong className="font-mono text-white">{attGaugePct}%</strong>
              <input type="range" min={0} max={100} value={attGaugePct} onChange={(e) => setAttGaugePct(Number(e.target.value))} className="mt-1 w-full accent-sky-400" />
            </label>
            <label>
              Attacker HP: <strong className="font-mono text-white">{attHpPct}%</strong>
              <input type="range" min={5} max={100} value={attHpPct} onChange={(e) => setAttHpPct(Number(e.target.value))} className="mt-1 w-full accent-emerald-400" />
            </label>
            <label>
              Defender HP: <strong className="font-mono text-white">{defHpPct}%</strong>
              <input type="range" min={5} max={100} value={defHpPct} onChange={(e) => setDefHpPct(Number(e.target.value))} className="mt-1 w-full accent-rose-400" />
            </label>
          </div>

          <div className="flex flex-wrap gap-3 pt-1 text-xs text-zinc-300">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={isCounter} onChange={(e) => setIsCounter(e.target.checked)} className="accent-amber-400" /> Counter</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={isGuarded} onChange={(e) => setIsGuarded(e.target.checked)} className="accent-amber-400" /> Guarded</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={hasChip} onChange={(e) => setHasChip(e.target.checked)} className="accent-amber-400" /> Chip (kezuri)</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={isCustomCombo} onChange={(e) => setIsCustomCombo(e.target.checked)} className="accent-amber-400" /> Original Combo</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={attMax} onChange={(e) => setAttMax(e.target.checked)} className="accent-amber-400" /> Att MAX</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={attRage} onChange={(e) => setAttRage(e.target.checked)} className="accent-amber-400" /> Att Rage</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={defRage} onChange={(e) => setDefRage(e.target.checked)} className="accent-amber-400" /> Def K-Rage</label>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-zinc-800 pt-2 text-xs text-zinc-400">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={!isPlayerAtt} onChange={(e) => setIsPlayerAtt(!e.target.checked)} className="accent-amber-400" />
              CPU Attacker
            </label>
            <label className="flex flex-1 items-center gap-2">
              <span>Lv {aiLevel}</span>
              <input type="range" min={0} max={31} disabled={isPlayerAtt} value={aiLevel} onChange={(e) => setAiLevel(Number(e.target.value))} className="flex-1 accent-amber-400 disabled:opacity-40" />
            </label>
          </div>
        </div>
      </div>

      {/* Results & Pipeline */}
      <div className="space-y-4 lg:col-span-7">
        {/* Side-by-side JP vs Rev2/DC */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            onClick={() => onChangeRevision('JP_ARCADE')}
            className={`cursor-pointer rounded-xl border p-4 transition ${
              revision === 'JP_ARCADE'
                ? 'border-amber-400 bg-amber-400/10'
                : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase text-amber-400">
                JP Arcade (cvs2mf)
              </span>
              {revision === 'JP_ARCADE' && (
                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold text-black">
                  ACTIVE
                </span>
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-5xl font-extrabold text-white">
                {jpRes.finalDamage}
              </span>
              <span className="font-mono text-sm text-amber-300">
                {jpRes.percentOfMax.toFixed(2)}%
              </span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-zinc-400">
              {def.name} max vital: {jpRes.defenderMaxVital}
            </div>
          </div>

          <div
            onClick={() => onChangeRevision('REV2_DC_US')}
            className={`cursor-pointer rounded-xl border p-4 transition ${
              revision === 'REV2_DC_US'
                ? 'border-sky-400 bg-sky-400/10'
                : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase text-sky-400">
                Rev2 / Dreamcast (US &amp; DC)
              </span>
              {revision === 'REV2_DC_US' && (
                <span className="rounded bg-sky-400 px-1.5 py-0.5 text-[9px] font-bold text-black">
                  ACTIVE
                </span>
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-5xl font-extrabold text-white">
                {rev2Res.finalDamage}
              </span>
              <span className="font-mono text-sm text-sky-300">
                {rev2Res.percentOfMax.toFixed(2)}%
              </span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-zinc-400">
              {def.name} max vital: {rev2Res.defenderMaxVital}
            </div>
          </div>
        </div>

        {/* Step-by-step Trace */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="mb-3 font-display text-lg font-extrabold uppercase tracking-wide text-zinc-100">
            Pipeline Trace ({revision === 'JP_ARCADE' ? 'JP Arcade' : 'Rev2 / Dreamcast'})
          </div>
          <div className="space-y-2">
            {activeRes.steps.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-lg bg-zinc-950/90 px-3 py-2 font-mono text-xs"
              >
                <div>
                  <div className="font-semibold text-zinc-100">{s.label}</div>
                  {s.note && <div className="text-[10px] text-zinc-500">{s.note}</div>}
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-amber-300">{s.multiplier}</span>
                  <span className="w-16 text-right font-bold text-white">{s.value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real dm_pow_tbl Chart across all 32 CPU difficulty levels */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-lg font-extrabold uppercase tracking-wide text-zinc-100">
              Real `dm_pow_tbl[{power}][0..31]` Curve
            </span>
            <span className="font-mono text-[11px] text-zinc-400">
              Gold bar = active col ({isPlayerAtt ? '16 human' : aiLevel})
            </span>
          </div>
          <div className="flex h-32 items-end gap-1 rounded-lg bg-zinc-950 p-3">
            {powRow.map((val, col) => {
              const activeCol = isPlayerAtt ? 16 : aiLevel;
              const isAct = col === activeCol;
              const hPct = (val / maxBar) * 100;
              return (
                <div
                  key={col}
                  title={`Level ${col}: ${val}`}
                  className="flex flex-1 flex-col items-center justify-end gap-1 h-full"
                >
                  <div
                    style={{ height: `${Math.max(4, hPct)}%` }}
                    className={`w-full rounded-t transition-all ${
                      isAct ? 'bg-amber-400' : 'bg-zinc-700 hover:bg-sky-400'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-zinc-500">
            <span>Lv 0 ({powRow[0]})</span>
            <span>Human Col 16 ({powRow[16]})</span>
            <span>Lv 31 ({powRow[31]})</span>
          </div>
        </div>
      </div>
    </div>
  );
};
