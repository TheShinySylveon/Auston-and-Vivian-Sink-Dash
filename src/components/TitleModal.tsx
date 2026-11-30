import React, { useState } from 'react';
import { Flame, Play, RotateCcw, Trophy } from 'lucide-react';
import { PHOTO_AUSTON_URL, PHOTO_TOGETHER_URL } from '../game/kitchen';
import { GameMode, HudSnapshot } from '../game/types';

interface TitleModalProps {
  hud: HudSnapshot;
  selectedMode: GameMode;
  narutoMode: boolean;
  isCompactLandscape: boolean;
  onSelectMode: (mode: GameMode) => void;
  onToggleNarutoMode: () => void;
  onStart: (mode: GameMode) => void;
  onResume: () => void;
  onReturnToTitle: () => void;
}

function getDadRank(score: number, victory: boolean): string {
  if (!victory) return 'Soggy-Socks Survivor';
  if (score >= 1200) return 'Dry-Floor Legend';
  if (score >= 850) return 'Master Sink Defender';
  return 'Bubble-Wrangling Hero';
}

export const TitleModal: React.FC<TitleModalProps> = ({
  hud,
  selectedMode,
  narutoMode,
  isCompactLandscape,
  onSelectMode,
  onToggleNarutoMode,
  onStart,
  onResume,
  onReturnToTitle,
}) => {
  const [imgTogetherError, setImgTogetherError] = useState(false);
  const [imgAustonError, setImgAustonError] = useState(false);

  if (hud.phase === 'playing') return null;

  const safeOverlayStyle: React.CSSProperties = {
    paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
    paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
    paddingLeft: 'max(0.85rem, env(safe-area-inset-left))',
    paddingRight: 'max(0.85rem, env(safe-area-inset-right))',
  };

  // Pause overlay
  if (hud.phase === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#120f0d]/78"
        style={safeOverlayStyle}
      >
        <div
          className={`w-full rounded-2xl bg-[#1e1a17] border border-white/12 shadow-2xl text-center ${
            isCompactLandscape ? 'max-w-md px-5 py-4' : 'max-w-sm p-6'
          }`}
        >
          <h2
            className={`font-display font-bold text-[#fffaf2] ${
              isCompactLandscape ? 'text-2xl' : 'text-3xl'
            }`}
          >
            Game Paused
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#c4bab0]">
            Vivian is momentarily frozen mid-waddle.
          </p>
          <div
            className={
              isCompactLandscape
                ? 'mt-4 grid grid-cols-3 gap-2'
                : 'mt-6 flex flex-col gap-2.5'
            }
          >
            <button
              type="button"
              onClick={onResume}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current shrink-0" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={() => onStart(hud.mode)}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-[#f3ece2] hover:bg-white/16 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white/5 px-4 py-2 text-xs font-medium text-[#c4bab0] hover:text-white transition-colors whitespace-nowrap"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Victory or Game Over summary overlay
  if (hud.phase === 'victory' || hud.phase === 'gameover') {
    const won = hud.phase === 'victory';
    const rank = getDadRank(hud.score, won);
    const mins = Math.floor(hud.elapsed / 60);
    const secs = Math.floor(hud.elapsed % 60);

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#120f0d]/82"
        style={safeOverlayStyle}
      >
        <div
          className={`w-full max-h-full overflow-y-auto rounded-2xl bg-[#1e1a17] border border-white/12 shadow-2xl ${
            isCompactLandscape
              ? 'max-w-2xl px-5 py-4'
              : 'max-w-md p-6 sm:p-7'
          }`}
        >
          <div className={isCompactLandscape ? 'grid grid-cols-12 items-center gap-5' : ''}>
            {/* Header + Rank */}
            <div className={isCompactLandscape ? 'col-span-5' : ''}>
              <div className="flex items-center gap-3">
                <div
                  className={`flex shrink-0 items-center justify-center rounded-xl ${
                    isCompactLandscape ? 'h-10 w-10' : 'h-12 w-12'
                  } ${
                    won ? 'bg-emerald-400/20 text-emerald-300' : 'bg-sky-400/20 text-sky-300'
                  }`}
                >
                  <Trophy className={isCompactLandscape ? 'h-5 w-5' : 'h-6 w-6'} />
                </div>
                <div>
                  <h2
                    className={`font-display font-bold text-[#fffaf2] leading-tight ${
                      isCompactLandscape ? 'text-xl' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {won ? 'Naptime Achieved!' : 'Kitchen Splash Park!'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#c7beb4]">
                    {won
                      ? 'Auston kept the kitchen dry until naptime.'
                      : 'Vivian successfully washed her hands for hours.'}
                  </p>
                </div>
              </div>

              <div className="mt-3 text-xs text-[#bdb3a8]">
                Dad Rank: <span className="font-semibold text-[#fffaf2]">{rank}</span>
              </div>

              {isCompactLandscape && (
                <div className="mt-4 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStart(hud.mode)}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Play Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToTitle}
                    className="min-h-[44px] rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-[#f3ece2] hover:bg-white/16 transition-colors whitespace-nowrap"
                  >
                    Menu
                  </button>
                </div>
              )}
            </div>

            {/* Stats Grid */}
            <div
              className={
                isCompactLandscape
                  ? 'col-span-7 grid grid-cols-2 gap-2.5 border-l border-white/10 pl-5 text-sm'
                  : 'mt-5 grid grid-cols-2 gap-3 border-y border-white/10 py-4 text-sm'
              }
            >
              <div>
                <div className="text-[11px] text-[#a99f95]">Final Score</div>
                <div
                  className={`font-mono-num font-bold text-amber-300 ${
                    isCompactLandscape ? 'text-xl' : 'text-2xl'
                  }`}
                >
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#a99f95]">Best Score</div>
                <div
                  className={`font-mono-num font-bold text-[#fffaf2] ${
                    isCompactLandscape ? 'text-xl' : 'text-2xl'
                  }`}
                >
                  {hud.bestScore}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#a99f95]">Rug Saves</div>
                <div className="font-mono-num text-base sm:text-lg font-semibold text-emerald-300">
                  {hud.savesCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#a99f95]">
                  {hud.mode === 'endless' ? 'Time Survived' : 'Puddles Wiped'}
                </div>
                <div className="font-mono-num text-base sm:text-lg font-semibold text-sky-300">
                  {hud.mode === 'endless'
                    ? `${mins}:${secs.toString().padStart(2, '0')}`
                    : hud.puddlesWiped}
                </div>
              </div>
              <div className="col-span-2 flex items-center justify-between pt-2 border-t border-white/8">
                <span className="text-xs text-[#a99f95]">
                  Computer Bonus ({hud.computerTasksCompleted}{' '}
                  {hud.computerTasksCompleted === 1 ? 'task' : 'tasks'})
                </span>
                <span className="font-mono-num text-sm sm:text-base font-bold text-indigo-300">
                  +{hud.computerBonusScore}
                </span>
              </div>
            </div>
          </div>

          {!isCompactLandscape && (
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onStart(hud.mode)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-[#f3ece2] hover:bg-white/16 transition-colors whitespace-nowrap"
              >
                Menu
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Title Screen Overlay — Compact 2-Column Layout on Landscape Phones so Zero Cutoff Occurs
  if (isCompactLandscape) {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-t from-[#120f0d]/88 via-[#120f0d]/55 to-[#120f0d]/45"
        style={safeOverlayStyle}
      >
        <div className="w-full max-w-2xl max-h-full overflow-y-auto rounded-2xl bg-[#1d1815]/95 px-5 py-4 border border-white/12 shadow-2xl">
          <div className="grid grid-cols-12 items-center gap-4">
            {/* Left Column: Family Polaroids + Title + Brief */}
            <div className="col-span-7 flex items-center gap-3.5 min-w-0">
              <div className="relative flex shrink-0 items-center">
                <div className="w-18 h-22 -rotate-3 rounded-md bg-[#faf6ee] p-1 pb-3 shadow-lg">
                  {!imgTogetherError ? (
                    <img
                      src={PHOTO_TOGETHER_URL}
                      alt="Auston and Vivian relaxing together"
                      referrerPolicy="no-referrer"
                      onError={() => setImgTogetherError(true)}
                      className="h-full w-full rounded-xs object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-xs bg-amber-100 text-[10px] font-bold text-amber-900">
                      Auston &amp; Vivian
                    </div>
                  )}
                </div>
                <div className="-ml-4 mt-4 w-14 h-16 rotate-6 rounded-md bg-[#faf6ee] p-1 pb-2.5 shadow-lg">
                  {!imgAustonError ? (
                    <img
                      src={PHOTO_AUSTON_URL}
                      alt="Auston smiling"
                      referrerPolicy="no-referrer"
                      onError={() => setImgAustonError(true)}
                      className="h-full w-full rounded-xs object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-xs bg-sky-100 text-[10px] font-bold text-sky-900">
                      Auston
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-amber-300">
                  Kitchen Sink Defense · 3D
                </p>
                <h1 className="mt-0.5 font-display text-2xl font-bold text-[#fffaf2] leading-tight text-balance">
                  Sink Patrol: Auston vs. Vivian
                </h1>
                <p className="mt-1.5 text-xs leading-snug text-[#cfc6bc]">
                  Keep Vivian away from the sink, scoop her to the Play Rug, and sneak onto
                  Auston&apos;s computer for bonus points.
                </p>
              </div>
            </div>

            {/* Right Column: Mode Toggle + Start CTA + Quick Control Note */}
            <div className="col-span-5 flex flex-col justify-between border-l border-white/10 pl-4">
              <div className="flex items-center gap-1 rounded-xl bg-white/8 p-1">
                <button
                  type="button"
                  onClick={() => onSelectMode('shift')}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    selectedMode === 'shift'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-[#cfc6bc] hover:text-white'
                  }`}
                >
                  90s Shift
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMode('endless')}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    selectedMode === 'endless'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-[#cfc6bc] hover:text-white'
                  }`}
                >
                  Endless
                </button>
              </div>

              {/* Compact Naruto Mode Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={narutoMode}
                onClick={onToggleNarutoMode}
                className={`mt-2 flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                  narutoMode
                    ? 'bg-orange-500/18 border-orange-400/55 text-orange-200'
                    : 'bg-white/6 border-white/10 text-[#c4bab0] hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Flame
                    className={`h-3.5 w-3.5 shrink-0 ${
                      narutoMode ? 'text-orange-400' : 'text-[#9b9186]'
                    }`}
                  />
                  <span className="text-[11px] font-bold truncate">Naruto Mode</span>
                </span>
                <span
                  className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                    narutoMode ? 'bg-orange-500' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                      narutoMode ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>

              {hud.bestScore > 0 && (
                <div className="mt-1.5 text-center text-[11px] text-[#b8afa4]">
                  Best Score{' '}
                  <span className="font-mono-num font-bold text-amber-300">
                    {hud.bestScore}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => onStart(selectedMode)}
                className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 font-display text-base font-bold text-slate-950 hover:bg-amber-300 active:scale-[0.98] transition-transform"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Game</span>
              </button>

              <p className="mt-1.5 text-center text-[10px] leading-tight text-[#aba196]">
                {narutoMode
                  ? 'Left thumb moves · Right buttons Scoop, Snack, Dash & Naruto'
                  : 'Left thumb moves · Right buttons Scoop, Snack & Dash'}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Standard Desktop / Tablet Title Screen Overlay
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-t from-[#120f0d]/88 via-[#120f0d]/55 to-[#120f0d]/45 p-4"
      style={safeOverlayStyle}
    >
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#1d1815]/96 p-6 sm:p-8 border border-white/12 shadow-2xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Family Polaroid Lockup featuring the user's attached photos */}
          <div className="relative flex shrink-0 items-center">
            <div className="w-24 h-28 sm:w-28 sm:h-32 -rotate-3 rounded-lg bg-[#faf6ee] p-1.5 pb-4 shadow-lg">
              {!imgTogetherError ? (
                <img
                  src={PHOTO_TOGETHER_URL}
                  alt="Auston and Vivian relaxing together"
                  referrerPolicy="no-referrer"
                  onError={() => setImgTogetherError(true)}
                  className="h-full w-full rounded-sm object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-sm bg-amber-100 text-xs font-bold text-amber-900">
                  Auston &amp; Vivian
                </div>
              )}
            </div>
            <div className="-ml-5 mt-5 w-20 h-22 sm:w-22 sm:h-24 rotate-6 rounded-lg bg-[#faf6ee] p-1.5 pb-3.5 shadow-lg">
              {!imgAustonError ? (
                <img
                  src={PHOTO_AUSTON_URL}
                  alt="Auston smiling"
                  referrerPolicy="no-referrer"
                  onError={() => setImgAustonError(true)}
                  className="h-full w-full rounded-sm object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-sm bg-sky-100 text-xs font-bold text-sky-900">
                  Auston
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-amber-300">
              Kitchen Sink Defense · 3D Edition
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#fffaf2] leading-tight text-balance">
              Sink Patrol: Auston vs. Vivian
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#cfc6bc]">
              Vivian sneaks around the island, dodges Auston&apos;s line of sight, and turns the
              kitchen sink into a bubble park. Scoop her back to the Play Rug—and whenever she&apos;s
              distracted, sneak over to Auston&apos;s computer desk for bonus points!
            </p>
          </div>
        </div>

        {/* Mode Segmented Control + Best Score */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <div className="flex items-center gap-1 rounded-xl bg-white/8 p-1">
            <button
              type="button"
              onClick={() => onSelectMode('shift')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedMode === 'shift'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-[#cfc6bc] hover:text-white'
              }`}
            >
              90s Naptime Shift
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('endless')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedMode === 'endless'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-[#cfc6bc] hover:text-white'
              }`}
            >
              Endless Chaos
            </button>
          </div>

          {hud.bestScore > 0 && (
            <div className="text-xs text-[#b8afa4] whitespace-nowrap">
              Best <span className="font-mono-num font-bold text-amber-300">{hud.bestScore}</span>
            </div>
          )}
        </div>

        {/* Naruto Mode Toggle Row */}
        <button
          type="button"
          role="switch"
          aria-checked={narutoMode}
          onClick={onToggleNarutoMode}
          className={`mt-3.5 flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
            narutoMode
              ? 'bg-orange-500/15 border-orange-400/50 hover:bg-orange-500/20'
              : 'bg-white/5 border-white/10 hover:bg-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                narutoMode
                  ? 'bg-orange-500 text-slate-950'
                  : 'bg-white/10 text-[#a99f95]'
              }`}
            >
              <Flame className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#fffaf2]">Naruto Mode</span>
                <span
                  className={`text-[11px] font-semibold ${
                    narutoMode ? 'text-orange-300' : 'text-[#9b9186]'
                  }`}
                >
                  {narutoMode ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-xs text-[#bdb3a8] truncate">
                {narutoMode
                  ? 'Naruto patrols the kitchen with Shadow Clones & Rasengan.'
                  : 'Classic Auston vs. Vivian kitchen chase without Naruto.'}
              </p>
            </div>
          </div>

          <span
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              narutoMode ? 'bg-orange-500' : 'bg-white/20'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                narutoMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </button>

        {/* Concise Controls Reference */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#b8afa4]">
          <span>
            <strong className="text-[#f3ece2]">Joystick / WASD / Tap</strong> Move
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#f3ece2]">Action / Space</strong> Scoop, Faucet, Stool &amp; Computer
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#f3ece2]">Snack / Q</strong> Distract
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#f3ece2]">Dash / Shift</strong> Sprint
          </span>
          {narutoMode && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-orange-300">Naruto / R</strong> Shadow Clone &amp; Rasengan
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onStart(selectedMode)}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 font-display text-lg font-bold text-slate-950 hover:bg-amber-300 transition-colors focus-visible:outline-2 focus-visible:outline-white"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Start Game</span>
        </button>
      </div>
    </div>
  );
};
