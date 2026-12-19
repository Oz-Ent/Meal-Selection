import { initPwaUpdater } from './pwaUpdater';

describe('initPwaUpdater', () => {
  const originalServiceWorker = navigator.serviceWorker;
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    window.sessionStorage.clear();
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: originalServiceWorker,
    });
  });

  it('clears caches and reloads automatically when server version integer differs from currentVersion', async () => {
    const deleteCache = jest.fn().mockResolvedValue(true);
    Object.defineProperty(window, 'caches', {
      configurable: true,
      writable: true,
      value: {
        keys: jest.fn().mockResolvedValue(['workbox-precache-v2']),
        delete: deleteCache,
      },
    });

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ version: 202 }),
    }) as unknown as typeof fetch;

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    const onReload = jest.fn();
    const cleanup = initPwaUpdater({ currentVersion: 201, onReload });

    await new Promise((r) => setTimeout(r, 0));
    expect(deleteCache).toHaveBeenCalledWith('workbox-precache-v2');
    expect(onReload).toHaveBeenCalledTimes(1);
    cleanup();

    // A second init for the same server version within the cooldown window must not reload-loop
    const onReloadSecond = jest.fn();
    const cleanupSecond = initPwaUpdater({ currentVersion: 201, onReload: onReloadSecond });
    await new Promise((r) => setTimeout(r, 0));
    expect(onReloadSecond).not.toHaveBeenCalled();
    cleanupSecond();
  });

  it('does not reload when server version integer matches currentVersion', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ version: 500 }),
    }) as unknown as typeof fetch;

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    const onReload = jest.fn();
    const cleanup = initPwaUpdater({ currentVersion: 500, onReload });

    await new Promise((r) => setTimeout(r, 0));
    expect(onReload).not.toHaveBeenCalled();
    cleanup();
  });

  it('reloads on controllerchange when upgrading from an existing service worker', async () => {
    const listeners = new Map<string, Set<EventListener>>();
    const mockPostMessage = jest.fn();
    const mockUpdate = jest.fn().mockResolvedValue(undefined);
    const onReload = jest.fn();

    const mockSw = {
      controller: {} as ServiceWorker,
      getRegistration: jest.fn().mockResolvedValue({
        waiting: { postMessage: mockPostMessage },
        update: mockUpdate,
      }),
      addEventListener: jest.fn((event: string, cb: EventListener) => {
        if (!listeners.has(event)) listeners.set(event, new Set());
        listeners.get(event)!.add(cb);
      }),
      removeEventListener: jest.fn((event: string, cb: EventListener) => {
        listeners.get(event)?.delete(cb);
      }),
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: mockSw,
    });

    const cleanup = initPwaUpdater({ currentVersion: 0, onReload });

    await Promise.resolve();
    await Promise.resolve();
    expect(mockPostMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(mockUpdate).toHaveBeenCalledTimes(1);

    listeners.get('controllerchange')?.forEach((cb) => cb(new Event('controllerchange')));
    await new Promise((r) => setTimeout(r, 0));
    expect(onReload).toHaveBeenCalledTimes(1);

    listeners.get('controllerchange')?.forEach((cb) => cb(new Event('controllerchange')));
    await new Promise((r) => setTimeout(r, 0));
    expect(onReload).toHaveBeenCalledTimes(1);

    cleanup();
  });

  it('does not reload on first service worker install (no prior controller)', () => {
    const listeners = new Map<string, Set<EventListener>>();
    const onReload = jest.fn();

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: {
        controller: null,
        getRegistration: jest.fn().mockResolvedValue(undefined),
        addEventListener: jest.fn((event: string, cb: EventListener) => {
          if (!listeners.has(event)) listeners.set(event, new Set());
          listeners.get(event)!.add(cb);
        }),
        removeEventListener: jest.fn(),
      },
    });

    const cleanup = initPwaUpdater({ currentVersion: 0, onReload });
    listeners.get('controllerchange')?.forEach((cb) => cb(new Event('controllerchange')));
    expect(onReload).not.toHaveBeenCalled();
    cleanup();
  });

  it('guards vite:preloadError reloads with a short sessionStorage cooldown', async () => {
    const onReload = jest.fn();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    const cleanup = initPwaUpdater({ currentVersion: 0, onReload });

    window.dispatchEvent(new Event('vite:preloadError'));
    window.dispatchEvent(new Event('vite:preloadError'));
    await new Promise((r) => setTimeout(r, 0));
    expect(onReload).toHaveBeenCalledTimes(1);

    cleanup();
  });
});
