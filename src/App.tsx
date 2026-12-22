import { useEffect, useRef, useState } from 'react';
import { DevInspector } from './components/DevInspector';
import { EndScreen } from './components/EndScreen';
import { GameHUD } from './components/GameHUD';
import { TitleAndSelect } from './components/TitleAndSelect';
import { AvengersRushEngine } from './game/engine';
import { GameConfig, GameUISnapshot, GraphicsQuality, HeroId, StageId } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AvengersRushEngine | null>(null);
  const [snap, setSnap] = useState<GameUISnapshot | null>(null);
  const [devOpen, setDevOpen] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new AvengersRushEngine(mountRef.current, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;

    const handleDevShortcut = (e: KeyboardEvent) => {
      if (e.code === 'Backquote') {
        e.preventDefault();
        setDevOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleDevShortcut);

    return () => {
      window.removeEventListener('keydown', handleDevShortcut);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectHero = (id: HeroId) => engineRef.current?.selectHero(id);
  const handleStart = (id: HeroId) => engineRef.current?.startMatch(id);
  const handleOpenSelect = () => engineRef.current?.openHeroSelect();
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

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b0e14]">
      {/* Isolated WebGL canvas container — never torn down by HUD re-renders */}
      <div ref={mountRef} className="h-full w-full" />

      {snap && (snap.phase === 'title' || snap.phase === 'select') && (
        <TitleAndSelect
          mode={snap.phase}
          selectedHero={snap.selectedHero}
          muted={snap.muted}
          graphicsQuality={snap.graphicsQuality}
          onOpenSelect={handleOpenSelect}
          onSelectHero={handleSelectHero}
          onStart={handleStart}
          onToggleMute={handleToggleMute}
          onQualityChange={handleQualityChange}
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
