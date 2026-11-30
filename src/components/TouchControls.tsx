import React, { useRef, useState } from 'react';
import { Cookie, Hand, Monitor, Wind } from 'lucide-react';
import { ContextActionKind, HudSnapshot } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot;
  onMoveInput: (x: number, y: number) => void;
  onPrimaryAction: () => void;
  onTossSnack: () => void;
  onDash: () => void;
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

const JOYSTICK_MAX_RADIUS = 44;

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  onMoveInput,
  onPrimaryAction,
  onTossSnack,
  onDash,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  if (hud.phase !== 'playing') return null;

  const updateStickFromClientPoint = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > JOYSTICK_MAX_RADIUS) {
      dx = (dx / dist) * JOYSTICK_MAX_RADIUS;
      dy = (dy / dist) * JOYSTICK_MAX_RADIUS;
    }

    setKnobOffset({ x: dx, y: dy });

    // Apply small 12% deadzone for steady control
    const normX = dx / JOYSTICK_MAX_RADIUS;
    const normY = dy / JOYSTICK_MAX_RADIUS;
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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{ WebkitTouchCallout: 'none' }}
    >
      {/* Left-Thumb Virtual Analog Joystick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Move Auston joystick"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickRelease}
        onPointerCancel={handleStickRelease}
        className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full bg-[#191614]/78 border-2 border-white/18 shadow-xl"
      >
        {/* Subtle cardinal direction ticks */}
        <span className="pointer-events-none absolute top-2.5 h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="pointer-events-none absolute bottom-2.5 h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="pointer-events-none absolute right-2.5 h-1.5 w-1.5 rounded-full bg-white/25" />

        {/* Draggable Thumb Knob */}
        <div
          className={`pointer-events-none h-12 w-12 rounded-full border-2 shadow-lg transition-colors ${
            isDragging
              ? 'bg-amber-400 border-amber-100'
              : 'bg-[#f4ede4]/90 border-white/60'
          }`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Right-Thumb Ergonomic Action Cluster */}
      <div className="pointer-events-auto flex items-end gap-2.5">
        {/* Stacked Secondary Buttons: Snack + Dash */}
        <div className="flex flex-col gap-2.5 pb-1">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTossSnack();
            }}
            disabled={hud.snackCooldown > 0}
            aria-label="Toss Snack Distraction"
            className={`relative overflow-hidden flex h-13 w-13 flex-col items-center justify-center rounded-2xl border shadow-lg active:scale-95 transition-transform touch-none ${
              hud.snackCooldown <= 0
                ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                : 'bg-[#191614]/85 text-[#8f867b] border-white/12'
            }`}
          >
            <Cookie className="h-5 w-5" />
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
            className={`relative overflow-hidden flex h-13 w-13 flex-col items-center justify-center rounded-2xl border shadow-lg active:scale-95 transition-transform touch-none ${
              hud.dashCooldown <= 0
                ? 'bg-sky-400 text-slate-950 border-sky-100'
                : 'bg-[#191614]/85 text-[#8f867b] border-white/12'
            }`}
          >
            <Wind className="h-5 w-5" />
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
          className={`flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 shadow-xl active:scale-95 transition-transform touch-none ${
            hasAction
              ? isComputerAction
                ? 'bg-sky-400 text-slate-950 border-sky-100'
                : 'bg-amber-400 text-slate-950 border-amber-100'
              : 'bg-[#191614]/82 text-[#8c8277] border-white/15'
          }`}
        >
          {isComputerAction ? (
            <Monitor className="h-6 w-6 shrink-0" />
          ) : (
            <Hand className="h-6 w-6 shrink-0" />
          )}
          <span className="mt-0.5 max-w-[68px] truncate text-[11px] font-bold leading-tight">
            {shortLabel}
          </span>
        </button>
      </div>
    </div>
  );
};
