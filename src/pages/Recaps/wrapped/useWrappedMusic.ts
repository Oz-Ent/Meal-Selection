import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getCachedRecapAudioUrl,
  isRecapAudioUnavailable,
  primeRecapAudio,
  takePrimedRecapAudio,
} from './personalityMusic';

const TARGET_VOLUME = 0.45;
const INITIAL_FADE_IN_MS = 1800;
const RESUME_FADE_IN_MS = 450;
const FADE_OUT_MS = 450;

const isJsdomEnv = () =>
  typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent ?? '');

function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

const isUnmockedJsdomAudio = (audio: HTMLAudioElement) =>
  isJsdomEnv() && typeof HTMLAudioElement !== 'undefined' && audio instanceof HTMLAudioElement;

function fadeOutAndDispose(audio: HTMLAudioElement, durationMs: number) {
  if (audio.paused || audio.volume <= 0.01 || audio.error || isUnmockedJsdomAudio(audio)) {
    try {
      if (!isUnmockedJsdomAudio(audio)) audio.pause();
      audio.removeAttribute('src');
    } catch {
      /* ignore teardown errors */
    }
    return;
  }

  const startVol = audio.volume;
  const startTime = performance.now();

  const step = () => {
    const elapsed = performance.now() - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    try {
      audio.volume = clampVolume(startVol * (1 - easeInOutSine(progress)));
    } catch {
      return;
    }

    if (progress < 1) {
      window.requestAnimationFrame(step);
      return;
    }

    try {
      audio.pause();
      audio.removeAttribute('src');
    } catch {
      /* ignore teardown errors */
    }
  };

  window.requestAnimationFrame(step);
}

export interface UseWrappedMusicOptions {
  musicUrl: string;
  preparing: boolean;
  paused: boolean;
}

