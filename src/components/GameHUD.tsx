import { Pause, Play, RotateCcw, Shield, Volume2, VolumeX } from 'lucide-react';
import { GameUISnapshot } from '../game/types';

interface GameHUDProps {
  snap: GameUISnapshot;
  onPauseToggle: () => void;
  onRestart: () => void;
  onChangeHero: () => void;
  onToggleMute: () => void;
  onTouchAction: (action: 'primary' | 'secondary' | 'dodge' | 'special' | 'coop') => void;
  onSkipIntro?: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function GameHUD({
  snap,
  onPauseToggle,
  onRestart,
  onChangeHero,
  onToggleMute,
  onTouchAction,
  onSkipIntro,
}: GameHUDProps) {
  const playerHpPct = Math.max(0, Math.min(100, (snap.playerHp / Math.max(1, snap.playerMaxHp)) * 100));
  const resPct = Math.max(0, Math.min(100, (snap.playerResource / Math.max(1, snap.playerMaxResource)) * 100));
  const bossHpPct = Math.max(0, Math.min(100, (snap.bossHp / Math.max(1, snap.bossMaxHp)) * 100));
  const shieldPct =
    snap.bossShieldMaxHp > 0
      ? Math.max(0, Math.min(100, (snap.bossShieldHp / snap.bossShieldMaxHp) * 100))
      : 0;
  const compPct =
    snap.companionMaxHp > 0
      ? Math.max(0, Math.min(100, (snap.companionHp / snap.companionMaxHp) * 100))
      : 0;

  const urgentTime = snap.matchRemaining <= 45;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 md:p-5">
      {/* Top Row: Player / Boss / Match Timer */}
      <div className="flex items-start justify-between gap-4">
        {/* Player Status */}
        <div className="w-56 md:w-64 rounded-md border border-slate-700/80 bg-[rgba(10,14,22,0.84)] px-3.5 py-2.5">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span className="font-display text-sm font-bold text-white truncate">{snap.heroName}</span>
            <span className="font-mono-num text-xs text-slate-200">
              {snap.playerHp}/{snap.playerMaxHp}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className="h-full transition-[width] duration-100"
              style={{
                width: `${playerHpPct}%`,
                backgroundColor: playerHpPct > 35 ? '#22c55e' : '#ef4444',
              }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300">
            <span>{snap.playerResourceName}</span>
            <span className="font-mono-num">{snap.playerResource}%</span>
          </div>
          <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className="h-full bg-sky-400 transition-[width] duration-100"
              style={{ width: `${resPct}%` }}
            />
          </div>

          {snap.playerBlocking && (
            <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-sky-300">
              <Shield className="h-3 w-3" /> Guard Active
            </div>
          )}
        </div>

        {/* Boss Bar (Center Top) */}
        <div className="flex-1 max-w-md mx-auto">
          <div className="rounded-md border border-slate-700/80 bg-[rgba(10,14,22,0.86)] px-4 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-display text-sm md:text-base font-bold text-white truncate">
                  {snap.bossName}
                </span>
                <span className="hidden sm:inline text-xs text-slate-400 truncate">
                  {snap.bossTitle}
                </span>
              </div>
              <span className="font-mono-num text-xs text-slate-200 shrink-0">
                {snap.bossHp}/{snap.bossMaxHp}
              </span>
            </div>

            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-sm bg-slate-800">
              <div
                className="h-full transition-[width] duration-100"
                style={{
                  width: `${bossHpPct}%`,
                  backgroundColor: snap.bossAccentHex,
                }}
              />
            </div>

            {/* Ultron Barrier / Doom Multiverse Armor / Adaptive Status */}
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-300">
              <span className="truncate">
                {snap.stage === 'doom'
                  ? snap.resonanceActive
                    ? `Dual Resonance Open (${snap.resonanceRemaining.toFixed(1)}s)`
                    : snap.bossShieldActive
                      ? `Multiverse Armor Locked · Strikes ${snap.resonanceCount}/2`
                      : `Armor Cracked · Strikes ${snap.resonanceCount}/2`
                  : snap.stage === 'ultron' && snap.bossShieldActive
                    ? `Kinetic Barrier ${Math.round(shieldPct)}%`
                    : snap.minionsRemaining > 0
                      ? `${snap.minionsRemaining} minion(s) active`
                      : `Stage ${snap.stageIndex + 1}/4`}
              </span>
              {snap.stage === 'doom' && snap.doomAdaptation !== 'none' && (
                <span className="text-amber-300 font-medium shrink-0">
                  Adapted: {snap.doomAdaptationLabel}
                </span>
              )}
            </div>
          </div>

          {/* Transient tactical banner */}
          {snap.bannerText && (
            <div
              className={`mt-2 text-center rounded-md border px-3 py-1.5 text-xs font-medium ${
                snap.bannerTone === 'coop'
                  ? 'border-amber-400/70 bg-[rgba(40,30,8,0.88)] text-amber-200'
                  : snap.bannerTone === 'warn'
                    ? 'border-rose-400/70 bg-[rgba(42,14,18,0.88)] text-rose-200'
                    : 'border-slate-600/70 bg-[rgba(12,17,26,0.86)] text-slate-100'
              }`}
            >
              {snap.bannerText}
            </div>
          )}
        </div>

        {/* Match Clock & Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-slate-700/80 bg-[rgba(10,14,22,0.86)] px-3 py-2">
            <div className="text-right pr-2 border-r border-slate-700/80">
              <div
                className={`font-mono-num text-base font-semibold leading-none ${
                  urgentTime ? 'text-rose-400' : 'text-white'
                }`}
              >
                {formatClock(snap.matchRemaining)}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Encounter {snap.stageIndex + 1}/4
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onPauseToggle}
              aria-label={snap.phase === 'paused' ? 'Resume game' : 'Pause game'}
              className="flex h-8 w-8 items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {snap.phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>

          {/* Autonomous AI Companion card — strictly rendered ONLY on Doctor Doom */}
          {snap.companionActive && (
            <div className="w-56 rounded-md border border-sky-500/60 bg-[rgba(8,18,30,0.88)] px-3 py-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-xs font-bold text-sky-200 truncate">
                  Ally: {snap.companionName}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-sky-300">
                  {snap.companionDowned ? 'Rebooting' : snap.companionDecision}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-slate-800">
                <div
                  className="h-full bg-sky-400 transition-[width] duration-100"
                  style={{ width: `${snap.companionDowned ? snap.companionReviveProgress * 100 : compPct}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-slate-300 leading-snug truncate">
                {snap.companionDowned
                  ? 'Stand nearby to speed ally reboot'
                  : snap.companionSignal}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3-Second Villain Defeated Transition Page */}
      {snap.phase === 'defeated' && (
        <div className="pointer-events-auto mx-auto my-auto w-full max-w-md rounded-xl border border-emerald-500/60 bg-[rgba(8,12,20,0.92)] px-8 py-6 text-center shadow-2xl">
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
            Stage {snap.stageIndex + 1} Cleared
          </div>
          <h2 className="font-display mt-2 text-3xl md:text-4xl font-bold uppercase tracking-wide text-white">
            {snap.bossName} Defeated
          </h2>
          <p className="mt-2 text-xs text-slate-300">
            {snap.stageIndex < 3
              ? 'Preparing next encounter...'
              : 'All four villains vanquished!'}
          </p>
          <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-emerald-400 transition-[width] duration-75"
              style={{ width: `${Math.min(100, snap.defeatedProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Split Villain Intro Slide: Text Build-up (Left) + Slider Portrait (Right) */}
      {(snap.phase === 'intro' || snap.phase === 'fracture') && (() => {
        const p = snap.introProgress;
        const headerOpacity = Math.min(1, Math.max(0, (p - 0.05) / 0.16));
        const descWords = snap.introDescription ? snap.introDescription.split(' ') : [];
        const descProgress = Math.min(1, Math.max(0, (p - 0.22) / 0.45));
        const visibleWordCount = Math.ceil(descWords.length * descProgress);
        const taglineOpacity = Math.min(1, Math.max(0, (p - 0.65) / 0.18));
        const hintOpacity = Math.min(1, Math.max(0, (p - 0.78) / 0.16));
        const imgSlide = Math.min(1, Math.max(0, (p - 0.04) / 0.28));
        const imgTranslateX = (1 - imgSlide) * 64;

        return (
          <div className="pointer-events-auto mx-auto my-auto w-full max-w-4xl overflow-hidden rounded-xl border border-slate-700/80 bg-[rgba(8,12,20,0.93)] shadow-2xl">
            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              {/* Left: Progressive Villain Text Build-Up */}
              <div className="md:col-span-7 flex flex-col justify-between p-6 md:p-8">
                <div>
                  <div
                    className="flex items-center gap-2.5 transition-opacity duration-200"
                    style={{ opacity: headerOpacity }}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: snap.bossAccentHex }}
                    />
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-400">
                      {snap.phase === 'fracture'
                        ? 'Multiverse Fracture · Final Boss'
                        : `Encounter ${snap.stageIndex + 1} of 4`}
                    </span>
                  </div>

                  <h2
                    className="font-display mt-3 text-2xl md:text-3xl font-bold tracking-wide text-white"
                    style={{
                      opacity: headerOpacity,
                      transform: `translateY(${(1 - headerOpacity) * 10}px)`,
                    }}
                  >
                    {snap.introTitle}
                  </h2>

                  <p
                    className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400"
                    style={{ opacity: headerOpacity }}
                  >
                    {snap.introSubtitle}
                  </p>

                  {/* Word-by-word build-up of villain description */}
                  <p className="mt-4 min-h-[4.5rem] text-sm md:text-base leading-relaxed text-slate-200">
                    {descWords.slice(0, visibleWordCount).join(' ')}
                    {descProgress > 0 && descProgress < 1 && (
                      <span className="ml-1 inline-block h-4 w-0.5 animate-pulse bg-amber-400 align-middle" />
                    )}
                  </p>

                  {snap.introTagline && (
                    <div
                      className="mt-4 border-l-2 pl-3.5 text-base md:text-lg font-semibold italic text-amber-300"
                      style={{
                        opacity: taglineOpacity,
                        borderColor: snap.bossAccentHex,
                        transform: `translateX(${(1 - taglineOpacity) * -12}px)`,
                      }}
                    >
                      “{snap.introTagline}”
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-800/90 pt-4">
                  <p className="text-xs text-slate-400" style={{ opacity: hintOpacity }}>
                    {snap.introHint}
                  </p>
                  {onSkipIntro && (
                    <button
                      type="button"
                      onClick={onSkipIntro}
                      className="shrink-0 rounded-md border border-slate-600/80 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-white"
                    >
                      Fight Now
                    </button>
                  )}
                </div>
              </div>

              {/* Right: Slider Villain Portrait */}
              {snap.introImageUrl ? (
                <div className="md:col-span-5 relative min-h-[240px] md:min-h-[340px] overflow-hidden bg-slate-950">
                  <img
                    src={snap.introImageUrl}
                    alt={snap.bossName}
                    className="h-full w-full object-cover object-top"
                    style={{
                      opacity: imgSlide,
                      transform: `translateX(${imgTranslateX}px) scale(${1.02 + p * 0.05})`,
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(8,12,20,0.95) 0%, rgba(8,12,20,0.25) 35%, rgba(8,12,20,0.05) 100%)',
                    }}
                  />
                </div>
              ) : (
                <div className="md:col-span-5 flex items-center justify-center bg-slate-900/80 p-6 text-center">
                  <span className="font-display text-2xl font-bold text-slate-200">
                    {snap.bossName}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Pause modal */}
      {snap.phase === 'paused' && (
        <div className="pointer-events-auto mx-auto my-auto w-full max-w-xs rounded-lg border border-slate-700 bg-[rgba(10,14,22,0.95)] p-6 text-center shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
          <p className="text-xs text-slate-400 mt-1">
            Encounter {snap.stageIndex + 1}/4 · {formatClock(snap.matchRemaining)} left
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onPauseToggle}
              className="font-display rounded-md bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Resume Match
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 rounded-md border border-slate-600 bg-slate-800/80 py-2.5 text-sm font-semibold text-slate-100 hover:border-slate-400"
            >
              <RotateCcw className="h-4 w-4" /> Restart Match
            </button>
            <button
              type="button"
              onClick={onChangeHero}
              className="rounded-md py-2 text-xs font-medium text-slate-300 hover:text-white"
            >
              Change Hero
            </button>
          </div>
        </div>
      )}

      {/* Bottom Dock: Brief tutorial + Ability Cooldowns + Doom Resonance indicator */}
      <div className="flex flex-col items-center gap-2">
        {snap.tutorialVisible && (
          <div className="rounded-md border border-slate-700/70 bg-[rgba(10,14,22,0.86)] px-3.5 py-1.5 text-xs text-slate-100">
            {snap.tutorialText}
          </div>
        )}

        {snap.stage === 'doom' && snap.resonancePrompt && snap.phase === 'playing' && (
          <div
            className={`rounded-md border px-3.5 py-1 text-xs font-medium ${
              snap.resonanceActive
                ? 'border-amber-400 bg-[rgba(48,36,8,0.92)] text-amber-200'
                : 'border-emerald-500/70 bg-[rgba(8,28,20,0.88)] text-emerald-200'
            }`}
          >
            {snap.resonancePrompt}
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[rgba(10,14,22,0.88)] p-1.5">
          {snap.abilities.map((ab, idx) => {
            const actionMap = ['primary', 'secondary', 'dodge', 'special', 'coop'] as const;
            const keyLabel =
              ab.key === 'RMB'
                ? 'RMB / 1'
                : ab.key === 'Q'
                  ? 'Q / 3'
                  : ab.key === 'E'
                    ? 'E / 4'
                    : ab.key === 'LMB'
                      ? 'LMB / 2'
                      : ab.key;
            const highlightCoop = snap.stage === 'doom' && ab.key === 'E' && snap.resonanceActive;
            return (
              <button
                key={ab.key}
                type="button"
                onClick={() => onTouchAction(actionMap[idx])}
                className={`relative flex flex-col items-center justify-center rounded-md border px-3 py-1.5 min-w-[74px] sm:min-w-[92px] transition-colors ${
                  highlightCoop
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : ab.ready && ab.affordable
                      ? 'border-slate-600/80 bg-slate-800/80 text-white hover:border-slate-400'
                      : 'border-slate-800 bg-slate-950/80 text-slate-500'
                }`}
              >
                <span className="font-mono-num text-[10px] font-semibold text-amber-400 leading-none">
                  {keyLabel}
                </span>
                <span className="mt-1 text-[11px] font-medium truncate max-w-[84px]">
                  {ab.name}
                </span>
                {!ab.ready && (
                  <span className="font-mono-num text-[10px] text-slate-300 mt-0.5 leading-none">
                    {ab.remaining.toFixed(1)}s
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
