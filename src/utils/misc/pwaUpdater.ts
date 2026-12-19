const MIN_UPDATE_CHECK_INTERVAL_MS = 30_000;
const PERIODIC_UPDATE_INTERVAL_MS = 15 * 60 * 1000;
const RELOAD_COOLDOWN_MS = 60_000;
const VERSION_RELOAD_STORAGE_KEY = 'edziban_version_reload';

export interface InitPwaUpdaterOptions {
  currentVersion?: number;
  versionUrl?: string;
  onReload?: () => void;
}

async function clearRuntimeCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const keys = await window.caches.keys();
    await Promise.all(keys.map((key) => window.caches.delete(key)));
  } catch {
    // Ignore CacheStorage restrictions
  }
}

function wasRecentlyReloadedFor(keyValue: string): boolean {
  try {
    const raw = window.sessionStorage.getItem(VERSION_RELOAD_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { key?: string; at?: number };
    return parsed.key === keyValue && Date.now() - (parsed.at ?? 0) < RELOAD_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function markReloadedFor(keyValue: string): void {
  try {
    window.sessionStorage.setItem(
      VERSION_RELOAD_STORAGE_KEY,
      JSON.stringify({ key: keyValue, at: Date.now() }),
    );
  } catch {
    // Ignore storage failures
  }
}

/**
 * Checks `/version.json` against the integer `__APP_VERSION__` baked into this bundle
 * (plus service-worker & Vite preload fallbacks) whenever the user opens or resumes the app,
 * clearing stale PWA caches and reloading automatically when a newer build is deployed.
 */
export function initPwaUpdater(options: InitPwaUpdaterOptions = {}): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const currentVersion =
    options.currentVersion ?? (typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 0);
  const versionUrl = options.versionUrl ?? '/version.json';
  const reload =
    options.onReload ??
    (() => {
      window.location.reload();
    });

  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  const hadController = Boolean(sw?.controller);
  let hasReloaded = false;
  let lastCheckAt = 0;

  const triggerReloadOnce = async (cooldownKey?: string) => {
    if (hasReloaded) return;
    if (cooldownKey && wasRecentlyReloadedFor(cooldownKey)) return;
    hasReloaded = true;
    if (cooldownKey) markReloadedFor(cooldownKey);
    await clearRuntimeCaches();
    reload();
  };

  const handlePreloadError = (event: Event) => {
    event.preventDefault?.();
    void triggerReloadOnce('chunk');
  };

  window.addEventListener('vite:preloadError', handlePreloadError);

  const activateWaitingWorker = (registration: ServiceWorkerRegistration | undefined) => {
    const waiting = registration?.waiting;
    if (waiting && hadController) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  };

  const checkServerVersion = async (): Promise<void> => {
    if (!currentVersion || typeof fetch !== 'function') return;
    try {
      const separator = versionUrl.includes('?') ? '&' : '?';
      const response = await fetch(`${versionUrl}${separator}t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!response.ok) return;
      const data = (await response.json()) as { version?: unknown };
      if (typeof data?.version !== 'number' || !Number.isInteger(data.version)) return;
      if (data.version === currentVersion) return;

      if (sw && typeof sw.getRegistration === 'function') {
        try {
          const reg = await sw.getRegistration();
          if (reg) {
            activateWaitingWorker(reg);
            if (typeof reg.update === 'function') {
              await reg.update();
              activateWaitingWorker(reg);
            }
          }
        } catch {
          // Proceed with cache clear + reload even if SW update throws
        }
      }

      await triggerReloadOnce(`v:${data.version}`);
    } catch {
      // Offline or transient network error — keep current session running
    }
  };

  const checkForUpdates = (force = false) => {
    const now = Date.now();
    if (!force && now - lastCheckAt < MIN_UPDATE_CHECK_INTERVAL_MS) return;
    lastCheckAt = now;

    void checkServerVersion();

    if (sw && typeof sw.getRegistration === 'function') {
      void sw
        .getRegistration()
        .then((registration) => {
          if (!registration) return;
          activateWaitingWorker(registration);
          if (typeof registration.update === 'function') {
            return registration.update().then(() => {
              activateWaitingWorker(registration);
            });
          }
          return undefined;
        })
        .catch(() => undefined);
    }
  };

  const handleControllerChange = () => {
    if (!hadController) return;
    void triggerReloadOnce('sw');
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      checkForUpdates();
    }
  };
  const handleOnlineOrFocus = () => checkForUpdates();

  sw?.addEventListener('controllerchange', handleControllerChange);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('focus', handleOnlineOrFocus);
  window.addEventListener('online', handleOnlineOrFocus);

  const intervalId = window.setInterval(() => checkForUpdates(), PERIODIC_UPDATE_INTERVAL_MS);

  checkForUpdates(true);

  return () => {
    window.removeEventListener('vite:preloadError', handlePreloadError);
    sw?.removeEventListener('controllerchange', handleControllerChange);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('focus', handleOnlineOrFocus);
    window.removeEventListener('online', handleOnlineOrFocus);
    window.clearInterval(intervalId);
  };
}
