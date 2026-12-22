import { RotateCcw } from 'lucide-react';
import { EndSummary } from '../game/types';

interface EndScreenProps {
  summary: EndSummary;
  onReplay: () => void;
  onChangeHero: () => void;
}

function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function EndScreen({ summary, onReplay, onChangeHero }: EndScreenProps) {
  const isWin = summary.outcome === 'victory';
  const defeatCopy =
    summary.defeatReason === 'timeout'
      ? 'The 4:45 multiverse collapse timer expired.'
      : 'Your hero fell before completing the boss rush.';

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[rgba(6,9,15,0.78)] p-4">
      <div className="w-full max-w-2xl rounded-lg border border-slate-700 bg-[rgba(12,17,26,0.96)] p-6 md:p-8 shadow-2xl">
        <div className="text-center">
          <p
            className={`text-xs font-medium tracking-[0.22em] ${
              isWin ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isWin ? 'Multiverse Stabilized' : 'Match Defeat'}
          </p>
          <h2 className="font-display text-4xl font-bold text-white mt-1">
            {isWin ? 'Victory' : 'Defeated'}
          </h2>
          <p className="text-sm text-slate-300 mt-2">
            {isWin
              ? `${summary.heroName} and ${summary.companionName ?? 'AI Ally'} shattered Doctor Doom through Dual Resonance.`
              : defeatCopy}
          </p>
        </div>

        {/* Real measured gameplay stats */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-slate-800 py-5">
          <div>
            <div className="text-xs text-slate-400">Completion Time</div>
            <div className="font-mono-num text-xl font-semibold text-white mt-1">
              {fmtTime(summary.completionTime)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Damage Dealt</div>
            <div className="font-mono-num text-xl font-semibold text-white mt-1">
              {summary.damageDealt}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Successful Dodges</div>
            <div className="font-mono-num text-xl font-semibold text-white mt-1">
              {summary.successfulDodges}/{summary.dodgesPerformed}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Damage Avoided</div>
            <div className="font-mono-num text-xl font-semibold text-white mt-1">
              {summary.damageAvoided}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Ability Efficiency</div>
            <div className="font-mono-num text-xl font-semibold text-white mt-1">
              {summary.abilityEfficiency}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Resonance Strikes</div>
            <div className="font-mono-num text-xl font-semibold text-amber-300 mt-1">
              {summary.coopAttacksCompleted}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Ally Damage</div>
            <div className="font-mono-num text-xl font-semibold text-sky-300 mt-1">
              {summary.companionContributions.damage}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Nodes Disabled (AI)</div>
            <div className="font-mono-num text-xl font-semibold text-sky-300 mt-1">
              {summary.companionContributions.nodesDisabled}
            </div>
          </div>
        </div>

        {/* Combat Memory Profile summary */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-300">
          <div>
            <span className="text-slate-400">Combat Profile:</span>{' '}
            <span className="font-semibold text-white">{summary.combatProfile.archetypeLabel}</span>{' '}
            <span className="text-slate-500">·</span>{' '}
            <span>Avg dist {summary.combatProfile.avgDistance}m</span>{' '}
            <span className="text-slate-500">·</span>{' '}
            <span>Doom adaptations: {summary.doomAdaptationsTriggered}</span>
          </div>
          {summary.companionName && (
            <div className="text-sky-300">
              AI Paired: {summary.companionName} ({summary.combatProfile.recommendedRole})
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReplay}
            className="font-display flex items-center gap-2 rounded-md bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <RotateCcw className="h-4 w-4" /> Play Again
          </button>
          <button
            type="button"
            onClick={onChangeHero}
            className="rounded-md border border-slate-600 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-100 hover:border-slate-400"
          >
            Change Hero
          </button>
        </div>
      </div>
    </div>
  );
}
