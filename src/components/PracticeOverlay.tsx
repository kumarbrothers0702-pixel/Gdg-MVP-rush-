import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  PRACTICE_HERO_SLOTS,
  SPECIAL_SLOTS,
  VILLAIN_SLOTS,
  getSlotDisplayName,
  getSlotVariantLabel,
} from '../game/customModels';
import {
  GameUISnapshot,
  HeroId,
  ModelVariant,
  SpecialBossId,
  StageId,
} from '../game/types';

interface PracticeOverlayProps {
  snap: GameUISnapshot;
  onSelectHero: (heroId: HeroId, variant?: ModelVariant) => void;
  onSelectTarget: (targetSlot: StageId | SpecialBossId) => void;
  onToggleAutoSpar: () => void;
  onToggleComboView: () => void;
  onRunCombo: () => void;
  onTriggerThrow: () => void;
  onTriggerSpecial: () => void;
  onTriggerBossAttack: () => void;
  onTriggerBossSpecial: () => void;
  onResetCombo: () => void;
  onBack: () => void;
}

function getBossMoveLabels(slot: StageId | SpecialBossId): { attack: string; special: string } {
  switch (slot) {
    case 'thanos':
      return { attack: 'Stone Attack', special: 'Power Surge' };
    case 'doom':
      return { attack: 'Dark Magic', special: 'Rift Eruption' };
    case 'gojira':
      return { attack: 'Atomic Breath', special: 'Atomic Roar' };
    case 'hela':
      return { attack: 'Nightsword', special: 'Spire' };
    case 'surtur':
      return { attack: 'Sword Slam', special: 'Apocalypse' };
    case 'ultron':
      return { attack: 'Tri-Beam', special: 'Pulse' };
    default:
      return { attack: 'Scepter Bolt', special: 'Trap' };
  }
}

const TARGET_SLOTS: Array<StageId | SpecialBossId> = [
  ...VILLAIN_SLOTS,
  ...SPECIAL_SLOTS,
];

