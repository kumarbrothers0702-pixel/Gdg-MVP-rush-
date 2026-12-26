import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { DevInspector } from './components/DevInspector';
import { EndScreen } from './components/EndScreen';
import { GameHUD } from './components/GameHUD';
import { ModelViewerOverlay } from './components/ModelViewerOverlay';
import { PracticeOverlay } from './components/PracticeOverlay';
import { TitleAndSelect } from './components/TitleAndSelect';
import { getSlotDisplayName } from './game/customModels';
import { AvengersRushEngine } from './game/engine';
import {
  CharacterSlotId,
  GameConfig,
  GameUISnapshot,
  GraphicsQuality,
  HeroId,
  ModelVariant,
  SpecialBossId,
  SpecialEventId,
  StageId,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AvengersRushEngine | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [snap, setSnap] = useState<GameUISnapshot | null>(null);
  const [devOpen, setDevOpen] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    let engine: AvengersRushEngine | null = null;
    try {
      engine = new AvengersRushEngine(mountRef.current, (nextSnap) => {
        setSnap(nextSnap);
      });
      engineRef.current = engine;
      setInitError(null);
    } catch (err) {
      setInitError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL engine.');
      return;
    }

    const handleDevShortcut = (e: KeyboardEvent) => {
      if (e.code === 'Backquote') {
        e.preventDefault();
        setDevOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleDevShortcut);

    return () => {
      window.removeEventListener('keydown', handleDevShortcut);
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectHero = (id: HeroId) => engineRef.current?.selectHero(id);
  const handleStart = (id: HeroId) => engineRef.current?.startMatch(id);
  const handleOpenSelect = () => engineRef.current?.openHeroSelect();
  const handleBackToTitle = () => engineRef.current?.returnToTitle();
  const handleOpenViewer = () => engineRef.current?.openModelViewer('ironman');
  const handleCloseViewer = () => engineRef.current?.closeModelViewer();
  const handleOpenPractice = (heroId?: HeroId, targetSlot?: StageId | SpecialBossId) =>
    engineRef.current?.openPractice(heroId, targetSlot);
  const handleChangeHero = () => engineRef.current?.returnToSelect();
  const handleRestart = () => engineRef.current?.restartMatch();
  const handleToggleMute = () => {
    if (engineRef.current && snap) engineRef.current.setMuted(!snap.muted);
  };
  const handlePauseToggle = () => {
    if (!engineRef.current || !snap) return;
    engineRef.current.setPaused(snap.phase !== 'paused');
  };
  const handleQualityChange = (q: GraphicsQuality) => engineRef.current?.setGraphicsQuality(q);
  const handleUpdateConfig = (patch: Partial<GameConfig>) => engineRef.current?.updateConfig(patch);
  const handleJumpStage = (stage: StageId) => engineRef.current?.jumpToStage(stage);
  const handleTouchAction = (action: 'primary' | 'secondary' | 'dodge' | 'special' | 'coop') => {
    engineRef.current?.triggerTouchAction(action);
  };

  const handleSelectSlot = (slotId: CharacterSlotId, variant: ModelVariant = 'base') =>
    engineRef.current?.selectViewerSlot(slotId, variant);
  const handleStartSpecial = (eventId: SpecialEventId) =>
    engineRef.current?.startSpecialEvent(eventId);

  const getActiveUploadSlot = (): CharacterSlotId =>
    snap?.phase === 'viewer' ? snap.viewerTargetSlot : 'ironman';
  const getActiveUploadVariant = (): ModelVariant =>
    snap?.phase === 'viewer' ? snap.viewerTargetVariant : 'base';

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      engineRef.current?.loadCustomGLBFile(file, getActiveUploadSlot(), getActiveUploadVariant());
    }
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!draggingFile) setDraggingFile(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) {
      setDraggingFile(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      engineRef.current?.loadCustomGLBFile(file, getActiveUploadSlot(), getActiveUploadVariant());
    }
  };

  const activeDropName = getSlotDisplayName(getActiveUploadSlot());

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#0b0e14]"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden local .glb file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Isolated WebGL canvas container — never torn down by HUD re-renders */}
      <div ref={mountRef} className="h-full w-full" />

      {initError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0b0e14] p-6">
          <div className="max-w-md rounded-lg border border-slate-700 bg-[rgba(15,20,30,0.95)] p-6 text-center shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-white">Avengers Rush</h1>
            <p className="mt-2 text-sm text-slate-300">{initError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-md bg-amber-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* Drag & drop overlay for active Character aesthetic hero/villain .glb */}
      {draggingFile && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center border-4 border-dashed border-amber-400 bg-[rgba(10,14,22,0.78)]">
          <div className="flex flex-col items-center gap-2 text-center">
            <Upload className="h-10 w-10 text-amber-400" />
            <div className="font-display text-2xl font-bold text-white">
              Drop .glb Model for {activeDropName}
            </div>
            <p className="text-sm text-slate-300">
              Loads via GLTFLoader, centers on screen, plays embedded animations & equips {activeDropName}
            </p>
          </div>
        </div>
      )}

      {snap && (snap.phase === 'title' || snap.phase === 'select') && (
        <TitleAndSelect
          mode={snap.phase}
          selectedHero={snap.selectedHero}
          muted={snap.muted}
          graphicsQuality={snap.graphicsQuality}
          customModelSlots={snap.customModelSlots}
          onOpenSelect={handleOpenSelect}
          onBackToTitle={handleBackToTitle}
          onOpenViewer={handleOpenViewer}
          onOpenPractice={() => handleOpenPractice(snap.selectedHero)}
          onTriggerUpload={triggerUpload}
          onSelectHero={handleSelectHero}
          onStart={handleStart}
          onToggleMute={handleToggleMute}
          onQualityChange={handleQualityChange}
        />
      )}

      {snap && snap.phase === 'viewer' && (
        <ModelViewerOverlay
          snap={snap}
          onTriggerUpload={triggerUpload}
          onClose={handleCloseViewer}
          onSelectSlot={handleSelectSlot}
          onPlayHero={handleStart}
          onFightVillain={handleJumpStage}
          onStartSpecial={handleStartSpecial}
          onOpenPractice={handleOpenPractice}
          onSelectClip={(idx) => engineRef.current?.setViewerClip(idx)}
          onTogglePlaying={() =>
            engineRef.current?.setViewerPlaying(!(snap.customModel?.animationPlaying ?? true))
          }
          onToggleAutoRotate={() =>
            engineRef.current?.setViewerAutoRotate(!snap.viewerAutoRotate)
          }
          onResetView={() => engineRef.current?.resetViewerCamera()}
          onClearModel={() =>
            engineRef.current?.clearCustomGLB(snap.viewerTargetSlot, snap.viewerTargetVariant)
          }
        />
      )}

      {snap && snap.phase === 'practice' && (
        <PracticeOverlay
          snap={snap}
          onSelectHero={(heroId, variant) => engineRef.current?.setPracticeHero(heroId, variant)}
          onSelectTarget={(targetSlot) => engineRef.current?.setPracticeTarget(targetSlot)}
          onToggleAutoSpar={() =>
            engineRef.current?.setPracticeAutoSpar(!snap.practiceAutoSpar)
          }
          onToggleComboView={() =>
            engineRef.current?.setPracticeComboView(!snap.practiceComboView)
          }
          onRunCombo={() => engineRef.current?.runPracticeCombo()}
          onTriggerThrow={() => engineRef.current?.triggerPracticeThrow()}
          onTriggerSpecial={() => engineRef.current?.triggerPracticeSpecial()}
          onTriggerBossAttack={() => engineRef.current?.triggerPracticeBossAttack(false)}
          onTriggerBossSpecial={() => engineRef.current?.triggerPracticeBossAttack(true)}
          onResetCombo={() => engineRef.current?.resetPracticeCombo()}
          onBack={handleBackToTitle}
        />
      )}

      {snap &&
        (snap.phase === 'playing' ||
          snap.phase === 'intro' ||
          snap.phase === 'fracture' ||
          snap.phase === 'paused') && (
          <GameHUD
            snap={snap}
            onPauseToggle={handlePauseToggle}
            onRestart={handleRestart}
            onChangeHero={handleChangeHero}
            onToggleMute={handleToggleMute}
            onTouchAction={handleTouchAction}
          />
        )}

      {snap && (snap.phase === 'victory' || snap.phase === 'defeat') && snap.summary && (
        <EndScreen
          summary={snap.summary}
          onReplay={handleRestart}
          onChangeHero={handleChangeHero}
        />
      )}

      {snap && (
        <DevInspector
          snap={snap}
          open={devOpen}
          onToggle={() => setDevOpen((prev) => !prev)}
          onUpdateConfig={handleUpdateConfig}
          onJumpStage={handleJumpStage}
        />
      )}
    </div>
  );
}
