import React, { useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import { PHOTO_AUSTON_URL, PHOTO_TOGETHER_URL } from '../game/kitchen';
import { GameMode, HudSnapshot } from '../game/types';

interface TitleModalProps {
  hud: HudSnapshot;
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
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
  onSelectMode,
  onStart,
  onResume,
  onReturnToTitle,
}) => {
  const [imgTogetherError, setImgTogetherError] = useState(false);
  const [imgAustonError, setImgAustonError] = useState(false);

  if (hud.phase === 'playing') return null;

  // Pause overlay
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#120f0d]/78 p-4">
        <div className="w-full max-w-sm rounded-2xl bg-[#1e1a17] p-6 border border-white/12 shadow-2xl text-center">
          <h2 className="font-display text-3xl font-bold text-[#fffaf2]">
            Game Paused
          </h2>
          <p className="mt-2 text-sm text-[#c4bab0]">
            Vivian is momentarily frozen mid-waddle.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={() => onStart(hud.mode)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-[#f3ece2] hover:bg-white/16 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart Shift</span>
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="w-full rounded-xl px-5 py-2 text-xs font-medium text-[#b5aba0] hover:text-white transition-colors"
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
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#120f0d]/82 p-4">
        <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#1e1a17] p-6 sm:p-7 border border-white/12 shadow-2xl">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                won ? 'bg-emerald-400/20 text-emerald-300' : 'bg-sky-400/20 text-sky-300'
              }`}
            >
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fffaf2] leading-tight">
                {won ? 'Naptime Achieved!' : 'Kitchen Splash Park!'}
              </h2>
              <p className="text-sm text-[#c7beb4]">
                {won
                  ? 'Auston kept the kitchen dry until naptime.'
                  : 'Vivian successfully washed her hands for hours.'}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-y border-white/10 py-4 text-sm">
            <div>
              <div className="text-xs text-[#a99f95]">Final Score</div>
              <div className="font-mono-num text-2xl font-bold text-amber-300">
                {hud.score}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#a99f95]">Best Score</div>
              <div className="font-mono-num text-2xl font-bold text-[#fffaf2]">
                {hud.bestScore}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#a99f95]">Rug Saves</div>
              <div className="font-mono-num text-lg font-semibold text-emerald-300">
                {hud.savesCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#a99f95]">
                {hud.mode === 'endless' ? 'Time Survived' : 'Puddles Wiped'}
              </div>
              <div className="font-mono-num text-lg font-semibold text-sky-300">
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
              <span className="font-mono-num text-base font-bold text-indigo-300">
                +{hud.computerBonusScore}
              </span>
            </div>
          </div>

          <div className="mt-3 text-xs text-[#bdb3a8]">
            Dad Rank: <span className="font-semibold text-[#fffaf2]">{rank}</span>
          </div>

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
        </div>
      </div>
    );
  }

  // Title Screen Overlay
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-t from-[#120f0d]/88 via-[#120f0d]/55 to-[#120f0d]/45 p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#1d1815]/96 p-5 sm:p-8 border border-white/12 shadow-2xl">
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

        {/* Mode Segmented Control */}
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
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