export function useWrappedMusic({ musicUrl, preparing, paused }: UseWrappedMusicOptions) {
  const [muted, setMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasStartedOnceRef = useRef(false);
  const blockedByAutoplayRef = useRef(false);
  const mediaFailedRef = useRef(false);
  const shouldPlayRef = useRef(false);

  const shouldPlay = !preparing && !paused && !muted;

  useEffect(() => {
    shouldPlayRef.current = shouldPlay;
  }, [shouldPlay]);

  const cancelFade = useCallback(() => {
    if (rafRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const rampVolume = useCallback(
    (audio: HTMLAudioElement, target: number, durationMs: number, onDone?: () => void) => {
      cancelFade();

      const clampedTarget = clampVolume(target);
      const startVol = clampVolume(audio.volume);

      if (
        durationMs <= 0 ||
        isJsdomEnv() ||
        typeof window === 'undefined' ||
        typeof window.requestAnimationFrame !== 'function'
      ) {
        audio.volume = clampedTarget;
        onDone?.();
        return;
      }

      const startTime = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        audio.volume = clampVolume(startVol + (clampedTarget - startVol) * easeInOutSine(progress));
        if (progress < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          onDone?.();
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [cancelFade],
  );

  // Create and manage the audio element once ready, preferring the in-memory cached blob URL
  useEffect(() => {
    if (
      preparing ||
      typeof Audio === 'undefined' ||
      !musicUrl ||
      isRecapAudioUnavailable(musicUrl)
    ) {
      return;
    }

    const playbackSrc = getCachedRecapAudioUrl(musicUrl) ?? musicUrl;
    let audio: HTMLAudioElement;
    try {
      const primed = takePrimedRecapAudio();
      if (primed) {
        primed.pause();
        primed.src = playbackSrc;
        audio = primed;
      } else {
        audio = new Audio(playbackSrc);
      }
    } catch {
      return;
    }

    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audioRef.current = audio;
    hasStartedOnceRef.current = false;
    blockedByAutoplayRef.current = false;
    mediaFailedRef.current = false;

    const handleMediaError = () => {
      mediaFailedRef.current = true;
      blockedByAutoplayRef.current = false;
      cancelFade();
      try {
        audio.volume = 0;
        if (!isUnmockedJsdomAudio(audio)) audio.pause();
      } catch {
        /* ignore audio error cleanup */
      }
    };

    if (typeof audio.addEventListener === 'function') {
      audio.addEventListener('error', handleMediaError);
    }

    return () => {
      if (typeof audio.removeEventListener === 'function') {
        audio.removeEventListener('error', handleMediaError);
      }
      cancelFade();
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      fadeOutAndDispose(audio, FADE_OUT_MS);
    };
  }, [cancelFade, musicUrl, preparing]);

  const startPlaybackWithFade = useCallback(() => {
    const audio = audioRef.current;
    if (
      !audio ||
      !shouldPlayRef.current ||
      mediaFailedRef.current ||
      audio.error ||
      isUnmockedJsdomAudio(audio)
    ) {
      return;
    }

    const fadeDuration = hasStartedOnceRef.current ? RESUME_FADE_IN_MS : INITIAL_FADE_IN_MS;
    try {
      const playResult = audio.play();
      if (playResult && typeof playResult.then === 'function') {
        void playResult
          .then(() => {
            if (!shouldPlayRef.current || mediaFailedRef.current || audioRef.current !== audio) {
              return;
            }
            blockedByAutoplayRef.current = false;
            hasStartedOnceRef.current = true;
            rampVolume(audio, TARGET_VOLUME, fadeDuration);
          })
          .catch((err: unknown) => {
            const errName =
              typeof err === 'object' && err !== null && 'name' in err
                ? String((err as { name: unknown }).name)
                : '';
            if (errName === 'NotSupportedError' || audio.error) {
              mediaFailedRef.current = true;
              blockedByAutoplayRef.current = false;
              cancelFade();
              return;
            }
            blockedByAutoplayRef.current = true;
          });
      } else {
        blockedByAutoplayRef.current = false;
        hasStartedOnceRef.current = true;
        rampVolume(audio, TARGET_VOLUME, fadeDuration);
      }
    } catch {
      blockedByAutoplayRef.current = false;
      mediaFailedRef.current = true;
    }
  }, [cancelFade, rampVolume]);

  // Synchronize playback & fade in/out with preparing/paused/muted state
  useEffect(() => {
    shouldPlayRef.current = shouldPlay;
    const audio = audioRef.current;
    if (!audio) return;

    if (shouldPlay) {
      startPlaybackWithFade();
      return;
    }

    if (!audio.paused) {
      rampVolume(audio, 0, FADE_OUT_MS, () => {
        if (!shouldPlayRef.current) {
          audio.pause();
        }
      });
    } else {
      cancelFade();
      audio.volume = 0;
    }
  }, [cancelFade, rampVolume, shouldPlay, startPlaybackWithFade]);

  // Pre-unlock audio if user taps while still preparing, and unlock blocked autoplay on real tap/click gestures (iOS requires click/touchend)
  useEffect(() => {
    if (preparing) {
      const handleEarlyTap = () => primeRecapAudio();
      window.addEventListener('click', handleEarlyTap, { passive: true });
      window.addEventListener('touchend', handleEarlyTap, { passive: true });
      window.addEventListener('keydown', handleEarlyTap);
      return () => {
        window.removeEventListener('click', handleEarlyTap);
        window.removeEventListener('touchend', handleEarlyTap);
        window.removeEventListener('keydown', handleEarlyTap);
      };
    }

    if (!shouldPlay) return;
    const handleUnlock = () => {
      if (blockedByAutoplayRef.current && shouldPlayRef.current) {
        startPlaybackWithFade();
      }
    };
    window.addEventListener('click', handleUnlock, { passive: true });
    window.addEventListener('touchend', handleUnlock, { passive: true });
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock);
    return () => {
      window.removeEventListener('click', handleUnlock);
      window.removeEventListener('touchend', handleUnlock);
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, [preparing, shouldPlay, startPlaybackWithFade]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  return {
    muted,
    toggleMute,
    musicUrl,
  };
}
