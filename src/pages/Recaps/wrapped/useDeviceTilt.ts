import { useCallback, useEffect, useState } from 'react';

type SensorPermissionState = 'unknown' | 'prompting' | 'granted' | 'denied';

type PermissionCapableEvent = {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

let permissionState: SensorPermissionState = 'unknown';
const permissionListeners = new Set<() => void>();

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function getRequestableApis(): PermissionCapableEvent[] {
  const apis: PermissionCapableEvent[] = [];
  if (typeof DeviceOrientationEvent !== 'undefined') {
    const api = DeviceOrientationEvent as unknown as PermissionCapableEvent;
    if (typeof api.requestPermission === 'function') apis.push(api);
  }
  if (typeof DeviceMotionEvent !== 'undefined') {
    const api = DeviceMotionEvent as unknown as PermissionCapableEvent;
    if (typeof api.requestPermission === 'function') apis.push(api);
  }
  return apis;
}

/**
 * Subscribe to run a callback when iOS motion/orientation access transitions to granted,
 * allowing listeners registered before the prompt to re-attach cleanly in WebKit.
 */
export function onSensorPermissionGranted(listener: () => void): () => void {
  permissionListeners.add(listener);
  return () => {
    permissionListeners.delete(listener);
  };
}

/**
 * Requests iOS Motion & Orientation access synchronously within the calling user gesture
 * (`click` or `touchend`). Retries safely if a prior call ran outside an activation gesture.
 */
export function requestDeviceSensorPermissions(): Promise<'granted' | 'denied'> {
  if (permissionState === 'granted') return Promise.resolve('granted');
  if (permissionState === 'denied') return Promise.resolve('denied');

  const apis = getRequestableApis();
  if (apis.length === 0) {
    permissionState = 'granted';
    return Promise.resolve('granted');
  }
  if (permissionState === 'prompting') {
    return Promise.resolve('denied');
  }

  permissionState = 'prompting';

  // Invoke every requestPermission() synchronously in the same click/touchend stack frame
  const calls = apis.map((api) => {
    try {
      return api.requestPermission!();
    } catch (err) {
      return Promise.reject(err);
    }
  });

  return Promise.allSettled(calls).then((results) => {
    const anyGranted = results.some(
      (res) => res.status === 'fulfilled' && res.value === 'granted',
    );
    const anyExplicitlyDenied = results.some(
      (res) => res.status === 'fulfilled' && res.value === 'denied',
    );

    if (anyGranted) {
      permissionState = 'granted';
      permissionListeners.forEach((cb) => cb());
      return 'granted';
    }

    permissionState = anyExplicitlyDenied ? 'denied' : 'unknown';
    return 'denied';
  });
}

/** Test-only helper to reset cached iOS sensor permission state between tests. */
export function resetDeviceSensorPermissionCache(): void {
  permissionState = 'unknown';
  permissionListeners.clear();
}

export interface UseDeviceTiltOptions {
  disabled?: boolean;
  maxRx: number;
  maxRy: number;
  rxGyroFactor: number;
  ryGyroFactor: number;
  rxPointerFactor: number;
  ryPointerFactor: number;
  maxPointerRx: number;
  maxPointerRy: number;
}

export type TiltSource = 'idle' | 'pointer' | 'gyro';

/**
 * Shared 3D card tilt hook combining pointer hover and iOS/Android `deviceorientation` tilt.
 */
export function useDeviceTilt({
  disabled = false,
  maxRx,
  maxRy,
  rxGyroFactor,
  ryGyroFactor,
  rxPointerFactor,
  ryPointerFactor,
  maxPointerRx,
  maxPointerRy,
}: UseDeviceTiltOptions) {
  const [tiltState, setTiltState] = useState<{
    rx: number;
    ry: number;
    source: TiltSource;
  }>({ rx: 0, ry: 0, source: 'idle' });

  useEffect(() => {
    if (disabled || typeof window === 'undefined') {
      return;
    }

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma === null && event.beta === null) return;
      const gamma = event.gamma ?? 0;
      const beta = event.beta ?? 45;
      const ry = clamp(gamma * ryGyroFactor, -maxRy, maxRy);
      const rx = clamp(-(beta - 45) * rxGyroFactor, -maxRx, maxRx);
      setTiltState({ rx, ry, source: 'gyro' });
    };

    const bindOrientation = () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      window.addEventListener('deviceorientation', handleOrientation);
    };

    bindOrientation();
    const unsubscribePermission = onSensorPermissionGranted(bindOrientation);

    return () => {
      unsubscribePermission();
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [disabled, maxRx, maxRy, rxGyroFactor, ryGyroFactor]);

  const updatePointerTilt = useCallback(
    (clientX: number, clientY: number, rect: DOMRect) => {
      if (disabled || rect.width <= 0 || rect.height <= 0) return;
      const px = (clientX - rect.left) / rect.width - 0.5;
      const py = (clientY - rect.top) / rect.height - 0.5;
      setTiltState({
        rx: clamp(-py * rxPointerFactor, -maxPointerRx, maxPointerRx),
        ry: clamp(px * ryPointerFactor, -maxPointerRy, maxPointerRy),
        source: 'pointer',
      });
    },
    [disabled, maxPointerRx, maxPointerRy, rxPointerFactor, ryPointerFactor],
  );

  const resetTilt = useCallback(() => {
    setTiltState({ rx: 0, ry: 0, source: 'idle' });
  }, []);

  return {
    tilt: { rx: tiltState.rx, ry: tiltState.ry },
    tiltSource: tiltState.source,
    updatePointerTilt,
    resetTilt,
  };
}
