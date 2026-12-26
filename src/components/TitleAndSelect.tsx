import { Box, Upload, Volume2, VolumeX } from 'lucide-react';
import { HERO_LIST, HEROES } from '../game/heroes';
import { GraphicsQuality, HeroId } from '../game/types';

interface TitleAndSelectProps {
  mode: 'title' | 'select';
  selectedHero: HeroId;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  customModelSlots: string[];
  onOpenSelect: () => void;
  onBackToTitle: () => void;
  onOpenViewer: () => void;
  onOpenPractice: () => void;
  onTriggerUpload: () => void;
  onSelectHero: (id: HeroId) => void;
  onStart: (id: HeroId) => void;
  onToggleMute: () => void;
  onQualityChange: (q: GraphicsQuality) => void;
}

export function TitleAndSelect({
  mode,
  selectedHero,
  muted,
  graphicsQuality,
  customModelSlots,
  onOpenSelect,
  onBackToTitle,
  onOpenViewer,
  onOpenPractice,
  onTriggerUpload,
  onSelectHero,
  onStart,
  onToggleMute,
  onQualityChange,
}: TitleAndSelectProps) {
  const hero = HEROES[selectedHero];

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-6 md:p-8">
      {/* Top minimal chrome */}
      <div className="flex items-center justify-between">
        <div className="pointer-events-auto flex items-center gap-3">
          <span className="font-display text-lg font-bold tracking-wider text-slate-100 whitespace-nowrap">
            Avengers Rush
          </span>
          <span className="text-slate-500" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-300 whitespace-nowrap">
            4:45 Boss Rush
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenViewer}
            className="flex items-center gap-1.5 rounded-md border border-slate-600/80 bg-[rgba(11,15,23,0.86)] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-400 hover:text-white whitespace-nowrap"
          >
            <Box className="h-3.5 w-3.5" />
            Character aesthetic
          </button>
          <button
            type="button"
            onClick={onTriggerUpload}
            className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload .glb Model
          </button>
          <div className="hidden sm:flex items-center rounded-md border border-slate-700/80 bg-[rgba(11,15,23,0.82)] p-0.5">
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onQualityChange(q)}
                className={`px-2.5 py-1 text-xs font-medium capitalize transition-colors rounded ${
                  graphicsQuality === q
                    ? 'bg-slate-200 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700/80 bg-[rgba(11,15,23,0.82)] text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Center clear so 3D heroes breathe! */}
      {mode === 'title' ? (
        <div className="pointer-events-auto mt-auto flex flex-col items-center text-center pb-4">
          <p className="mb-2 text-xs font-medium tracking-[0.22em] text-amber-400">
            Multiverse Fracture Prototype
          </p>
          <h1
            className="font-display text-5xl md:text-6xl font-bold tracking-tight text-white leading-none mb-3"
            style={{ textWrap: 'balance', textShadow: '0 6px 28px rgba(0,0,0,0.65)' }}
          >
            Avengers Rush
          </h1>
          <p className="max-w-lg text-sm md:text-base text-slate-200/90 mb-6" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.7)' }}>
            Fight Loki, Ultron, and Thanos solo. When Doctor Doom tears open the rift, an autonomous AI ally arrives for Dual Resonance combat.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenSelect}
              className="font-display rounded-md bg-amber-500 px-8 py-3 text-sm font-bold tracking-wide text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
            >
              Select Hero
            </button>
            <button
              type="button"
              onClick={() => onStart(selectedHero)}
              className="rounded-md border border-slate-500/80 bg-[rgba(15,23,42,0.82)] px-6 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-300 hover:text-white whitespace-nowrap"
            >
              Quick Play ({hero.name})
            </button>
            <button
              type="button"
              onClick={onOpenPractice}
              className="rounded-md border border-amber-400/75 bg-[rgba(15,23,42,0.84)] px-6 py-3 text-sm font-semibold text-amber-200 transition-colors hover:border-amber-300 hover:text-white whitespace-nowrap"
            >
              Practice
            </button>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            WASD move · Mouse aim · LMB attack · RMB secondary · Space dodge · Q special · E resonance
          </p>
        </div>
      ) : (
        /* Hero selection consolidated cleanly along the bottom dock */
        <div className="pointer-events-auto mx-auto w-full max-w-5xl">
          <div className="rounded-lg border border-slate-700/80 bg-[rgba(10,14,22,0.9)] p-4 shadow-2xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Hero switcher */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {HERO_LIST.map((id) => {
                  const h = HEROES[id];
                  const active = id === selectedHero;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectHero(id)}
                      className={`text-left rounded-md border px-4 py-2.5 transition-colors min-w-[148px] ${
                        active
                          ? 'border-amber-400 bg-slate-800/95 text-white'
                          : 'border-slate-700/80 bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <div className="font-display text-sm font-bold leading-tight">{h.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5 truncate max-w-[140px]">
                        {customModelSlots.includes(id) ? 'Custom GLB equipped' : h.archetype}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected hero mechanics & Start */}
              <div className="flex flex-1 flex-col gap-2 lg:pl-4 lg:border-l lg:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {hero.name}{' '}
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>{' '}
                      <span className="text-xs font-normal text-slate-300">
                        {hero.maxHp} HP / {hero.resourceName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">{hero.summary}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={onBackToTitle}
                      className="rounded-md border border-slate-600/80 bg-slate-900/85 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-400 hover:text-white whitespace-nowrap"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => onStart(selectedHero)}
                      className="font-display rounded-md bg-amber-500 px-6 py-2.5 text-sm font-bold tracking-wide text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                    >
                      Start Match
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px] text-slate-300">
                  {Object.values(hero.abilities).map((ab) => (
                    <div key={ab.key} className="truncate">
                      <span className="font-mono-num font-semibold text-amber-400">{ab.key}</span>{' '}
                      <span className="text-slate-200">{ab.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
