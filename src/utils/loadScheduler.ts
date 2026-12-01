const HONEYMOON_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600&family=Playfair+Display:wght@500;700&display=swap';
const ARCGIS_ORIGIN = 'https://server.arcgisonline.com';
const CATS_MODULE_URL = 'https://loiclovitana.github.io/mashajs/lib/cats.js';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformationLike;
}

let honeymoonAssetsPreloaded = false;
let catsLoadPromise: Promise<void> | null = null;

/**
 * Returns true when the browser reports Save-Data or a slow 2G connection.
 */
export function isConstrainedConnection(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as NavigatorWithConnection).connection;
  if (!conn) return false;
  return (
    Boolean(conn.saveData) ||
    conn.effectiveType === 'slow-2g' ||
    conn.effectiveType === '2g'
  );
}

/**
 * Runs a callback during browser idle time, with a safe setTimeout fallback.
 */
export function scheduleIdle(callback: () => void, timeoutMs = 2000): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const win = window as Window & {
    requestIdleCallback?: (
      cb: () => void,
      options?: { timeout: number }
    ) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(callback, { timeout: timeoutMs });
    return () => {
      win.cancelIdleCallback?.(id);
    };
  }

  const timerId = window.setTimeout(callback, 150);
  return () => {
    window.clearTimeout(timerId);
  };
}

/**
 * Waits for Stage 1 (main page critical resources + initial paint) to complete,
 * with a bounded fallback timeout so a slow external asset never stalls Stage 2.
 */
export function waitForMainPageReady(
  onReady: () => void,
  maxWaitMs = 3500
): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let settled = false;
  let rafId = 0;

  const finish = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(fallbackTimer);
    window.removeEventListener('load', handleLoad);
    rafId = window.requestAnimationFrame(() => {
      onReady();
    });
  };

  const handleLoad = () => {
    finish();
  };

  const fallbackTimer = window.setTimeout(finish, maxWaitMs);

  if (document.readyState === 'complete') {
    finish();
  } else {
    window.addEventListener('load', handleLoad, { once: true });
  }

  return () => {
    settled = true;
    window.clearTimeout(fallbackTimer);
    window.removeEventListener('load', handleLoad);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
  };
}

/**
 * Loads non-critical fonts and connection hints needed only by Stage 2 (Honeymoon).
 */
export function preloadHoneymoonAssets(): void {
  if (honeymoonAssetsPreloaded || typeof document === 'undefined') return;
  honeymoonAssetsPreloaded = true;

  if (!document.querySelector(`link[rel="preconnect"][href="${ARCGIS_ORIGIN}"]`)) {
    const preconnect = document.createElement('link');
    preconnect.rel = 'preconnect';
    preconnect.href = ARCGIS_ORIGIN;
    preconnect.crossOrigin = 'anonymous';
    document.head.appendChild(preconnect);
  }

  if (!document.querySelector(`link[href="${HONEYMOON_FONTS_HREF}"]`)) {
    const fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.href = HONEYMOON_FONTS_HREF;
    document.head.appendChild(fontLink);
  }
}

/**
 * Loads Stage 3 (cats overlay) once, after the main page and honeymoon section have loaded.
 */
export function loadCats(): Promise<void> {
  if (catsLoadPromise) return catsLoadPromise;

  catsLoadPromise = (async () => {
    try {
      const mod = (await import(/* @vite-ignore */ CATS_MODULE_URL)) as {
        createCats?: (options: {
          size: number;
          minWidth: number;
          zIndex: number;
          cats: Array<{ sprite: string; personality: string }>;
        }) => void;
      };

      mod.createCats?.({
        size: 120,
        minWidth: 300,
        zIndex: 900,
        cats: [
          { sprite: 'opale', personality: 'chaser' },
          { sprite: 'masha', personality: 'wanderer' },
        ],
      });
    } catch {
      // Non-critical decorative enhancement: fail silently if offline or blocked.
    }
  })();

  return catsLoadPromise;
}
