import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Images,
  Pause,
  Play,
  RotateCcw,
  Users,
} from 'lucide-react';
import { ArenaViewport } from './components/ArenaViewport';
import { ArenaGalleryModal } from './components/ArenaGalleryModal';
import {
  ARENAS,
  type ArenaId,
  type CameraPresetId,
  type HeroFormationId,
  type LightingMoodId,
} from './scene/presets';

export default function App() {
  const [arenaId, setArenaId] = useState<ArenaId>('siege');
  const [presetId, setPresetId] = useState<CameraPresetId>('establishing');
  const [moodId, setMoodId] = useState<LightingMoodId>('primary');
  const [formation, setFormation] = useState<HeroFormationId>('v-shape');
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [showHeroes, setShowHeroes] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [compareRef, setCompareRef] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const activeArena = ARENAS.find((a) => a.id === arenaId) || ARENAS[0];

  const handleUserOrbit = useCallback(() => {
    setAutoOrbit(false);
  }, []);

  const handleSelectArena = useCallback((id: ArenaId) => {
    setArenaId(id);
    setPresetId('establishing');
    setMoodId('primary');
    setAutoOrbit(false);
    setResetSignal((n) => n + 1);
  }, []);

  const handleSelectPreset = useCallback((id: CameraPresetId) => {
    setPresetId(id);
    setAutoOrbit(false);
    setResetSignal((n) => n + 1);
  }, []);

  const handleResetView = () => {
    setPresetId('establishing');
    setAutoOrbit(false);
    setResetSignal((n) => n + 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape' && galleryOpen) {
        setGalleryOpen(false);
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        setDockOpen((prev) => !prev);
        return;
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= activeArena.presets.length) {
        handleSelectPreset(activeArena.presets[num - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [galleryOpen, activeArena.presets, handleSelectPreset]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0d0f14] text-slate-100">
      {/* Unobstructed Full-Viewport 3D Arena Canvas */}
      <ArenaViewport
        arenaId={arenaId}
        presetId={presetId}
        moodId={moodId}
        formation={formation}
        autoOrbit={autoOrbit}
        showHeroes={showHeroes}
        resetSignal={resetSignal}
        onUserOrbit={handleUserOrbit}
      />

      {/* Clean Minimal Top Bar (solid rgba surfaces, zero backdrop blur over WebGL) */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 px-5 py-4 sm:px-7">
        <div className="pointer-events-auto flex items-baseline gap-2.5">
          <h1 className="font-display text-lg sm:text-xl font-semibold tracking-wide text-slate-50 whitespace-nowrap shrink-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
            Avengers Rush
          </h1>
          <span className="hidden sm:inline text-xs text-slate-300/90 whitespace-nowrap shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            {activeArena.stageTag}
          </span>
        </div>

        {/* Center Arena Quick Switcher */}
        <nav
          aria-label="Arena selector"
          className="pointer-events-auto hidden md:flex items-center gap-1 rounded-lg border border-white/15 bg-[#0c0e14]/88 p-1"
        >
          {ARENAS.map((a) => {
            const active = a.id === arenaId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => handleSelectArena(a.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  active ? 'text-slate-950' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                style={active ? { backgroundColor: a.accent } : undefined}
              >
                {a.shortLabel}
              </button>
            );
          })}
        </nav>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCompareRef((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              compareRef
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : 'border-white/15 bg-[#0c0e14]/85 text-slate-200 hover:bg-[#1a1f2b]'
            }`}
          >
            {compareRef ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>Reference</span>
          </button>

          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#141720]/90 px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-[#232938] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Images className="h-3.5 w-3.5" />
            <span>6 Stages</span>
          </button>
        </div>
      </header>

      {/* Compact Reference Plate thumbnail synced to active arena */}
      {compareRef && (
        <div
          className="pointer-events-auto fixed top-16 left-5 sm:left-7 z-20 w-56 sm:w-72 overflow-hidden rounded-lg border bg-[#0d0f14] shadow-2xl"
          style={{ borderColor: `${activeArena.accent}70` }}
        >
          <img
            src={activeArena.src}
            alt={`Cropped ${activeArena.title} reference plate`}
            className="block w-full aspect-[16/9] object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] text-slate-300 border-t border-white/10 tabular-nums">
            <span>
              {activeArena.slot} ({activeArena.dimensions})
            </span>
            <button
              type="button"
              onClick={() => setCompareRef(false)}
              className="font-medium hover:text-white"
              style={{ color: activeArena.accent }}
            >
              Hide
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center w-[min(960px,95vw)]">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/15 bg-[#0c0e14]/92 px-3.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
        </button>

        <div
          className={`pointer-events-auto w-full rounded-xl border border-white/15 bg-[#0c0e14]/92 px-3 py-2.5 shadow-2xl transition-transform duration-200 ease-out ${
            dockOpen ? 'translate-y-0 opacity-100' : 'translate-y-[125%] opacity-0 pointer-events-none'
          }`}
        >
          {/* Mobile Arena Switcher Row */}
          <div className="flex md:hidden items-center justify-center gap-1 overflow-x-auto pb-2 mb-2 border-b border-white/10">
            {ARENAS.map((a) => {
              const active = a.id === arenaId;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => handleSelectArena(a.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                    active ? 'text-slate-950' : 'bg-white/5 text-slate-300'
                  }`}
                  style={active ? { backgroundColor: a.accent } : undefined}
                >
                  {a.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Row 1: Camera Angles */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pb-2 border-b border-white/10">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0">
              <Camera className="h-3.5 w-3.5" />
              Angles
            </span>
            {activeArena.presets.map((p) => {
              const active = presetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    active
                      ? 'text-slate-950'
                      : 'bg-white/5 text-slate-200 hover:bg-white/12 hover:text-white'
                  }`}
                  style={active ? { backgroundColor: activeArena.accent } : undefined}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Row 2: Lighting Moods, Heroes & Orbit */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1">
              {activeArena.moods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMoodId(m.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                    moodId === m.id
                      ? 'bg-white/20 text-white'
                      : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowHeroes((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showHeroes
                    ? 'border-white/25 bg-white/15 text-white'
                    : 'border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>{showHeroes ? 'Heroes On' : 'Heroes Off'}</span>
              </button>

              {showHeroes && (
                <button
                  type="button"
                  onClick={() => setFormation((f) => (f === 'v-shape' ? 'lineup' : 'v-shape'))}
                  className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 font-medium text-slate-200 transition-colors hover:bg-white/12 whitespace-nowrap shrink-0"
                >
                  {formation === 'v-shape' ? 'V-Formation' : 'Lineup'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setAutoOrbit((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                  autoOrbit
                    ? 'border-white/35 bg-white/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/12'
                }`}
              >
                {autoOrbit ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>Orbit</span>
              </button>

              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset camera view"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/12 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal displaying all 4 cropped images with live 3D launch */}
      <ArenaGalleryModal
        open={galleryOpen}
        activeArenaId={arenaId}
        onSelectArena={handleSelectArena}
        onClose={() => setGalleryOpen(false)}
      />
    </div>
  );
}
