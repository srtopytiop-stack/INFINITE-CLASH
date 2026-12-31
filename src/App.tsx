import { useState } from 'react';
import { Calculator, Database, Layers, Swords } from 'lucide-react';
import { ArenaView } from './components/ArenaView';
import { InspectorView } from './components/InspectorView';
import { DamageLabView } from './components/DamageLabView';
import { GroovesView } from './components/GroovesView';
import { GROOVES, buildCustomGroove } from './engine/grooves';
import type { GrooveDef, Revision } from './engine/types';

type TabId = 'arena' | 'inspector' | 'damage' | 'grooves';

const TABS: { id: TabId; label: string; icon: typeof Swords }[] = [
  { id: 'arena', label: 'Hitbox Arena', icon: Swords },
  { id: 'inspector', label: '48 Fighters & Boxes', icon: Database },
  { id: 'damage', label: 'Damage Lab', icon: Calculator },
  { id: 'grooves', label: 'Grooves & Edit', icon: Layers },
];

export default function App() {
  const [tab, setTab] = useState<TabId>('arena');
  const [revision, setRevision] = useState<Revision>('REV2_DC_US');
  const [customGroove, setCustomGroove] = useState<GrooveDef>(() =>
    buildCustomGroove('C_LEVEL3', {
      ...GROOVES.C.abilities,
      shortHop: true,
      parry: true,
      justDefend: false,
    })
  );

  return (
    <div className="min-h-screen bg-[#0b0d12] text-zinc-100">
      {/* Top Yellow Diamond Accent Strip */}
      <div className="cvs2-yellow-strip h-1.5 w-full" />

      {/* Header */}
      <header className="cvs2-diamond-band border-b border-zinc-800/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <img
              src="/art/cvs2_logo.png"
              alt="Capcom vs. SNK 2"
              className="h-11 w-auto object-contain drop-shadow-md"
            />
            <div className="hidden border-l border-zinc-700 pl-3 sm:block">
              <div className="font-display text-lg font-extrabold leading-tight uppercase tracking-wider text-amber-400">
                Engine Lab &amp; Hitbox Arena
              </div>
              <div className="font-mono text-[10px] text-zinc-400">
                48 fighters · 5,237 HIT_DATA rows · cvs2-naomi-dc
              </div>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold uppercase tracking-wide transition ${
                    active
                      ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20'
                      : 'border border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-5">
        {tab === 'arena' && (
          <ArenaView
            customGroove={customGroove}
            revision={revision}
            onChangeRevision={setRevision}
          />
        )}
        {tab === 'inspector' && <InspectorView />}
        {tab === 'damage' && (
          <DamageLabView revision={revision} onChangeRevision={setRevision} />
        )}
        {tab === 'grooves' && (
          <GroovesView
            customGroove={customGroove}
            onSaveCustomGroove={setCustomGroove}
            onJumpToArena={() => setTab('arena')}
          />
        )}
      </main>
    </div>
  );
}
