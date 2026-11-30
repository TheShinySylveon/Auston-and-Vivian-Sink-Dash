import React, { useState } from 'react';
import { Maximize2, RotateCw } from 'lucide-react';

interface OrientationGateProps {
  visible: boolean;
  onRequestLandscape: () => Promise<boolean>;
}

export const OrientationGate: React.FC<OrientationGateProps> = ({
  visible,
  onRequestLandscape,
}) => {
  const [manualHint, setManualHint] = useState(false);

  if (!visible) return null;

  const handleLockClick = async () => {
    const locked = await onRequestLandscape();
    if (!locked) {
      setManualHint(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotate-landscape-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#15110f] px-6 py-8 text-center"
      style={{
        paddingTop: 'max(2rem, env(safe-area-inset-top))',
        paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="flex w-full max-w-xs flex-col items-center">
        {/* Animated Phone-to-Landscape Diagram */}
        <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl bg-white/5 border border-white/10">
          <div className="animate-rotate-phone flex h-16 w-10 flex-col items-center justify-between rounded-xl border-2 border-amber-300 bg-[#231d19] p-1.5 shadow-lg">
            <span className="h-0.5 w-3 rounded-full bg-amber-300/60" />
            <RotateCw className="h-4 w-4 text-amber-300" />
            <span className="h-1 w-1 rounded-full bg-amber-300/80" />
          </div>
        </div>

        <h2
          id="rotate-landscape-title"
          className="mt-6 font-display text-2xl font-bold text-[#fffaf2]"
        >
          Rotate to Landscape
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#c9bfb4]">
          Turn your phone sideways to see the entire 3D kitchen and use dual-thumb controls without
          anything cut off.
        </p>

        <button
          type="button"
          onClick={handleLockClick}
          className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 active:scale-[0.98] transition-transform"
        >
          <Maximize2 className="h-4 w-4 shrink-0" />
          <span>Enter Landscape Fullscreen</span>
        </button>

        {manualHint && (
          <p className="mt-3 text-xs leading-relaxed text-amber-200/90">
            Your browser doesn&apos;t allow automatic rotation lock. Turn off Portrait Orientation
            Lock in your phone&apos;s quick settings and tilt sideways.
          </p>
        )}
      </div>
    </div>
  );
};
