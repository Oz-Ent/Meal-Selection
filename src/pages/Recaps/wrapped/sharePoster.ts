import { BRAND } from './palettes';
import { formatCount, ordinal, type WrappedSummary } from './wrappedData';

const W = 1080;
const H = 1920;
const FONT = 'Poppins, Inter, sans-serif';

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

function drawWeave(ctx: CanvasRenderingContext2D, y: number, height: number) {
  const pattern: Array<[string, number]> = [
    [BRAND.plantain, 68],
    ['#0B0B0B', 12],
    [BRAND.pepper, 36],
    ['#0B0B0B', 12],
    [BRAND.leaf, 76],
    [BRAND.pepper, 16],
    [BRAND.gold, 20],
    ['#0B0B0B', 12],
  ];
  let x = 0;
  let i = 0;
  while (x < W) {
    const [color, width] = pattern[i % pattern.length];
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
    x += width;
    i += 1;
  }
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  weight = 900,
): number {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${FONT}`;
  while (ctx.measureText(text).width > maxWidth && size > 28) {
    size -= 4;
    ctx.font = `${weight} ${size}px ${FONT}`;
  }
  return size;
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

/** Draws the story-sized poster (1080×1920) and resolves with a PNG blob. */
export interface PosterOptions {
  /** Photo candidates for the #1 meal, best first. */
  heroImages?: string[];
  /** Photo candidates for meals #2–#5, in order. */
  runnerImages?: string[][];
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const attempt = current ? `${current} ${word}` : word;
    if (ctx.measureText(attempt).width <= maxWidth || !current) {
      current = attempt;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = truncate(
    ctx,
    `${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`,
    maxWidth,
  );
  return kept;
}

/** Loads the first candidate that succeeds with CORS, so the canvas stays exportable. */
function loadFirstImage(urls: string[]): Promise<HTMLImageElement | null> {
  return urls.reduce<Promise<HTMLImageElement | null>>(
    (found, url) =>
      found.then(
        (img) =>
          img ??
          new Promise((resolve) => {
            const candidate = new Image();
            candidate.crossOrigin = 'anonymous';
            const timer = window.setTimeout(() => resolve(null), 6000);
            candidate.onload = () => {
              window.clearTimeout(timer);
              resolve(candidate);
            };
            candidate.onerror = () => {
              window.clearTimeout(timer);
              resolve(null);
            };
            candidate.src = url;
          }),
      ),
    Promise.resolve(null),
  );
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  size: number,
) {
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - side) / 2;
  const sy = (img.naturalHeight - side) / 2;
  ctx.drawImage(img, sx, sy, side, side, x, y, size, size);
}

function drawIllustratedPlate(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.fillStyle = '#F4EEDD';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BRAND.pepper;
  ctx.beginPath();
  ctx.arc(cx - r * 0.15, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BRAND.plantain;
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.4, cy - r * 0.15, r * 0.18, r * 0.12, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BRAND.leaf;
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.2, cy + r * 0.42, r * 0.22, r * 0.09, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

export async function renderPoster(
  summary: WrappedSummary,
  options: PosterOptions = {},
): Promise<Blob> {
  try {
    await Promise.all([
      document.fonts?.load(`900 120px Poppins`),
      document.fonts?.load(`700 40px Poppins`),
    ]);
  } catch {
    /* fall back to whatever is loaded */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported on this device');

  // Background
  const bg = ctx.createRadialGradient(W / 2, 520, 80, W / 2, 700, 1300);
  bg.addColorStop(0, summary.personalityColor);
  bg.addColorStop(0.45, BRAND.deepGreen);
  bg.addColorStop(1, '#030A06');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Sun rays
  ctx.save();
  ctx.translate(W / 2, 560);
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 24; i += 1) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-60, -1400);
    ctx.lineTo(60, -1400);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawWeave(ctx, 0, 28);
  drawWeave(ctx, H - 28, 28);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Header
  ctx.fillStyle = BRAND.plantain;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(`EDZIBAN WRAPPED ${summary.year}`, W / 2, 120);

  ctx.fillStyle = BRAND.cream;
  const owner = summary.firstName
    ? `${summary.firstName.toUpperCase()}'S YEAR ON A PLATE`
    : 'MY YEAR ON A PLATE';
  fitText(ctx, owner, W - 160, 44, 700);
  ctx.fillText(owner, W / 2, 180);

  // Hero number
  if (summary.totalMeals !== null) {
    ctx.fillStyle = '#FFFFFF';
    fitText(ctx, formatCount(summary.totalMeals), W - 160, 340);
    ctx.fillText(formatCount(summary.totalMeals), W / 2, 520);
    ctx.fillStyle = BRAND.plantain;
    ctx.font = `900 64px ${FONT}`;
    ctx.fillText('PLATES CLEARED', W / 2, 600);
  }

  // Personality pill
  if (summary.personalityLabel) {
    const label = summary.personalityLabel.toUpperCase();
    ctx.font = `900 56px ${FONT}`;
    const width = Math.min(W - 160, ctx.measureText(label).width + 100);
    const x = (W - width) / 2;
    ctx.fillStyle = summary.personalityColor;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, 660, width, 104, 52);
    else ctx.rect(x, 660, width, 104);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(truncate(ctx, label, width - 60), W / 2, 732);
    if (summary.personalityTitle) {
      ctx.fillStyle = BRAND.cream;
      ctx.font = `600 38px ${FONT}`;
      ctx.fillText(truncate(ctx, `“${summary.personalityTitle}”`, W - 160), W / 2, 830);
    }
  }

  const left = 90;
  let y = 900;

  // Your #1 plate — the real photo when we have one
  const heroMeal = summary.topMeals[0];
  if (heroMeal) {
    const size = 300;
    const cx = left + size / 2;
    const cy = y + size / 2;

    const glow = ctx.createRadialGradient(cx, cy, size * 0.2, cx, cy, size * 0.75);
    glow.addColorStop(0, 'rgba(255,201,60,0.55)');
    glow.addColorStop(1, 'rgba(255,201,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - size, cy - size, size * 2, size * 2);

    const photo = await loadFirstImage(options.heroImages ?? []);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 4, 0, Math.PI * 2);
    ctx.fillStyle = '#141414';
    ctx.fill();
    ctx.restore();
    if (photo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
      ctx.clip();
      drawCover(ctx, photo, left, y, size);
      ctx.restore();
    } else {
      drawIllustratedPlate(ctx, cx, cy, size / 2);
    }

    const tx = left + size + 44;
    const tw = W - tx - left;
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND.plantain;
    ctx.font = `800 28px ${FONT}`;
    ctx.fillText('YOUR #1 PLATE', tx, y + 70);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 54px ${FONT}`;
    const lines = wrapLines(ctx, heroMeal.name, tw, 3);
    lines.forEach((line, i) => ctx.fillText(line, tx, y + 138 + i * 60));
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(`${heroMeal.count}× this year`, tx, y + 138 + lines.length * 60 + 10);
    y += size + 40;
  }

  // Runners-up, each with a little plate
  const runners = summary.topMeals.slice(1, 5);
  const runnerPhotos = await Promise.all(
    runners.map((_, i) => loadFirstImage(options.runnerImages?.[i] ?? [])),
  );
  runners.forEach((meal, i) => {
    y += 64;
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND.plantain;
    ctx.font = `900 42px ${FONT}`;
    ctx.fillText(`${i + 2}`, left, y);
    const photo = runnerPhotos[i];
    const thumb = 54;
    const tx = left + 54;
    const ty = y - 42;
    if (photo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tx + thumb / 2, ty + thumb / 2, thumb / 2, 0, Math.PI * 2);
      ctx.clip();
      drawCover(ctx, photo, tx, ty, thumb);
      ctx.restore();
    } else {
      drawIllustratedPlate(ctx, tx + thumb / 2, ty + thumb / 2, thumb / 2);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 40px ${FONT}`;
    ctx.fillText(truncate(ctx, meal.name, W - left * 2 - 270), left + 128, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText(`${meal.count}×`, W - left, y);
  });

  // Highlight tiles, side by side
  y = Math.max(y + 60, 1560);
  const tiles: Array<{ title: string; value: string }> = [];
  if (summary.twinName) {
    tiles.push({
      title: 'TASTE TWIN',
      value:
        summary.twinSimilarity !== null
          ? `${summary.twinName} · ${summary.twinSimilarity}%`
          : summary.twinName,
    });
  }
  if (summary.bestRank) {
    tiles.push({
      title: 'OFFICE RANK',
      value: `${ordinal(summary.bestRank.rank)} of ${summary.bestRank.total} · ${summary.bestRank.label}`,
    });
  }
  if (summary.spice) tiles.push({ title: 'SPICE LEVEL', value: summary.spice });

  const shown = tiles.slice(0, 2);
  const gap = 30;
  const tileW = shown.length === 1 ? W - left * 2 : (W - left * 2 - gap) / 2;
  const tileH = 170;
  shown.forEach((tile, i) => {
    const x = left + i * (tileW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, tileW, tileH, 28);
    else ctx.rect(x, y, tileW, tileH);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND.plantain;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(tile.title, x + 28, y + 50);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 36px ${FONT}`;
    wrapLines(ctx, tile.value, tileW - 56, 2).forEach((line, li) =>
      ctx.fillText(line, x + 28, y + 100 + li * 44),
    );
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(247,243,232,0.75)';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText('What did YOUR plate say this year?', W / 2, H - 70);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not create image'))),
      'image/png',
    );
  });
}

/** Opens the native share sheet with the poster, or downloads it where sharing files isn't supported. */
export async function sharePoster(
  summary: WrappedSummary,
  options: PosterOptions = {},
): Promise<ShareOutcome> {
  const blob = await renderPoster(summary, options);
  const fileName = `edziban-wrapped-${summary.year}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({
        files: [file],
        title: `My ${summary.year} on a plate`,
        text: `My Edziban Wrapped ${summary.year} 🍛 What did your plate say?`,
      });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
