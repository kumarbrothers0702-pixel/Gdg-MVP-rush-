import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { STAGE_ORDER } from '../game/config';
import { GameConfig, GameUISnapshot, StageId } from '../game/types';

interface DevInspectorProps {
  snap: GameUISnapshot;
  open: boolean;
  onToggle: () => void;
  onUpdateConfig: (patch: Partial<GameConfig>) => void;
  onJumpStage: (stage: StageId) => void;
}

export function DevInspector({
  snap,
  open,
  onToggle,
  onUpdateConfig,
  onJumpStage,
}: DevInspectorProps) {
  const [tab, setTab] = useState<'ai' | 'novelty' | 'tune'>('ai');
  const { config, aiSnapshot, combatProfile } = snap;

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        title="Developer Inspector (`)"
        className="pointer-events-auto fixed bottom-3 right-3 z-30 flex items-center gap-1.5 rounded-md border border-slate-700/70 bg-[rgba(10,14,22,0.72)] px-2.5 py-1.5 text-[11px] font-medium text-slate-400 hover:border-slate-500 hover:text-slate-100"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Dev
      </button>
    );
  }

  return (
    <aside className="pointer-events-auto fixed right-3 top-3 bottom-3 z-30 flex w-80 max-w-[92vw] flex-col rounded-lg border border-slate-700 bg-[rgba(9,13,20,0.95)] text-slate-200 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
        <span className="font-display text-xs font-bold tracking-wide text-amber-400">
          Developer Inspector
        </span>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Close developer inspector"
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 text-xs">
        {(['ai', 'novelty', 'tune'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 py-2 font-medium capitalize transition-colors ${
              tab === t
                ? 'border-b-2 border-amber-400 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t === 'ai' ? 'AI & Memory' : t === 'novelty' ? 'Modules' : 'Parameters'}
          </button>
        ))}
      </div>

      <div className="dev-scroll flex-1 overflow-y-auto p-3.5 text-xs space-y-4">
        {/* Quick stage jumps for judge demos */}
        <div>
          <div className="text-[11px] font-medium text-slate-400 mb-1.5">Encounter Jump</div>
          <div className="grid grid-cols-4 gap-1">
            {STAGE_ORDER.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onJumpStage(s)}
                className={`rounded border py-1 text-[11px] capitalize ${
                  snap.stage === s
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {tab === 'ai' && (
          <div className="space-y-4">
            <section className="space-y-1.5 border-t border-slate-800 pt-3">
              <div className="text-[11px] font-semibold text-sky-300">Autonomous AI Companion</div>
              {!aiSnapshot ? (
                <p className="text-slate-400">
                  Companion is strictly inactive during solo fights (Loki, Ultron, Thanos). Jump to Doom to inspect live utility scores.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400">Ally:</span> {aiSnapshot.companionName}
                    </div>
                    <div>
                      <span className="text-slate-400">Role:</span> {aiSnapshot.role}
                    </div>
                    <div>
                      <span className="text-slate-400">Decision:</span>{' '}
                      <span className="font-semibold text-amber-300">{aiSnapshot.decision}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Target:</span> {aiSnapshot.target}
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    <span className="text-slate-400">Reason:</span> {aiSnapshot.reason}
                  </div>
                  <div className="text-[11px] text-emerald-300">
                    <span className="text-slate-400">Co-op Opportunity:</span> {aiSnapshot.coopOpportunity}
                  </div>

                  <div className="space-y-1 pt-1">
                    {aiSnapshot.options.slice(0, 6).map((opt) => (
                      <div key={opt.action} className="space-y-0.5">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-slate-300">{opt.action}</span>
                          <span className="font-mono-num text-slate-400">{opt.score.toFixed(0)}</span>
                        </div>
                        <div className="h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-sky-400"
                            style={{ width: `${Math.min(100, Math.max(0, opt.score))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            <section className="space-y-1 border-t border-slate-800 pt-3">
              <div className="text-[11px] font-semibold text-emerald-300">Combat Memory Profile</div>
              <div className="text-[11px] text-white font-medium">{combatProfile.archetypeLabel}</div>
              <div className="grid grid-cols-2 gap-1 text-[11px] font-mono-num text-slate-300">
                <span>Dist: {combatProfile.avgDistance}m</span>
                <span>Aggro: {(combatProfile.aggressionLevel * 100).toFixed(0)}%</span>
                <span>Ranged: {(combatProfile.rangedRatio * 100).toFixed(0)}%</span>
                <span>Melee: {(combatProfile.meleeRatio * 100).toFixed(0)}%</span>
                <span>Dodge/10s: {combatProfile.dodgeFrequency}</span>
                <span>Fav dir: {combatProfile.dominantDodgeDir}</span>
              </div>
              <p className="text-[10px] text-slate-400 pt-1">{combatProfile.recommendedReason}</p>
            </section>
          </div>
        )}

        {tab === 'novelty' && (
          <div className="space-y-3 border-t border-slate-800 pt-3">
            {[
              {
                key: 'combatMemoryEnabled' as const,
                label: 'Combat Memory',
                desc: 'Profiles solo combat telemetry to pick & bias the AI companion role.',
              },
              {
                key: 'dualResonanceEnabled' as const,
                label: 'Dual Resonance',
                desc: 'Enforces cooperative armor lock on Doom; solo hits alone cannot finish him.',
              },
              {
                key: 'adaptiveDoomEnabled' as const,
                label: 'Adaptive Doom',
                desc: 'Doom shifts between readable countermeasures based on player habits.',
              },
            ].map((mod) => {
              const checked = config.novelty[mod.key];
              return (
                <label
                  key={mod.key}
                  className="flex items-start justify-between gap-3 rounded border border-slate-800 bg-slate-900/70 p-2.5 cursor-pointer"
                >
                  <div>
                    <div className="font-medium text-white">{mod.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{mod.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      onUpdateConfig({
                        novelty: { ...config.novelty, [mod.key]: e.target.checked },
                      })
                    }
                    className="mt-1 accent-amber-400"
                  />
                </label>
              );
            })}
          </div>
        )}

        {tab === 'tune' && (
          <div className="space-y-3 border-t border-slate-800 pt-3">
            {[
              { label: 'AI Decision Interval', key: 'aiDecisionInterval' as const, min: 0.15, max: 0.8, step: 0.05, unit: 's' },
              { label: 'Enemy Aggression', key: 'enemyAggression' as const, min: 0.5, max: 1.6, step: 0.05, unit: 'x' },
              { label: 'Adaptation Strength', key: 'adaptationStrength' as const, min: 0.2, max: 1.6, step: 0.1, unit: 'x' },
              { label: 'Co-op Window', key: 'coopWindowDuration' as const, min: 3, max: 9, step: 0.5, unit: 's' },
              { label: 'Hero Damage Mult', key: 'heroDamageMult' as const, min: 0.6, max: 1.8, step: 0.1, unit: 'x' },
              { label: 'Cooldown Mult', key: 'cooldownMult' as const, min: 0.5, max: 1.5, step: 0.05, unit: 'x' },
              { label: 'Match Duration Cap', key: 'maxMatchDuration' as const, min: 60, max: 285, step: 15, unit: 's' },
              { label: 'Encounter Difficulty', key: 'difficulty' as const, min: 0.65, max: 1.5, step: 0.05, unit: 'x' },
              { label: 'Multiverse Instability', key: 'multiverseInstability' as const, min: 0.2, max: 1.5, step: 0.1, unit: 'x' },
            ].map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">{s.label}</span>
                  <span className="font-mono-num text-amber-300">
                    {config[s.key]}
                    {s.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={config[s.key]}
                  onChange={(e) => onUpdateConfig({ [s.key]: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
