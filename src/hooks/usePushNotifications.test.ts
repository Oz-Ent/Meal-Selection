import { act, renderHook, waitFor } from '@testing-library/react';
import { notificationService } from '../api/Services/NotificationServices';
import { usePushNotifications } from './usePushNotifications';

let mockVapidKey = 'SGVsbG8td29ybGQ';

jest.mock('../utils/misc/config', () => ({
  MEAL_APP_CORE: 'https://meal-app-core.vercel.app',
  get VAPID_PUBLIC_KEY() {
    return mockVapidKey;
  },
}));

jest.mock('../api/Services/NotificationServices', () => ({
  notificationService: {
    subscribe: jest.fn(),
    unsubscribe: jest.fn(),
  },
}));

interface MockPushSubscription {
  endpoint: string;
  toJSON: () => { endpoint: string; keys: { p256dh: string; auth: string } };
  unsubscribe: jest.Mock<Promise<boolean>, []>;
}

function createMockSubscription(endpoint = 'https://push.example.com/sub-1'): MockPushSubscription {
  return {
    endpoint,
    toJSON: () => ({
      endpoint,
      keys: {
        p256dh: 'mock-p256dh',
        auth: 'mock-auth',
      },
    }),
    unsubscribe: jest.fn().mockResolvedValue(true),
  };
}

