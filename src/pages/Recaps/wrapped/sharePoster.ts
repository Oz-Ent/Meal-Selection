import { extractInitials } from '../../../components/Initials/extractInitials';
import { parseMealName } from '../../../helpers/parsers';
import { formatCount, getFirstAndLastName, type WrappedSummary } from './wrappedData';

const W = 1080;
const H = 1920;
const FONT = 'Poppins, Inter, sans-serif';

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

/** Draws the story-sized poster (1080x1920) and resolves with a PNG blob. */
export interface PosterOptions {
  /** Photo candidates for the #1 meal, best first. */
  heroImages?: string[];
  /** Photo candidates for meals #2-#5, in order. */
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

function drawMealBowlIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  ctx.save();
  ctx.translate(cx - 32 * scale, cy - 26 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFFFF';
  // Bowl rim & food dome
  ctx.beginPath();
  ctx.roundRect?.(14, 22, 36, 6, 3);
  if (!ctx.roundRect) ctx.rect(14, 22, 36, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(32, 22, 18, 0, Math.PI, false);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(32, 21, 13, Math.PI, 0, false);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect?.(21, 43, 22, 5, 2.5);
  if (!ctx.roundRect) ctx.rect(21, 43, 22, 5);
  ctx.fill();
  ctx.restore();
}

export async function renderPoster(
  summary: WrappedSummary,
  _options: PosterOptions = {},
): Promise<Blob> {
  void _options;
  try {
    await Promise.all([
      document.fonts?.load(`900 320px Poppins`),
      document.fonts?.load(`900 64px Poppins`),
      document.fonts?.load(`700 28px Poppins`),
    ]);
  } catch {
    /* fall back to whatever is loaded */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported on this device');

  // Solid charcoal summary card background (#1E1E20)
  ctx.fillStyle = '#1E1E20';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient glow behind hero initials
  const aura = ctx.createRadialGradient(W / 2, 460, 60, W / 2, 460, 520);
  aura.addColorStop(0, 'rgba(132, 122, 255, 0.22)');
  aura.addColorStop(0.55, 'rgba(173, 144, 200, 0.08)');
  aura.addColorStop(1, 'rgba(30, 30, 32, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, 920);

  // Top food bowl icon + large shader-palette initials
  drawMealBowlIcon(ctx, W / 2, 210, 2.2);

  const initials = extractInitials(summary.fullName ?? summary.firstName, 'EW').toUpperCase();
  const initialsGrad = ctx.createLinearGradient(W * 0.28, 300, W * 0.72, 660);
  initialsGrad.addColorStop(0, '#847AFF');
  initialsGrad.addColorStop(0.52, '#AD90C8');
  initialsGrad.addColorStop(1, '#F8E0A2');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = initialsGrad;
  ctx.font = `900 340px ${FONT}`;
  ctx.fillText(initials, W / 2, 510);

  // Summary rows separated by subtle horizontal dividers
  const shortTopMeal = summary.topMeals[0] ? parseMealName(summary.topMeals[0].name) : null;
  const twinParts = getFirstAndLastName(summary.twinName);
  const twinDisplay = [twinParts.first, twinParts.last].filter(Boolean).join(' ') || null;

  const rows: Array<{ label: string; value: string }> = [];
  if (shortTopMeal) rows.push({ label: 'TOP MEAL', value: shortTopMeal.toUpperCase() });
  if (summary.personalityLabel) {
    rows.push({ label: 'PERSONALITY TYPE', value: summary.personalityLabel.toUpperCase() });
  }
  if (twinDisplay) rows.push({ label: 'TASTE TWIN', value: twinDisplay.toUpperCase() });
  if (summary.totalMeals !== null) {
    rows.push({ label: 'MEALS ORDERED', value: formatCount(summary.totalMeals) });
  }

  const bottomRibbonHeight = 140;
  const rowsTop = 830;
  const rowsBottom = H - bottomRibbonHeight;
  const rowHeight = rows.length > 0 ? (rowsBottom - rowsTop) / rows.length : 0;

  rows.forEach((row, index) => {
    const y = rowsTop + index * rowHeight;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();

    const centerY = y + rowHeight / 2;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(row.label, W / 2, centerY - 28);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 58px ${FONT}`;
    const lines = wrapLines(ctx, row.value, W - 120, 2);
    lines.forEach((line, li) => {
      ctx.fillText(line, W / 2, centerY + 34 + li * 64);
    });
  });

  // Bottom notched ribbon (#F8E0A2 -> #AD90C8 -> #847AFF)
  const ribbonGrad = ctx.createLinearGradient(0, H, W, H);
  ribbonGrad.addColorStop(0, '#F8E0A2');
  ribbonGrad.addColorStop(0.5, '#AD90C8');
  ribbonGrad.addColorStop(1, '#847AFF');

  const baseY = H - 78;
  const notchTop = H - 134;
  ctx.fillStyle = ribbonGrad;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(366, baseY);
  ctx.bezierCurveTo(392, baseY, 400, notchTop, 428, notchTop);
  ctx.lineTo(652, notchTop);
  ctx.bezierCurveTo(680, notchTop, 688, baseY, 714, baseY);
  ctx.lineTo(W, baseY);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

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
        text: `My Edziban Wrapped ${summary.year} What did your plate say?`,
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
