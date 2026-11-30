import React, { useRef, useState } from 'react';
import { Cookie, Flame, Hand, Monitor, Wind } from 'lucide-react';
import { ContextActionKind, HudSnapshot } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot;
  isCompactLandscape: boolean;
  isVirtualLandscape: boolean;
  onMoveInput: (x: number, y: number) => void;
  onPrimaryAction: () => void;
  onTossSnack: () => void;
  onDash: () => void;
  onCallNaruto: () => void;
}

const SHORT_ACTION_LABELS: Record<ContextActionKind, string> = {
  none: 'Action',
  scoop_vivian: 'Scoop',
  drop_vivian: 'Set Down',
  turn_off_faucet: 'Faucet Off',
  move_stool: 'Stool',
  wipe_puddle: 'Wipe',
  use_computer: 'Computer',
  leave_computer: 'Stand Up',
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  isCompactLandscape,
  isVirtualLandscape,
  onMoveInput,
  onPrimaryAction,
  onTossSnack,
  onDash,
  onCallNaruto,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  if (hud.phase !== 'playing') return null;

  const maxRadius = isCompactLandscape ? 36 : 44;

  const updateStickFromClientPoint = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    // When viewport is CSS-rotated 90deg clockwise, screen +Y is local +X and screen -X is local +Y
    let dx = isVirtualLandscape ? rawDy : rawDx;
    let dy = isVirtualLandscape ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });

    // Apply small 12% deadzone for steady control
    const normX = dx / maxRadius;
    const normY = dy / maxRadius;
    const mag = Math.hypot(normX, normY);
    if (mag < 0.12) {
      onMoveInput(0, 0);
    } else {
      onMoveInput(normX, normY);
    }
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    setIsDragging(true);
    updateStickFromClientPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromClientPoint(e.clientX, e.clientY);
  };

  const handleStickRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerId.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    onMoveInput(0, 0);
  };

  const hasAction = hud.contextAction !== 'none';
  const shortLabel = SHORT_ACTION_LABELS[hud.contextAction];
  const isComputerAction =
    hud.contextAction === 'use_computer' || hud.contextAction === 'leave_computer';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between"
      style={{
        WebkitTouchCallout: 'none',
        paddingLeft: 'max(0.85rem, var(--safe-left))',
        paddingRight: 'max(0.85rem, var(--safe-right))',
        paddingBottom: isCompactLandscape
          ? 'max(0.55rem, var(--safe-bottom))'
          : 'max(1rem, var(--safe-bottom))',
      }}
    >
      {/* Left-Thumb Virtual Analog Joystick — compact & translucent on landscape phones */}
      <div
        ref={padRef}
        role="application"
        aria-label="Move Auston joystick"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickRelease}
        onPointerCancel={handleStickRelease}
        className={`pointer-events-auto relative flex touch-none items-center justify-center rounded-full bg-[#191614]/60 border-2 border-white/18 shadow-xl ${
          isCompactLandscape ? 'h-24 w-24' : 'h-28 w-28'
        }`}
      >
        <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-white/25" />

        <div
          className={`pointer-events-none rounded-full border-2 shadow-lg transition-colors ${
            isCompactLandscape ? 'h-10 w-10' : 'h-12 w-12'
          } ${
            isDragging
              ? 'bg-amber-400 border-amber-100'
              : 'bg-[#f4ede4]/88 border-white/60'
          }`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Right-Thumb Ergonomic Action Cluster — >=46px targets, tucked tightly into corner */}
      <div className="pointer-events-auto flex items-end gap-2">
        {/* Naruto Shadow Clone Jutsu Button */}
        {hud.narutoMode && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onCallNaruto();
            }}
            disabled={hud.narutoCooldown > 0}
            aria-label="Call Naruto Shadow Clone"
            className={`relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border shadow-lg active:scale-95 transition-transform touch-none mb-0.5 ${
              isCompactLandscape ? 'h-12 w-12' : 'h-13 w-13'
            } ${
              hud.narutoCooldown <= 0
                ? 'bg-orange-500/95 text-slate-950 border-amber-200'
                : 'bg-[#191614]/72 text-[#8f867b] border-white/12'
            }`}
          >
            <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="text-[10px] font-bold leading-none mt-0.5">Naruto</span>
            {hud.narutoCooldown > 0 && (
              <div
                className="absolute bottom-0 left-0 h-1 bg-orange-400"
                style={{ width: `${Math.round((1 - hud.narutoCooldown) * 100)}%` }}
              />
            )}
          </button>
        )}

        <div className="flex flex-col gap-2 pb-0.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTossSnack();
            }}
            disabled={hud.snackCooldown > 0}
            aria-label="Toss Snack Distraction"
            className={`relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border shadow-lg active:scale-95 transition-transform touch-none ${
              isCompactLandscape ? 'h-12 w-12' : 'h-13 w-13'
            } ${
              hud.snackCooldown <= 0
                ? 'bg-emerald-500/95 text-slate-950 border-emerald-200'
                : 'bg-[#191614]/72 text-[#8f867b] border-white/12'
            }`}
          >
            <Cookie className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="text-[10px] font-bold leading-none mt-0.5">Snack</span>
            {hud.snackCooldown > 0 && (
              <div
                className="absolute bottom-0 left-0 h-1 bg-emerald-400"
                style={{ width: `${Math.round((1 - hud.snackCooldown) * 100)}%` }}
              />
            )}
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onDash();
            }}
            disabled={hud.dashCooldown > 0}
            aria-label="Dad Dash"
            className={`relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border shadow-lg active:scale-95 transition-transform touch-none ${
              isCompactLandscape ? 'h-12 w-12' : 'h-13 w-13'
            } ${
              hud.dashCooldown <= 0
                ? 'bg-sky-400/95 text-slate-950 border-sky-100'
                : 'bg-[#191614]/72 text-[#8f867b] border-white/12'
            }`}
          >
            <Wind className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="text-[10px] font-bold leading-none mt-0.5">Dash</span>
            {hud.dashCooldown > 0 && (
              <div
                className="absolute bottom-0 left-0 h-1 bg-sky-400"
                style={{ width: `${Math.round((1 - hud.dashCooldown) * 100)}%` }}
              />
            )}
          </button>
        </div>

        {/* Big Primary Context Action Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onPrimaryAction();
          }}
          disabled={!hasAction}
          aria-label={hud.contextLabel || 'Interact'}
          className={`flex flex-col items-center justify-center rounded-full border-2 shadow-xl active:scale-95 transition-transform touch-none ${
            isCompactLandscape ? 'h-[68px] w-[68px]' : 'h-20 w-20'
          } ${
            hasAction
              ? isComputerAction
                ? 'bg-sky-400 text-slate-950 border-sky-100'
                : 'bg-amber-400 text-slate-950 border-amber-100'
              : 'bg-[#191614]/72 text-[#8c8277] border-white/15'
          }`}
        >
          {isComputerAction ? (
            <Monitor className={isCompactLandscape ? 'h-5 w-5 shrink-0' : 'h-6 w-6 shrink-0'} />
          ) : (
            <Hand className={isCompactLandscape ? 'h-5 w-5 shrink-0' : 'h-6 w-6 shrink-0'} />
          )}
          <span className="mt-0.5 max-w-[60px] truncate text-[10px] sm:text-[11px] font-bold leading-tight">
            {shortLabel}
          </span>
        </button>
      </div>
    </div>
  );
};
