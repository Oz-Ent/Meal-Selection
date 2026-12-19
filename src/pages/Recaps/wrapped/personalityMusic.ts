import type { TastePersonality } from '../../../api/Services/TasteProfileServices';
import { normalizePersonalityKey } from '../recapUtils';

const AUDIO_PRELOAD_TIMEOUT_MS = 4500;

/**
 * Direct mapping from each taste personality to its background track URL.
 * Replace the temporary Supabase Storage URLs below with the final track URLs.
 */
export const PERSONALITY_MUSIC_URLS: Record<TastePersonality, string> = {
  BALANCED:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/ESSENCE.mp3',
  EXPLORER:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/EXPLORER.mp3',
  ADVENTUROUS:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/EXPLORER.mp3',
  LOYALIST:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/ESSENCE.mp3',
  COMFORT_SEEKER:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/COMFORT_SEEKER.m4a',
  PROTEIN_LOVER:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/PROTEIN_LOVER.mp3',
  HEALTH_CONSCIOUS:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/HEALTH_CONSCIOUS.mp3',
  SPICE_CHASER:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/HEAVY_EATER.m4a',
  HEAVY_EATER:
    'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/recapAudio/HEAVY_EATER.m4a',
};

export const DEFAULT_RECAP_MUSIC_URL = PERSONALITY_MUSIC_URLS.BALANCED;

/** Maps remote track URL -> in-memory object URL (`blob:...`) once fetched. */
const preloadedAudioUrls = new Map<string, string>();
const inFlightAudioPreloads = new Map<string, Promise<string | null>>();
/** Tracks URLs whose prefetch definitively returned a missing/invalid resource (400/404/410 or non-audio body). */
const failedAudioUrls = new Set<string>();
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
let primedAudioElement: HTMLAudioElement | null = null;

const isJsdomEnv = () =>
  typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent ?? '');

/** Resolves the configured background music URL for the viewer's taste personality. */
export function resolveRecapMusicUrl(
  personalityKey?: string | null,
  explicitUrl?: string | null,
): string {
  if (explicitUrl && explicitUrl.trim()) {
    return explicitUrl.trim();
  }

  const normalized = normalizePersonalityKey(personalityKey) as TastePersonality | '';
  if (normalized && normalized in PERSONALITY_MUSIC_URLS) {
    return PERSONALITY_MUSIC_URLS[normalized];
  }
  return DEFAULT_RECAP_MUSIC_URL;
}

/** Returns the in-memory `blob:` URL for `url` if already preloaded. */
export function getCachedRecapAudioUrl(url?: string | null): string | null {
  if (!url) return null;
  return preloadedAudioUrls.get(url) ?? null;
}

/** Returns true if prefetch confirmed this track URL is missing or unreadable (e.g. 404). */
export function isRecapAudioUnavailable(url?: string | null): boolean {
  return Boolean(url && failedAudioUrls.has(url));
}

/** Fetches the personality track into memory (`Blob` -> `objectURL`) before playback starts. */
export function prefetchRecapAudio(url?: string | null): Promise<string | null> {
  if (!url || isJsdomEnv() || typeof fetch !== 'function') {
    return Promise.resolve(getCachedRecapAudioUrl(url));
  }

  if (failedAudioUrls.has(url)) {
    return Promise.resolve(null);
  }

  const cached = preloadedAudioUrls.get(url);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightAudioPreloads.get(url);
  if (pending) return pending;

  const task = (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId =
      controller && typeof window !== 'undefined'
        ? window.setTimeout(() => controller.abort(), AUDIO_PRELOAD_TIMEOUT_MS)
        : null;

    try {
      const response = await fetch(
        url,
        controller ? { signal: controller.signal } : undefined,
      );
      if (!response.ok) {
        if (response.status === 400 || response.status === 404 || response.status === 410) {
          failedAudioUrls.add(url);
        }
        return null;
      }

      const contentType = response.headers?.get?.('content-type')?.toLowerCase() ?? '';
      if (
        contentType &&
        (contentType.startsWith('text/') ||
          contentType.includes('json') ||
          contentType.includes('xml'))
      ) {
        failedAudioUrls.add(url);
        return null;
      }

      const blob = await response.blob();
      const blobType = blob?.type?.toLowerCase() ?? '';
      if (
        !blob ||
        blob.size === 0 ||
        blobType.startsWith('text/') ||
        blobType.includes('json') ||
        typeof URL.createObjectURL !== 'function'
      ) {
        return null;
      }

      const objectUrl = URL.createObjectURL(blob);
      preloadedAudioUrls.set(url, objectUrl);
      return objectUrl;
    } catch {
      return null;
    } finally {
      if (timeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(timeoutId);
      }
      inFlightAudioPreloads.delete(url);
    }
  })();

  inFlightAudioPreloads.set(url, task);
  return task;
}

/**
 * Unlocks an HTMLAudioElement inside a direct `click`/`touchend` gesture (required on iOS Safari
 * when the real track URL finishes loading asynchronously).
 */
export function primeRecapAudio(): void {
  if (isJsdomEnv() || typeof Audio === 'undefined') return;
  try {
    const audio = primedAudioElement ?? new Audio(SILENT_WAV_DATA_URI);
    primedAudioElement = audio;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      void playPromise
        .then(() => {
          if (primedAudioElement === audio) {
            audio.pause();
          }
        })
        .catch(() => {
          if (primedAudioElement === audio) {
            primedAudioElement = null;
          }
        });
    } else {
      audio.pause();
    }
  } catch {
    primedAudioElement = null;
  }
}

/** Transfers ownership of the pre-unlocked Audio element, if one was primed in a user tap. */
export function takePrimedRecapAudio(): HTMLAudioElement | null {
  const audio = primedAudioElement;
  primedAudioElement = null;
  return audio;
}

/** Test-only helper to clear cached audio object URLs. */
export function resetRecapAudioCache(): void {
  if (typeof URL.revokeObjectURL === 'function') {
    for (const objectUrl of preloadedAudioUrls.values()) {
      URL.revokeObjectURL(objectUrl);
    }
  }
  preloadedAudioUrls.clear();
  inFlightAudioPreloads.clear();
  failedAudioUrls.clear();
  primedAudioElement = null;
}
