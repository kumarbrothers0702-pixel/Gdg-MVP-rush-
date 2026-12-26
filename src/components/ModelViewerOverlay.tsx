import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  HERO_SLOTS,
  SPECIAL_SLOTS,
  VILLAIN_SLOTS,
  getSlotCategory,
  getSlotDisplayName,
  getSlotVariantLabel,
  isHeroSlot,
  isSpecialSlot,
} from '../game/customModels';
import {
  CharacterCategory,
  CharacterSlotId,
  GameUISnapshot,
  HeroId,
  ModelVariant,
  SpecialBossId,
  SpecialEventId,
  StageId,
} from '../game/types';

interface ModelViewerOverlayProps {
  snap: GameUISnapshot;
  onTriggerUpload: () => void;
  onClose: () => void;
  onSelectSlot: (slotId: CharacterSlotId, variant?: ModelVariant) => void;
  onPlayHero: (heroId: HeroId) => void;
  onFightVillain: (stageId: StageId) => void;
  onStartSpecial: (eventId: SpecialEventId) => void;
  onOpenPractice: (heroId?: HeroId, targetSlot?: StageId | SpecialBossId) => void;
  onSelectClip: (index: number) => void;
  onTogglePlaying: () => void;
  onToggleAutoRotate: () => void;
  onResetView: () => void;
  onClearModel: () => void;
}

