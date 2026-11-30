/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { TitleModal } from './components/TitleModal';
import { SinkPatrolEngine } from './game/engine';
import { CameraPreset, GameMode, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'shift',
  timeRemaining: 90,
  elapsed: 0,
  floodLevel: 0,
  score: 0,
  bestScore: 0,
  savesCount: 0,
  puddlesWiped: 0,
  snacksTossed: 0,
  mischiefLevel: 1,
  vivianState: 'playing_rug',
  vivianThought: 'Playing innocently...',
  vivianInSight: false,
  austonCarrying: false,
  austonCarryTimer: 0,
  austonCarryingStool: false,
  austonAtComputer: false,
  computerTaskProgress: 0,
  computerBonusScore: 0,
  computerTasksCompleted: 0,
  faucetRunning: false,
  snackCooldown: 0,
  dashCooldown: 0,
  contextAction: 'none',
  contextLabel: '',
  calloutText: '',
  calloutId: 0,
  puddleCount: 0,
  vivianScreenPos: { x: 50, y: 50, visible: false },
  sinkScreenPos: { x: 50, y: 20, visible: false },
  rugScreenPos: { x: 75, y: 70, visible: false },
  computerScreenPos: { x: 18, y: 72, visible: false },
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SinkPatrolEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedMode, setSelectedMode] = useState<GameMode>('shift');
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('kitchen');
  const [webglLost, setWebglLost] = useState(false);
  const [isTouchMode, setIsTouchMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 900 ||
      'ontouchstart' in window
    );
  });

  useEffect(() => {
    const updateTouchMode = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setIsTouchMode((prev) => prev || coarse || window.innerWidth < 900);
    };
    const onFirstTouch = () => setIsTouchMode(true);
    window.addEventListener('resize', updateTouchMode);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => {
      window.removeEventListener('resize', updateTouchMode);
      window.removeEventListener('touchstart', onFirstTouch);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new SinkPatrolEngine(
      container,
      (snapshot) => setHud(snapshot),
      () => setWebglLost(true)
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback((mode: GameMode) => {
    setSelectedMode(mode);
    engineRef.current?.startGame(mode);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setMusicEnabled(next);
      return next;
    });
  }, []);

  const handleCycleCamera = useCallback(() => {
    const next = engineRef.current?.cycleCameraPreset();
    if (next) setCameraPreset(next);
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleReturnToTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handlePrimaryAction = useCallback(() => {
    engineRef.current?.performPrimaryAction();
  }, []);

  const handleTossSnack = useCallback(() => {
    engineRef.current?.tossDistraction();
  }, []);

  const handleDash = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);

  const handleMoveInput = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualInput(x, y);
  }, []);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#181412] touch-none select-none">
      {/* Dedicated isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-pointer"
        aria-label="Sink Patrol 3D Kitchen Viewport"
      />

      {/* Graceful fallback if WebGL context drops */}
      {webglLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#181412] p-6 text-center">
          <div className="max-w-sm rounded-2xl bg-[#241f1c] p-6 border border-white/10">
            <h2 className="font-display text-2xl font-bold text-[#fffaf2]">
              3D Graphics Interrupted
            </h2>
            <p className="mt-2 text-sm text-[#c7beb4]">
              Your browser paused WebGL rendering. Reload the page to jump back into the kitchen.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* Semantic HUD Overlay */}
      <GameHUD
        hud={hud}
        muted={muted}
        musicEnabled={musicEnabled}
        cameraPreset={cameraPreset}
        isTouchMode={isTouchMode}
        onMoveInput={handleMoveInput}
        onPrimaryAction={handlePrimaryAction}
        onTossSnack={handleTossSnack}
        onDash={handleDash}
        onCycleCamera={handleCycleCamera}
        onToggleMute={handleToggleMute}
        onToggleMusic={handleToggleMusic}
        onTogglePause={handleTogglePause}
      />

      {/* Title, Pause & End-of-Round Modals */}
      <TitleModal
        hud={hud}
        selectedMode={selectedMode}
        onSelectMode={setSelectedMode}
        onStart={handleStart}
        onResume={handleTogglePause}
        onReturnToTitle={handleReturnToTitle}
      />
    </main>
  );
}
