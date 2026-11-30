// Cross-browser Fullscreen + Screen Orientation helpers for mobile phones & tablets.
// Handles standard, WebKit (Safari/iPadOS), Gecko, and legacy vendor APIs safely.

interface FullscreenElementExt extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

interface DocumentFullscreenExt extends Document {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
}

interface ScreenOrientationExt {
  lock?: (orientation: string) => Promise<void>;
  unlock?: () => void;
}

interface ScreenLegacyExt extends Screen {
  lockOrientation?: (orientation: string | string[]) => boolean;
  webkitLockOrientation?: (orientation: string | string[]) => boolean;
  mozLockOrientation?: (orientation: string | string[]) => boolean;
  unlockOrientation?: () => boolean;
}

export function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as DocumentFullscreenExt;
  return (
    doc.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement ||
    null
  );
}

export function isFullscreenActive(): boolean {
  return Boolean(getFullscreenElement());
}

export function isNativeFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as DocumentFullscreenExt;
  const el = document.documentElement as FullscreenElementExt;

  const hasMethod = Boolean(
    el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen
  );
  if (!hasMethod) return false;

  // Respect iframe / browser policy flags when explicitly false
  if (doc.fullscreenEnabled === false) return false;
  if (doc.webkitFullscreenEnabled === false) return false;
  if (doc.mozFullScreenEnabled === false) return false;
  if (doc.msFullscreenEnabled === false) return false;

  return true;
}

export function addFullscreenChangeListener(listener: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const events = [
    'fullscreenchange',
    'webkitfullscreenchange',
    'mozfullscreenchange',
    'MSFullscreenChange',
  ];
  events.forEach((evt) => document.addEventListener(evt, listener));
  return () => {
    events.forEach((evt) => document.removeEventListener(evt, listener));
  };
}

export async function enterFullscreenSafe(
  target: HTMLElement = document.documentElement
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (isFullscreenActive()) return true;

  const el = target as FullscreenElementExt;

  try {
    if (el.requestFullscreen) {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } catch (err) {
        // Some older Android WebViews / Firefox builds throw TypeError on options dict
        if (err instanceof TypeError) {
          await el.requestFullscreen();
        } else {
          throw err;
        }
      }
      return isFullscreenActive();
    }

    if (el.webkitRequestFullscreen) {
      await Promise.resolve(el.webkitRequestFullscreen());
      return isFullscreenActive();
    }

    if (el.mozRequestFullScreen) {
      await Promise.resolve(el.mozRequestFullScreen());
      return isFullscreenActive();
    }

    if (el.msRequestFullscreen) {
      await Promise.resolve(el.msRequestFullscreen());
      return isFullscreenActive();
    }
  } catch {
    return false;
  }

  return false;
}

export async function exitFullscreenSafe(): Promise<void> {
  if (typeof document === 'undefined') return;
  const doc = document as DocumentFullscreenExt;

  try {
    const orientation = screen.orientation as ScreenOrientationExt | undefined;
    orientation?.unlock?.();
    const legacyScreen = screen as ScreenLegacyExt;
    legacyScreen.unlockOrientation?.();
  } catch {
    // Ignore orientation unlock restrictions
  }

  if (!isFullscreenActive()) return;

  try {
    if (doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitExitFullscreen) {
      await Promise.resolve(doc.webkitExitFullscreen());
    } else if (doc.mozCancelFullScreen) {
      await Promise.resolve(doc.mozCancelFullScreen());
    } else if (doc.msExitFullscreen) {
      await Promise.resolve(doc.msExitFullscreen());
    }
  } catch {
    // Ignore exit errors
  }
}

function isCurrentlyLandscape(): boolean {
  if (typeof window === 'undefined') return true;
  const w = window.visualViewport?.width || window.innerWidth;
  const h = window.visualViewport?.height || window.innerHeight;
  if (w > h) return true;
  const type = screen.orientation?.type;
  return Boolean(type && type.startsWith('landscape'));
}

async function tryLockOrientationOnce(): Promise<boolean> {
  const orientation = screen.orientation as ScreenOrientationExt | undefined;
  if (orientation?.lock) {
    try {
      await orientation.lock('landscape');
      return true;
    } catch {
      try {
        await orientation.lock('landscape-primary');
        return true;
      } catch {
        // Fall through to legacy check
      }
    }
  }

  const legacyScreen = screen as ScreenLegacyExt;
  try {
    if (legacyScreen.lockOrientation?.('landscape')) return true;
    if (legacyScreen.webkitLockOrientation?.('landscape')) return true;
    if (legacyScreen.mozLockOrientation?.('landscape')) return true;
  } catch {
    // Unsupported or blocked
  }

  return false;
}

function waitForLandscapeSettled(timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (isCurrentlyLandscape()) {
      resolve(true);
      return;
    }

    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
      screen.orientation?.removeEventListener?.('change', check);
      clearTimeout(timer);
      resolve(ok);
    };

    const check = () => {
      if (isCurrentlyLandscape()) finish(true);
    };

    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    screen.orientation?.addEventListener?.('change', check);

    const timer = window.setTimeout(() => {
      finish(isCurrentlyLandscape());
    }, timeoutMs);
  });
}

export interface LandscapeFullscreenResult {
  nativeFullscreen: boolean;
  nativeLandscape: boolean;
}

/**
 * Attempts native fullscreen + landscape screen orientation lock with cross-browser
 * fallbacks and retry timing for Android Chrome / Samsung Internet / Firefox Mobile.
 */
export async function requestNativeLandscapeFullscreen(
  target: HTMLElement = document.documentElement
): Promise<LandscapeFullscreenResult> {
  const nativeFullscreen = await enterFullscreenSafe(target);

  // Attempt orientation lock right away while gesture activation is fresh
  let lockReportedOk = await tryLockOrientationOnce();

  // Android Chrome sometimes rejects orientation.lock until fullscreen settles (~100ms)
  if (!lockReportedOk && nativeFullscreen && !isCurrentlyLandscape()) {
    await new Promise((r) => window.setTimeout(r, 110));
    lockReportedOk = await tryLockOrientationOnce();
  }

  // Give the browser a brief moment to reflow dimensions after rotation lock
  const nativeLandscape = lockReportedOk
    ? await waitForLandscapeSettled(260)
    : isCurrentlyLandscape();

  return {
    nativeFullscreen: isFullscreenActive() || nativeFullscreen,
    nativeLandscape,
  };
}
