/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { OrientationGate } from './components/OrientationGate';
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
  narutoMode: true,
  narutoCooldown: 0,
  narutoActive: false,
  narutoThought: 'Believe it!',
  contextAction: 'none',
  contextLabel: '',
  calloutText: '',
  calloutId: 0,
  puddleCount: 0,
  vivianScreenPos: { x: 50, y: 50, visible: false },
  sinkScreenPos: { x: 50, y: 20, visible: false },
  rugScreenPos: { x: 75, y: 70, visible: false },
  computerScreenPos: { x: 18, y: 72, visible: false },
  narutoScreenPos: { x: 52, y: 66, visible: false },
};

interface ViewportMetrics {
  width: number;
  height: number;
  isTouchDevice: boolean;
  isPhoneSized: boolean;
  isPortrait: boolean;
}

function readViewportMetrics(hasSeenTouch: boolean): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isTouchDevice: false,
      isPhoneSized: false,
      isPortrait: false,
    };
  }
  const width = Math.round(window.visualViewport?.width || window.innerWidth);
  const height = Math.round(window.visualViewport?.height || window.innerHeight);
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const maxTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);
  const isPhoneSized = minDim <= 540 && maxDim <= 1024;
  const isTouchDevice = hasSeenTouch || coarse || (maxTouch && maxDim <= 1180) || isPhoneSized;
  return {
    width,
    height,
    isTouchDevice,
    isPhoneSized,
    isPortrait: height > width,
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SinkPatrolEngine | null>(null);
  const seenTouchRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedMode, setSelectedMode] = useState<GameMode>('shift');
  const [narutoMode, setNarutoMode] = useState(true);
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('kitchen');
  const [webglLost, setWebglLost] = useState(false);
  const [viewport, setViewport] = useState<ViewportMetrics>(() =>
    readViewportMetrics(false)
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canFullscreen =
    typeof document !== 'undefined' &&
    Boolean(document.documentElement.requestFullscreen) &&
    document.fullscreenEnabled !== false;

  // Enforce landscape on phones / narrow touch screens when held vertically
  const requiresLandscapeRotation =
    (viewport.isTouchDevice || viewport.isPhoneSized) &&
    viewport.isPortrait &&
    Math.min(viewport.width, viewport.height) <= 640;

  const isCompactLandscape =
    !viewport.isPortrait &&
    viewport.height <= 520 &&
    (viewport.isTouchDevice || viewport.isPhoneSized);

  useEffect(() => {
    const syncViewport = () => {
      setViewport(readViewportMetrics(seenTouchRef.current));
    };
    const onFirstTouch = () => {
      seenTouchRef.current = true;
      syncViewport();
    };
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      syncViewport();
    };

    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.removeEventListener('touchstart', onFirstTouch);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  // Automatically pause active shift if the user rotates their phone back to portrait
  useEffect(() => {
    if (requiresLandscapeRotation) {
      engineRef.current?.pauseIfPlaying();
    }
  }, [requiresLandscapeRotation]);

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

  const requestLandscapeLock = useCallback(async (): Promise<boolean> => {
    let locked = false;
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      }
    } catch {
      // iOS Safari or iframe permissions may decline fullscreen
    }
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
        locked = true;
      }
    } catch {
      // Fallback: user rotates phone physically
    }
    setViewport(readViewportMetrics(seenTouchRef.current));
    return locked || window.innerWidth > window.innerHeight;
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      void requestLandscapeLock();
    }
  }, [requestLandscapeLock]);

  const handleToggleNarutoMode = useCallback(() => {
    setNarutoMode((prev) => {
      const next = !prev;
      engineRef.current?.setNarutoMode(next);
      return next;
    });
  }, []);

  const handleStart = useCallback(
    (mode: GameMode) => {
      setSelectedMode(mode);
      if (viewport.isTouchDevice || viewport.isPhoneSized) {
        void requestLandscapeLock();
      }
      engineRef.current?.startGame(mode, narutoMode);
    },
    [viewport.isTouchDevice, viewport.isPhoneSized, requestLandscapeLock, narutoMode]
  );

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

  const handleCallNaruto = useCallback(() => {
    engineRef.current?.triggerNarutoAssist();
  }, []);

  const handleMoveInput = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualInput(x, y);
  }, []);

  return (
    <main className="fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden bg-[#181412] touch-none select-none">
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
        isTouchMode={viewport.isTouchDevice}
        isCompactLandscape={isCompactLandscape}
        canFullscreen={canFullscreen}
        isFullscreen={isFullscreen}
        onMoveInput={handleMoveInput}
        onPrimaryAction={handlePrimaryAction}
        onTossSnack={handleTossSnack}
        onDash={handleDash}
        onCallNaruto={handleCallNaruto}
        onCycleCamera={handleCycleCamera}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleMute={handleToggleMute}
        onToggleMusic={handleToggleMusic}
        onTogglePause={handleTogglePause}
      />

      {/* Title, Pause & End-of-Round Modals */}
      <TitleModal
        hud={hud}
        selectedMode={selectedMode}
        narutoMode={narutoMode}
        isCompactLandscape={isCompactLandscape}
        onSelectMode={setSelectedMode}
        onToggleNarutoMode={handleToggleNarutoMode}
        onStart={handleStart}
        onResume={handleTogglePause}
        onReturnToTitle={handleReturnToTitle}
      />

      {/* Forced Landscape Gate when phone is held vertically */}
      <OrientationGate
        visible={requiresLandscapeRotation}
        onRequestLandscape={requestLandscapeLock}
      />
    </main>
  );
}
