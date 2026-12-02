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
export async function renderPoster(summary: WrappedSummary): Promise<Blob> {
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
    ctx.roundRect?.(x, 660, width, 104, 52);
    if (!ctx.roundRect) ctx.rect(x, 660, width, 104);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(truncate(ctx, label, width - 60), W / 2, 732);
    if (summary.personalityTitle) {
      ctx.fillStyle = BRAND.cream;
      ctx.font = `600 38px ${FONT}`;
      ctx.fillText(truncate(ctx, `“${summary.personalityTitle}”`, W - 160), W / 2, 830);
    }
  }

  // Columns: top meals + highlights
  const left = 100;
  let y = 950;
  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND.plantain;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('TOP MEALS', left, y);
  y += 20;
  summary.topMeals.slice(0, 5).forEach((meal, i) => {
    y += 76;
    ctx.fillStyle = i === 0 ? BRAND.plantain : 'rgba(255,255,255,0.55)';
    ctx.font = `900 52px ${FONT}`;
    ctx.fillText(`${i + 1}`, left, y);
    ctx.fillStyle = '#FFFFFF';
    const nameWidth = W - left * 2 - 180;
    if (i === 0) fitText(ctx, meal.name, nameWidth, 52, 800);
    else ctx.font = `600 44px ${FONT}`;
    ctx.fillText(truncate(ctx, meal.name, nameWidth), left + 70, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = `700 38px ${FONT}`;
    ctx.fillText(`${meal.count}×`, W - left, y);
    ctx.textAlign = 'left';
  });

  y = Math.max(y + 110, 1460);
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

  tiles.slice(0, 3).forEach((tile) => {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect?.(left - 20, y - 66, W - (left - 20) * 2, 118, 28);
    if (!ctx.roundRect) ctx.rect(left - 20, y - 66, W - (left - 20) * 2, 118);
    ctx.fill();
    ctx.fillStyle = BRAND.plantain;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(tile.title, left + 10, y - 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(truncate(ctx, tile.value, W - left * 2 - 20), left + 10, y + 28);
    y += 140;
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
export async function sharePoster(summary: WrappedSummary): Promise<ShareOutcome> {
  const blob = await renderPoster(summary);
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