export function PracticeOverlay({
  snap,
  onSelectHero,
  onSelectTarget,
  onToggleAutoSpar,
  onToggleComboView,
  onRunCombo,
  onTriggerThrow,
  onTriggerSpecial,
  onTriggerBossAttack,
  onTriggerBossSpecial,
  onResetCombo,
  onBack,
}: PracticeOverlayProps) {
  const [collapsed, setCollapsed] = useState(false);
  const bossLabels = getBossMoveLabels(snap.practiceTargetSlot);

  const heroName = getSlotDisplayName(snap.selectedHero);
  const heroVariantLabel = getSlotVariantLabel(snap.selectedHero, snap.practiceHeroVariant);
  const targetName = getSlotDisplayName(snap.practiceTargetSlot);
  const hasAltSkin =
    snap.selectedHero === 'thor' || snap.customAltSlots.includes(snap.selectedHero);
  const canThrowWeapon = snap.selectedHero === 'captain' || snap.selectedHero === 'thor' || snap.selectedHero === 'vision';
  const throwLabel =
    snap.selectedHero === 'captain'
      ? 'Throw Shield'
      : snap.selectedHero === 'vision'
        ? 'Solar Boomerang'
        : snap.practiceHeroVariant === 'alt'
          ? 'Throw Stormbreaker'
          : 'Throw Hammer';
  const showComboCard = snap.comboCount > 0 || snap.comboHistory.length > 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-5 md:p-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex items-center gap-3 rounded-md border border-slate-700/80 bg-[rgba(10,14,22,0.88)] px-4 py-2">
            <Swords className="h-4 w-4 text-amber-400" />
            <span className="font-display text-sm font-bold tracking-wider text-white whitespace-nowrap">
              Practice Arena
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-slate-300 whitespace-nowrap">
              {heroName}
              {hasAltSkin ? ` (${heroVariantLabel})` : ''} vs. {targetName}
            </span>
          </div>

          <div className="rounded-md border border-slate-800/90 bg-[rgba(10,14,22,0.82)] px-3 py-1 text-[11px] text-slate-300">
            Infinite HP target · Live skeletal combos · Original GLB models & textures
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleComboView}
            className={`flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              snap.practiceComboView
                ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                : 'border-slate-600/80 bg-[rgba(10,14,22,0.88)] text-slate-200 hover:border-slate-400 hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Combo View: {snap.practiceComboView ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={onToggleAutoSpar}
            className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              snap.practiceAutoSpar
                ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                : 'border-slate-600/80 bg-[rgba(10,14,22,0.88)] text-slate-200 hover:border-slate-400 hover:text-white'
            }`}
          >
            Auto-Spar: {snap.practiceAutoSpar ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="rounded-md border border-slate-600/80 bg-[rgba(10,14,22,0.88)] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-400 hover:text-white whitespace-nowrap"
          >
            Back
          </button>
        </div>
      </div>

      {/* Side-anchored Combo Readout (leaves center 3D arena unobstructed) */}
      {showComboCard && (
        <div className="pointer-events-none my-auto ml-auto flex flex-col items-end gap-1.5 pr-1">
          <div className="min-w-[190px] rounded-lg border border-amber-500/50 bg-[rgba(10,14,22,0.9)] px-4 py-3 text-right shadow-2xl">
            <div className="font-mono-num font-display text-3xl font-bold leading-none text-amber-400">
              {snap.comboCount}
              <span className="ml-1 text-sm font-semibold text-slate-200">
                {snap.comboCount === 1 ? 'Hit Combo' : 'Hit Combo'}
              </span>
            </div>
            <div className="font-mono-num mt-1.5 text-xs font-semibold text-slate-200">
              {Math.round(snap.comboDamage).toLocaleString()} dmg
              {snap.comboStep > 0 && (
                <span className="ml-2 text-slate-400">Step {snap.comboStep}/3</span>
              )}
            </div>
            {snap.comboHistory.length > 0 && (
              <div className="mt-2 border-t border-slate-800 pt-1.5 text-[11px] font-medium text-amber-200/90 max-w-[240px] break-words">
                {snap.comboHistory.slice(-4).join(' → ')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Bottom Practice Dock */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-5xl flex-col items-center">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="mb-1 flex items-center gap-1 rounded-t-md border border-b-0 border-slate-700/80 bg-[rgba(10,14,22,0.88)] px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
        >
          {collapsed ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {collapsed ? 'Show Controls' : 'Hide Controls'}
        </button>

        {!collapsed && (
          <div className="w-full space-y-2.5 rounded-lg border border-slate-700/80 bg-[rgba(10,14,22,0.92)] px-4 py-3 shadow-2xl">
            {/* Row 1: Hero & Skin Variant */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Hero
                </span>
                {PRACTICE_HERO_SLOTS.map((heroId) => {
                  const active = snap.selectedHero === heroId;
                  return (
                    <button
                      key={heroId}
                      type="button"
                      onClick={() => onSelectHero(heroId, 'base')}
                      className={`rounded border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-slate-700 bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {getSlotDisplayName(heroId)}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Skin</span>
                <button
                  type="button"
                  onClick={() => onSelectHero(snap.selectedHero, 'base')}
                  className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    snap.practiceHeroVariant === 'base'
                      ? 'border-slate-300 bg-slate-700 text-white'
                      : 'border-slate-700 bg-slate-900/75 text-slate-300 hover:text-white'
                  }`}
                >
                  {getSlotVariantLabel(snap.selectedHero, 'base')}
                </button>
                <button
                  type="button"
                  disabled={!hasAltSkin}
                  onClick={() => onSelectHero(snap.selectedHero, 'alt')}
                  className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
                    snap.practiceHeroVariant === 'alt'
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900/75 text-slate-300 hover:text-white'
                  }`}
                >
                  {getSlotVariantLabel(snap.selectedHero, 'alt')}
                </button>
              </div>
            </div>

            {/* Row 2: Sparring Target */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-2.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Target
              </span>
              {TARGET_SLOTS.map((slotId) => {
                const active = snap.practiceTargetSlot === slotId;
                const isSpecial = SPECIAL_SLOTS.includes(slotId as SpecialBossId);
                return (
                  <button
                    key={slotId}
                    type="button"
                    onClick={() => onSelectTarget(slotId)}
                    className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? isSpecial
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-emerald-400 bg-emerald-500/20 text-white'
                        : 'border-slate-700 bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {getSlotDisplayName(slotId)}
                  </button>
                );
              })}
            </div>

            {/* Row 3: Quick Combo Test Actions & Keybind Hint */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onRunCombo}
                  className="font-display flex items-center gap-1.5 rounded bg-amber-500 px-4 py-1.5 text-xs font-bold tracking-wide text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  Run 3-Hit Combo
                </button>
                {canThrowWeapon && (
                  <button
                    type="button"
                    onClick={onTriggerThrow}
                    className="flex items-center gap-1.5 rounded border border-amber-400/80 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    {throwLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTriggerSpecial}
                  className="flex items-center gap-1.5 rounded border border-sky-400/80 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Test Special (Q)
                </button>
                <button
                  type="button"
                  onClick={onTriggerBossAttack}
                  className="flex items-center gap-1.5 rounded border border-emerald-400/80 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-100 transition-colors hover:bg-emerald-500/25 whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {targetName}: {bossLabels.attack}
                </button>
                <button
                  type="button"
                  onClick={onTriggerBossSpecial}
                  className="flex items-center gap-1.5 rounded border border-fuchsia-400/80 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-semibold text-fuchsia-100 transition-colors hover:bg-fuchsia-500/25 whitespace-nowrap"
                >
                  <Swords className="h-3.5 w-3.5" />
                  {bossLabels.special}
                </button>
                <button
                  type="button"
                  onClick={onResetCombo}
                  className="flex items-center gap-1.5 rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-400 hover:text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Combo
                </button>
              </div>

              <span className="text-[11px] text-slate-400">
                WASD move · Mouse aim · LMB 3-hit combo ·{' '}
                {canThrowWeapon ? 'Double-click LMB / RMB throw · ' : 'RMB secondary · '}
                {snap.practiceComboView ? 'Drag to orbit · ' : ''}Space dodge · Q special
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
