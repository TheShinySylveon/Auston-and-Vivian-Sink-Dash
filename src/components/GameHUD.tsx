import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Cookie,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  Hand,
  Maximize2,
  Minimize2,
  Monitor,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { CameraPreset, HudSnapshot } from '../game/types';
import { TouchControls } from './TouchControls';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  musicEnabled: boolean;
  cameraPreset: CameraPreset;
  isTouchMode: boolean;
  isCompactLandscape: boolean;
  isVirtualLandscape: boolean;
  canFullscreen: boolean;
  isFullscreen: boolean;
  onMoveInput: (x: number, y: number) => void;
  onPrimaryAction: () => void;
  onTossSnack: () => void;
  onDash: () => void;
  onCallNaruto: () => void;
  onCycleCamera: () => void;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onTogglePause: () => void;
}

function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const CAMERA_LABELS: Record<CameraPreset, string> = {
  kitchen: 'Kitchen View',
  close: 'Follow Cam',
  overhead: 'Stealth Top',
};

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  musicEnabled,
  cameraPreset,
  isTouchMode,
  isCompactLandscape,
  isVirtualLandscape,
  canFullscreen,
  isFullscreen,
  onMoveInput,
  onPrimaryAction,
  onTossSnack,
  onDash,
  onCallNaruto,
  onCycleCamera,
  onToggleFullscreen,
  onToggleMute,
  onToggleMusic,
  onTogglePause,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  if (hud.phase === 'title') return null;

  const isFloodDanger = hud.floodLevel >= 70 || hud.faucetRunning;
  const floodBarColor =
    hud.floodLevel >= 75
      ? 'bg-rose-500'
      : hud.floodLevel >= 40
        ? 'bg-amber-400'
        : 'bg-sky-400';

  const isSneaking =
    hud.vivianState === 'sneaking_sink' || hud.vivianState === 'fetching_stool';
  const isInnocent = hud.vivianState === 'acting_innocent';
  const isSplashing = hud.vivianState === 'splashing';

  const tagTopMin = isCompactLandscape ? 18 : 14;
  const tagTopMax = isCompactLandscape ? 74 : 82;
  const tagClass = isCompactLandscape
    ? 'px-2 py-0.5 text-[10px]'
    : 'px-2.5 py-1 text-xs';

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      {/* World-Space Floating Callouts (Vivian thought bubble, Sink Alert, Play Rug Drop) */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {/* Vivian Thought & Stealth Cue */}
          {hud.vivianScreenPos.visible && (
            <div
              className="absolute -translate-x-1/2 -translate-y-full transition-transform duration-75"
              style={{
                left: `${Math.min(86, Math.max(14, hud.vivianScreenPos.x))}%`,
                top: `${Math.min(tagTopMax, Math.max(tagTopMin, hud.vivianScreenPos.y))}%`,
              }}
            >
              <div
                className={`flex items-center gap-1 rounded-lg font-semibold shadow-md border ${tagClass} ${
                  isSplashing
                    ? 'bg-sky-500 text-slate-950 border-sky-200'
                    : isInnocent
                      ? 'bg-amber-300 text-slate-950 border-amber-100'
                      : 'bg-[#1c1816]/90 text-[#faf6ef] border-white/15'
                }`}
              >
                {hud.vivianInSight ? (
                  <Eye className="w-3 h-3 shrink-0 text-sky-400" />
                ) : isSneaking ? (
                  <EyeOff className="w-3 h-3 shrink-0 text-amber-300" />
                ) : null}
                <span className="whitespace-nowrap">{hud.vivianThought}</span>
              </div>
            </div>
          )}

          {/* Running Sink Warning Tag */}
          {hud.faucetRunning && hud.sinkScreenPos.visible && (
            <div
              className="absolute -translate-x-1/2 -translate-y-full"
              style={{
                left: `${Math.min(86, Math.max(14, hud.sinkScreenPos.x))}%`,
                top: `${Math.min(tagTopMax - 4, Math.max(tagTopMin, hud.sinkScreenPos.y))}%`,
              }}
            >
              <div
                className={`flex items-center gap-1 rounded-lg bg-rose-600 font-bold text-white shadow-md border border-rose-300/60 whitespace-nowrap ${tagClass}`}
              >
                <Droplets className="w-3 h-3 shrink-0" />
                <span>Sink Running</span>
              </div>
            </div>
          )}

          {/* Play Rug Drop-Off Guide when carrying Vivian */}
          {hud.austonCarrying && hud.rugScreenPos.visible && (
            <div
              className="absolute -translate-x-1/2 -translate-y-full"
              style={{
                left: `${Math.min(86, Math.max(14, hud.rugScreenPos.x))}%`,
                top: `${Math.min(tagTopMax, Math.max(tagTopMin, hud.rugScreenPos.y))}%`,
              }}
            >
              <div
                className={`rounded-lg bg-emerald-500 font-bold text-slate-950 shadow-md border border-emerald-200 whitespace-nowrap ${tagClass}`}
              >
                Drop on Play Rug (+150)
              </div>
            </div>
          )}

          {/* Auston's Computer Bonus Objective Callout */}
          {hud.computerScreenPos.visible &&
            (hud.austonAtComputer ||
              (!hud.austonCarrying && !hud.faucetRunning)) && (
              <div
                className="absolute -translate-x-1/2 -translate-y-full"
                style={{
                  left: `${Math.min(86, Math.max(14, hud.computerScreenPos.x))}%`,
                  top: `${Math.min(tagTopMax, Math.max(tagTopMin, hud.computerScreenPos.y))}%`,
                }}
              >
                {hud.austonAtComputer ? (
                  <div className="flex flex-col items-center gap-1 rounded-lg bg-[#191614]/92 px-2.5 py-1 border border-sky-400/50 shadow-md">
                    <div className="flex items-center gap-1 text-[10px] sm:text-xs font-bold text-sky-300 whitespace-nowrap">
                      <Monitor className="h-3 w-3 shrink-0" />
                      <span>Using Computer (+{hud.computerBonusScore})</span>
                    </div>
                    <div className="h-1.5 w-24 sm:w-28 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full bg-sky-400 transition-all duration-75"
                        style={{
                          width: `${Math.round(hud.computerTaskProgress * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div
                    className={`flex items-center gap-1 rounded-lg bg-[#191614]/86 font-semibold text-indigo-200 border border-indigo-400/35 shadow-sm whitespace-nowrap ${tagClass}`}
                  >
                    <Monitor className="h-3 w-3 shrink-0 text-indigo-300" />
                    <span>Computer (+Bonus)</span>
                  </div>
                )}
              </div>
            )}

          {/* Naruto Ninja Speech Bubble */}
          {hud.narutoMode && hud.narutoScreenPos.visible && hud.narutoThought && (
            <div
              className="absolute -translate-x-1/2 -translate-y-full transition-transform duration-75"
              style={{
                left: `${Math.min(86, Math.max(14, hud.narutoScreenPos.x))}%`,
                top: `${Math.min(tagTopMax, Math.max(tagTopMin, hud.narutoScreenPos.y))}%`,
              }}
            >
              <div
                className={`flex items-center gap-1 rounded-lg font-bold shadow-md border whitespace-nowrap ${tagClass} ${
                  hud.narutoActive
                    ? 'bg-orange-500 text-slate-950 border-amber-200'
                    : 'bg-[#211812]/90 text-orange-300 border-orange-400/40'
                }`}
              >
                <Flame className="w-3 h-3 shrink-0" />
                <span>Naruto: {hud.narutoThought}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top HUD Bar — Ultra-Slim on Landscape Phones (respects notch safe areas) */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center"
        style={{
          paddingTop: isCompactLandscape
            ? 'max(0.3rem, var(--safe-top))'
            : 'max(0.5rem, var(--safe-top))',
          paddingLeft: 'max(0.5rem, var(--safe-left))',
          paddingRight: 'max(0.5rem, var(--safe-right))',
        }}
      >
        <header
          className={`pointer-events-auto flex w-full max-w-[980px] items-center justify-between gap-2 sm:gap-4 rounded-xl bg-[#191614]/88 border border-white/10 shadow-lg ${
            isCompactLandscape ? 'px-2.5 py-1' : 'px-3 sm:px-4 py-2 sm:py-2.5'
          }`}
        >
          {/* Left: Kitchen Flood Meter */}
          <div
            className={`flex min-w-0 items-center gap-2 flex-1 ${
              isCompactLandscape ? 'max-w-[155px]' : 'max-w-[160px] sm:max-w-[280px]'
            }`}
          >
            <div
              className={`hidden sm:flex shrink-0 items-center justify-center rounded-lg ${
                isCompactLandscape ? 'h-7 w-7' : 'h-9 w-9'
              } ${
                isFloodDanger
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-sky-500/15 text-sky-300'
              }`}
            >
              <Droplets className={isCompactLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4 sm:h-5 sm:w-5'} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-1 text-[10px] sm:text-xs leading-none">
                <span className="font-semibold text-[#f3ece2] truncate">Flood</span>
                <span
                  className={`font-mono-num font-bold ${
                    hud.floodLevel >= 75 ? 'text-rose-400' : 'text-sky-300'
                  }`}
                >
                  {hud.floodLevel}%
                </span>
              </div>
              <div className="mt-1 h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-all duration-150 ${floodBarColor}`}
                  style={{ width: `${hud.floodLevel}%` }}
                />
              </div>
            </div>
          </div>

          {/* Center: Naptime Countdown & Score */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <div className="flex items-baseline gap-1.5 sm:block sm:text-center">
              <div className="text-[10px] sm:text-[11px] font-medium text-[#b8afa4]">
                {hud.mode === 'shift' ? 'Naptime' : 'Time'}
              </div>
              <div
                className={`font-mono-num font-bold leading-tight text-[#fffaf2] ${
                  isCompactLandscape ? 'text-sm' : 'text-base sm:text-xl'
                }`}
              >
                {formatClock(hud.timeRemaining)}
              </div>
            </div>
            <div className="h-5 sm:h-7 w-px bg-white/10" aria-hidden="true" />
            <div className="flex items-baseline gap-1.5 sm:block sm:text-center">
              <div className="text-[10px] sm:text-[11px] font-medium text-[#b8afa4]">Score</div>
              <div
                className={`font-mono-num font-bold leading-tight text-amber-300 ${
                  isCompactLandscape ? 'text-sm' : 'text-base sm:text-xl'
                }`}
              >
                {hud.score}
              </div>
            </div>
            {!isCompactLandscape && (
              <>
                <div className="hidden md:block h-7 w-px bg-white/10" aria-hidden="true" />
                <div className="hidden md:flex flex-col text-xs text-[#c7beb2]">
                  <span className="font-medium text-[#f3ece2]">
                    Mischief Lv.{hud.mischiefLevel}
                  </span>
                  <span>
                    {hud.vivianInSight ? 'In Auston sight' : 'Out of sight'}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Right: Fullscreen, Camera (touch), Music, Audio & Pause */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {isTouchMode && canFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                className={`flex items-center justify-center rounded-lg bg-white/8 text-[#f3ece2] hover:bg-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  isCompactLandscape ? 'h-8 w-8' : 'h-9 w-9'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                )}
              </button>
            )}
            {isTouchMode && (
              <button
                type="button"
                onClick={onCycleCamera}
                aria-label={`Switch camera (${CAMERA_LABELS[cameraPreset]})`}
                title={CAMERA_LABELS[cameraPreset]}
                className={`flex items-center justify-center rounded-lg bg-white/8 text-[#f3ece2] hover:bg-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  isCompactLandscape ? 'h-8 w-8' : 'h-9 w-9'
                }`}
              >
                <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={musicEnabled ? 'Turn off music' : 'Turn on music'}
              title={musicEnabled ? 'Music On' : 'Music Off'}
              className={`flex items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                isCompactLandscape ? 'h-8 w-8' : 'h-9 w-9'
              } ${
                musicEnabled && !muted
                  ? 'bg-amber-400/20 text-amber-300 hover:bg-amber-400/30'
                  : 'bg-white/8 text-[#968d82] hover:bg-white/15'
              }`}
            >
              <Music className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute All' : 'Mute All'}
              className={`flex items-center justify-center rounded-lg bg-white/8 text-[#f3ece2] hover:bg-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                isCompactLandscape ? 'h-8 w-8' : 'h-9 w-9'
              }`}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
              className={`flex items-center justify-center rounded-lg bg-white/8 text-[#f3ece2] hover:bg-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                isCompactLandscape ? 'h-8 w-8' : 'h-9 w-9'
              }`}
            >
              {hud.phase === 'paused' ? (
                <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              ) : (
                <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Transient Event Toast, Carry Meter & Active Computer Streak — docked right under top bar */}
        <div className="pointer-events-none mt-1.5 flex flex-col items-center gap-1">
          {hud.austonCarrying && (
            <div className="flex items-center gap-2.5 rounded-lg bg-[#191614]/90 px-3 py-1 border border-emerald-400/40 shadow-md">
              <span className="text-[11px] sm:text-xs font-semibold text-emerald-300 whitespace-nowrap">
                Carrying Vivian — Take to Play Rug
              </span>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full bg-emerald-400 transition-all duration-75"
                  style={{ width: `${Math.round(hud.austonCarryTimer * 100)}%` }}
                />
              </div>
            </div>
          )}
          {hud.austonAtComputer && (
            <div className="flex items-center gap-2 rounded-lg bg-[#191614]/90 px-3 py-1 border border-sky-400/45 shadow-md">
              <Monitor className="h-3.5 w-3.5 text-sky-300 shrink-0" />
              <span className="text-[11px] sm:text-xs font-semibold text-sky-200 whitespace-nowrap">
                Computer Bonus Active — Move to stand up
              </span>
            </div>
          )}
          {hud.calloutText && (
            <div
              key={hud.calloutId}
              className="rounded-lg bg-[#191614]/88 px-3 py-1 text-xs sm:text-sm font-medium text-[#fff9f0] border border-white/15 shadow-md text-center max-w-[80vw]"
            >
              {hud.calloutText}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls: Virtual Gamepad on Phones/Touch, Collapsible Dock on Desktop */}
      {isTouchMode ? (
        <TouchControls
          hud={hud}
          isCompactLandscape={isCompactLandscape}
          isVirtualLandscape={isVirtualLandscape}
          onMoveInput={onMoveInput}
          onPrimaryAction={onPrimaryAction}
          onTossSnack={onTossSnack}
          onDash={onDash}
          onCallNaruto={onCallNaruto}
        />
      ) : (
        <div className="pointer-events-auto fixed bottom-4 left-1/2 z-20 -translate-x-1/2 flex flex-col items-center max-w-[min(920px,95vw)]">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="mb-1 flex items-center gap-1.5 rounded-t-lg bg-[#191614]/90 px-3 py-1 text-xs font-medium text-[#cdc4b9] hover:text-white border border-b-0 border-white/10 transition-colors whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-xl bg-[#191614]/94 px-3.5 py-2.5 border border-white/12 shadow-xl">
              {/* Primary Context Action */}
              <button
                type="button"
                onClick={onPrimaryAction}
                disabled={hud.contextAction === 'none'}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  hud.contextAction !== 'none'
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'bg-white/8 text-[#8f867b] cursor-default'
                }`}
              >
                <Hand className="h-4 w-4 shrink-0" />
                <span>{hud.contextLabel || 'Scoop / Interact'}</span>
                <span className="font-mono-num text-[11px] opacity-75">[Space]</span>
              </button>

              {/* Toss Snack Distraction */}
              <button
                type="button"
                onClick={onTossSnack}
                disabled={hud.snackCooldown > 0}
                className={`relative overflow-hidden flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  hud.snackCooldown <= 0
                    ? 'bg-emerald-500/90 text-slate-950 hover:bg-emerald-400'
                    : 'bg-white/8 text-[#9b9186] cursor-not-allowed'
                }`}
              >
                <Cookie className="h-4 w-4 shrink-0" />
                <span>Toss Snack</span>
                <span className="font-mono-num text-[11px] opacity-75">[Q]</span>
                {hud.snackCooldown > 0 && (
                  <div
                    className="absolute bottom-0 left-0 h-1 bg-emerald-400"
                    style={{ width: `${Math.round((1 - hud.snackCooldown) * 100)}%` }}
                  />
                )}
              </button>

              {/* Dad Dash */}
              <button
                type="button"
                onClick={onDash}
                disabled={hud.dashCooldown > 0}
                className={`relative overflow-hidden flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  hud.dashCooldown <= 0
                    ? 'bg-sky-400/90 text-slate-950 hover:bg-sky-300'
                    : 'bg-white/8 text-[#9b9186] cursor-not-allowed'
                }`}
              >
                <Wind className="h-4 w-4 shrink-0" />
                <span>Dad Dash</span>
                <span className="font-mono-num text-[11px] opacity-75">[Shift]</span>
                {hud.dashCooldown > 0 && (
                  <div
                    className="absolute bottom-0 left-0 h-1 bg-sky-400"
                    style={{ width: `${Math.round((1 - hud.dashCooldown) * 100)}%` }}
                  />
                )}
              </button>

              {/* Naruto Shadow Clone Assist */}
              {hud.narutoMode && (
                <button
                  type="button"
                  onClick={onCallNaruto}
                  disabled={hud.narutoCooldown > 0}
                  className={`relative overflow-hidden flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    hud.narutoCooldown <= 0
                      ? 'bg-orange-500 text-slate-950 hover:bg-orange-400'
                      : 'bg-white/8 text-[#9b9186] cursor-not-allowed'
                  }`}
                >
                  <Flame className="h-4 w-4 shrink-0" />
                  <span>Naruto</span>
                  <span className="font-mono-num text-[11px] opacity-75">[R]</span>
                  {hud.narutoCooldown > 0 && (
                    <div
                      className="absolute bottom-0 left-0 h-1 bg-orange-400"
                      style={{ width: `${Math.round((1 - hud.narutoCooldown) * 100)}%` }}
                    />
                  )}
                </button>
              )}

              <div className="hidden md:block h-6 w-px bg-white/12" aria-hidden="true" />

              {/* Camera Angle Toggle */}
              <button
                type="button"
                onClick={onCycleCamera}
                className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-[#f3ece2] hover:bg-white/18 transition-colors whitespace-nowrap shrink-0"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{CAMERA_LABELS[cameraPreset]}</span>
                <span className="font-mono-num text-[10px] opacity-70">[C]</span>
              </button>

              <span className="hidden lg:inline text-xs text-[#aba297] pl-1 whitespace-nowrap">
                WASD / Arrows or Click floor to move
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