describe('usePushNotifications', () => {
  const originalNotification = window.Notification;
  const originalPushManager = (window as unknown as Record<string, unknown>).PushManager;
  const originalServiceWorker = navigator.serviceWorker;

  let mockGetSubscription: jest.Mock;
  let mockPushSubscribe: jest.Mock;
  let mockGetRegistration: jest.Mock;
  let mockRegister: jest.Mock;
  let mockRequestPermission: jest.Mock<Promise<NotificationPermission>, []>;
  let currentPermission: NotificationPermission;

  beforeEach(() => {
    jest.clearAllMocks();
    mockVapidKey = 'SGVsbG8td29ybGQ';
    currentPermission = 'default';

    (notificationService.subscribe as jest.Mock).mockResolvedValue({ success: true });
    (notificationService.unsubscribe as jest.Mock).mockResolvedValue({ success: true });

    mockGetSubscription = jest.fn().mockResolvedValue(null);
    mockPushSubscribe = jest.fn();
    const activeRegistration = {
      active: {} as ServiceWorker,
      pushManager: {
        getSubscription: mockGetSubscription,
        subscribe: mockPushSubscribe,
      },
    };

    mockGetRegistration = jest.fn().mockResolvedValue(activeRegistration);
    mockRegister = jest.fn().mockResolvedValue(activeRegistration);
    mockRequestPermission = jest.fn().mockImplementation(async () => {
      currentPermission = 'granted';
      return 'granted';
    });

    Object.defineProperty(window, 'PushManager', {
      configurable: true,
      writable: true,
      value: function PushManager() {},
    });

    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: {
        get permission() {
          return currentPermission;
        },
        requestPermission: mockRequestPermission,
      },
    });

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: {
        getRegistration: mockGetRegistration,
        register: mockRegister,
        ready: Promise.resolve(activeRegistration),
      },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: originalNotification,
    });
    if (originalPushManager === undefined) {
      delete (window as unknown as Record<string, unknown>).PushManager;
    } else {
      Object.defineProperty(window, 'PushManager', {
        configurable: true,
        writable: true,
        value: originalPushManager,
      });
    }
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: originalServiceWorker,
    });
  });

  it('reports unsupported browsers and rejects subscribe calls', async () => {
    delete (window as unknown as Record<string, unknown>).PushManager;

    const { result } = renderHook(() => usePushNotifications());
    expect(result.current.isSupported).toBe(false);

    let ok = true;
    await act(async () => {
      ok = await result.current.subscribe();
    });

    expect(ok).toBe(false);
    expect(result.current.error).toBe('Push notifications are not supported by this browser.');
  });

  it('syncs existing subscription on mount when permission is granted', async () => {
    currentPermission = 'granted';
    const existingSub = createMockSubscription();
    mockGetSubscription.mockResolvedValue(existingSub);

    const { result } = renderHook(() => usePushNotifications());

    await waitFor(() => {
      expect(result.current.isSubscribed).toBe(true);
    });
    expect(notificationService.subscribe).toHaveBeenCalledWith({
      endpoint: 'https://push.example.com/sub-1',
      p256dh: 'mock-p256dh',
      auth: 'mock-auth',
    });
  });

  it('registers /push-sw.js when there is no active service worker registration', async () => {
    currentPermission = 'granted';
    const sub = createMockSubscription();
    mockGetRegistration.mockResolvedValueOnce(undefined);
    mockGetSubscription.mockResolvedValue(sub);

    const { result } = renderHook(() => usePushNotifications());

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('/push-sw.js', { scope: '/' });
      expect(result.current.isSubscribed).toBe(true);
    });
  });

  it('handles missing VAPID key during subscribe', async () => {
    mockVapidKey = '';
    const { result } = renderHook(() => usePushNotifications());

    let ok = true;
    await act(async () => {
      ok = await result.current.subscribe();
    });

    expect(ok).toBe(false);
    expect(result.current.error).toBe('Push notifications are not configured for this environment.');
  });

  it('handles denied and dismissed notification permissions', async () => {
    const { result } = renderHook(() => usePushNotifications());

    mockRequestPermission.mockImplementationOnce(async () => {
      currentPermission = 'denied';
      return 'denied';
    });
    let ok = true;
    await act(async () => {
      ok = await result.current.subscribe();
    });
    expect(ok).toBe(false);
    expect(result.current.permission).toBe('denied');
    expect(result.current.error).toContain('denied');

    mockRequestPermission.mockImplementationOnce(async () => {
      currentPermission = 'default';
      return 'default';
    });
    await act(async () => {
      ok = await result.current.subscribe();
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe('Notification permission was dismissed.');
  });

  it('creates a new push subscription and sends keys to the backend', async () => {
    const createdSub = createMockSubscription('https://push.example.com/new');
    mockPushSubscribe.mockResolvedValueOnce(createdSub);

    const { result } = renderHook(() => usePushNotifications());

    let ok = false;
    await act(async () => {
      ok = await result.current.subscribe();
    });

    expect(ok).toBe(true);
    expect(result.current.isSubscribed).toBe(true);
    expect(mockPushSubscribe).toHaveBeenCalledWith(
      expect.objectContaining({
        userVisibleOnly: true,
        applicationServerKey: expect.any(Uint8Array),
      }),
    );
    expect(notificationService.subscribe).toHaveBeenCalledWith({
      endpoint: 'https://push.example.com/new',
      p256dh: 'mock-p256dh',
      auth: 'mock-auth',
    });
  });

  it('syncs existing subscription explicitly and unsubscribes cleanly', async () => {
    const sub = createMockSubscription('https://push.example.com/sub-sync');
    mockGetSubscription.mockResolvedValue(sub);
    (notificationService.unsubscribe as jest.Mock).mockRejectedValueOnce(new Error('backend down'));

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => usePushNotifications());

    let synced = false;
    await act(async () => {
      synced = await result.current.syncExistingSubscription();
    });
    expect(synced).toBe(true);

    let unsubscribed = false;
    await act(async () => {
      unsubscribed = await result.current.unsubscribe();
    });
    expect(unsubscribed).toBe(true);
    expect(sub.unsubscribe).toHaveBeenCalled();
    expect(result.current.isSubscribed).toBe(false);

    mockGetSubscription.mockResolvedValueOnce(null);
    await act(async () => {
      synced = await result.current.syncExistingSubscription();
    });
    expect(synced).toBe(false);

    warnSpy.mockRestore();
  });
});