export function ModelViewerOverlay({
  snap,
  onTriggerUpload,
  onClose,
  onSelectSlot,
  onPlayHero,
  onFightVillain,
  onStartSpecial,
  onOpenPractice,
  onSelectClip,
  onTogglePlaying,
  onToggleAutoRotate,
  onResetView,
  onClearModel,
}: ModelViewerOverlayProps) {
  const [collapsed, setCollapsed] = useState(false);
  const info = snap.customModel;
  const activeSlot = snap.viewerTargetSlot;
  const activeVariant = snap.viewerTargetVariant;
  const activeCategory: CharacterCategory = getSlotCategory(activeSlot);
  const activeName = getSlotDisplayName(activeSlot);
  const activeVariantLabel = getSlotVariantLabel(activeSlot, activeVariant);

  const visibleSlots: CharacterSlotId[] =
    activeCategory === 'villains'
      ? VILLAIN_SLOTS
      : activeCategory === 'special'
        ? SPECIAL_SLOTS
        : HERO_SLOTS;

  const showVariantToggle =
    !isSpecialSlot(activeSlot) &&
    (activeSlot === 'thor' ||
      activeSlot === 'loki' ||
      activeSlot === 'ultron' ||
      activeSlot === 'thanos' ||
      snap.customAltSlots.includes(activeSlot));

  const folderHint =
    activeCategory === 'heroes'
      ? 'heroes'
      : activeCategory === 'special'
        ? 'special'
        : 'villains';
  const expectedFile =
    activeVariant === 'alt'
      ? `public/models/${folderHint}/${activeSlot}_alt.glb`
      : `public/models/${folderHint}/${activeSlot}.glb`;

  const handleSwitchCategory = (next: CharacterCategory) => {
    if (next === activeCategory) return;
    if (next === 'villains') onSelectSlot('loki', 'base');
    else if (next === 'special') onSelectSlot('gojira', 'base');
    else onSelectSlot('ironman', 'base');
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-5 md:p-6">
      {/* Top Bar: Character aesthetic title (Left) + Upload .glb Model button (Top-Right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-slate-700/80 bg-[rgba(10,14,22,0.84)] px-4 py-2">
          <span className="font-display text-sm font-bold tracking-wider text-white whitespace-nowrap">
            Character aesthetic
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-300 whitespace-nowrap">
            {activeName}
            {showVariantToggle ? ` · ${activeVariantLabel}` : ''}
            {info ? ` (${info.fileName})` : ' (default)'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onTriggerUpload}
            className="flex items-center gap-2 rounded-md bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload .glb Model
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-600/80 bg-[rgba(10,14,22,0.86)] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-400 hover:text-white whitespace-nowrap"
          >
            Back
          </button>
        </div>
      </div>

      {/* Loading or error notice */}
      {(snap.customModelLoading || snap.customModelError) && (
        <div className="pointer-events-auto mx-auto rounded-md border border-slate-600 bg-[rgba(10,14,22,0.92)] px-4 py-2 text-xs max-w-xl text-center">
          {snap.customModelLoading ? (
            <span className="text-amber-300">Loading .glb model for {activeName}…</span>
          ) : (
            <span className="text-rose-300">{snap.customModelError}</span>
          )}
        </div>
      )}

      {/* Unified Collapsible Bottom Studio Dock (Unobstructed Center Viewport) */}
      <div className="pointer-events-auto mx-auto flex flex-col items-center w-full max-w-5xl">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="mb-1 flex items-center gap-1 rounded-t-md border border-b-0 border-slate-700/80 bg-[rgba(10,14,22,0.88)] px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
        >
          {collapsed ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {collapsed ? 'Show Controls' : 'Hide Controls'}
        </button>

        {!collapsed && (
          <div className="w-full rounded-lg border border-slate-700/80 bg-[rgba(10,14,22,0.9)] px-4 py-3 shadow-2xl space-y-3">
            {/* Character aesthetic roster: Villains | Heroes | Special */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex items-center rounded border border-slate-700 bg-slate-900/90 p-0.5">
                <button
                  type="button"
                  onClick={() => handleSwitchCategory('villains')}
                  className={`rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeCategory === 'villains'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Villains
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchCategory('heroes')}
                  className={`rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeCategory === 'heroes'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Heroes
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchCategory('special')}
                  className={`rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeCategory === 'special'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Special
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {visibleSlots.map((slotId) => {
                  const selected = slotId === activeSlot;
                  const hasCustom = snap.customModelSlots.includes(slotId);
                  const hasAlt = snap.customAltSlots.includes(slotId);
                  const activeBorder =
                    activeCategory === 'villains'
                      ? 'border-emerald-400 bg-emerald-500/15 text-white'
                      : activeCategory === 'special'
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-amber-400 bg-amber-500/15 text-white';
                  return (
                    <button
                      key={slotId}
                      type="button"
                      onClick={() => onSelectSlot(slotId, 'base')}
                      className={`flex items-center gap-1.5 rounded border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        selected
                          ? activeBorder
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <span>{getSlotDisplayName(slotId)}</span>
                      {hasCustom && (
                        <span className="font-mono-num text-[10px] text-amber-300">
                          {hasAlt ? '2×' : 'GLB'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Alternate power-up skin switcher (mid-fight 50% HP surge skins) */}
            {showVariantToggle && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <span className="text-[11px] text-slate-400">
                  Skin variant (auto-transforms mid-fight at 50% HP)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectSlot(activeSlot, 'base')}
                    className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      activeVariant === 'base'
                        ? 'border-slate-300 bg-slate-700 text-white'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {getSlotVariantLabel(activeSlot, 'base')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSlot(activeSlot, 'alt')}
                    className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      activeVariant === 'alt'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {getSlotVariantLabel(activeSlot, 'alt')}
                    {snap.customAltSlots.includes(activeSlot) ? '' : ' (add)'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Metadata & drop hint */}
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-200 font-medium">
                  <span className="truncate max-w-[230px]">
                    {info ? info.fileName : `Drop a .glb for ${activeName} (${activeVariantLabel})`}
                  </span>
                  {info && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {info.meshCount} meshes
                      </span>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {info.triangleCount.toLocaleString()} tris
                      </span>
                    </>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Drag to orbit · Scroll to zoom · Right-drag to pan
                  {info
                    ? ` · Active for ${activeName}`
                    : ` · Save to ${expectedFile} to make permanent`}
                </div>
              </div>

              {/* Animation & Camera Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {info && info.animations.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={info.activeClipIndex}
                      onChange={(e) => onSelectClip(Number(e.target.value))}
                      aria-label="Animation clip"
                      className="rounded border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none max-w-[160px]"
                    >
                      {info.animations.map((name, i) => (
                        <option key={`${name}-${i}`} value={i}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={onTogglePlaying}
                      aria-label={info.animationPlaying ? 'Pause animation' : 'Play animation'}
                      className="flex h-8 w-8 items-center justify-center rounded border border-slate-600 bg-slate-800 text-slate-200 hover:border-slate-400 hover:text-white"
                    >
                      {info.animationPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    snap.viewerAutoRotate
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-600 bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  Auto-Rotate
                </button>

                <button
                  type="button"
                  onClick={onResetView}
                  className="flex items-center gap-1.5 rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-400 hover:text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset View
                </button>

                {info && (
                  <button
                    type="button"
                    onClick={onClearModel}
                    aria-label={`Remove uploaded GLB model for ${activeName}`}
                    className="flex items-center gap-1 rounded border border-rose-700/70 bg-rose-950/50 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:border-rose-500 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Reset Model
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    isHeroSlot(activeSlot)
                      ? onOpenPractice(activeSlot)
                      : onOpenPractice('thor', activeSlot)
                  }
                  className="rounded border border-amber-400/70 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
                >
                  Practice
                </button>

                {isHeroSlot(activeSlot) ? (
                  <button
                    type="button"
                    onClick={() => onPlayHero(activeSlot)}
                    className="font-display rounded bg-amber-500 px-4 py-1.5 text-xs font-bold tracking-wide text-slate-950 hover:bg-amber-400 whitespace-nowrap"
                  >
                    Play as {activeName}
                  </button>
                ) : activeSlot === 'gojira' ? (
                  <button
                    type="button"
                    onClick={() => onStartSpecial('gojira')}
                    className="font-display rounded bg-sky-400 px-4 py-1.5 text-xs font-bold tracking-wide text-slate-950 hover:bg-sky-300 whitespace-nowrap"
                  >
                    Thor vs. Godzilla
                  </button>
                ) : isSpecialSlot(activeSlot) ? (
                  <button
                    type="button"
                    onClick={() => onStartSpecial('ragnarok')}
                    className="font-display rounded bg-orange-500 px-4 py-1.5 text-xs font-bold tracking-wide text-slate-950 hover:bg-orange-400 whitespace-nowrap"
                  >
                    Play Ragnarok
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onFightVillain(activeSlot)}
                    className="font-display rounded bg-emerald-500 px-4 py-1.5 text-xs font-bold tracking-wide text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                  >
                    Fight {activeName}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
