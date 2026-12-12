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

/** Draws or captures the story-sized poster (1080x1920) and resolves with a PNG blob. */
export interface PosterOptions {
  /** Live rendered PosterPreview DOM node to export identically to what appears on screen. */
  element?: HTMLElement | null;
  /** Photo candidates for the #1 meal, best first. */
  heroImages?: string[];
  /** Photo candidates for meals #2-#5, in order. */
  runnerImages?: string[][];
}

function inlineComputedStyles(source: Element, target: Element) {
  if (source instanceof HTMLElement && target instanceof HTMLElement) {
    const computed = window.getComputedStyle(source);
    for (let i = 0; i < computed.length; i += 1) {
      const prop = computed[i];
      let value = computed.getPropertyValue(prop);
      if (prop === 'filter' || prop === '-webkit-filter') {
        // Rewrite absolute URL references (e.g. url("http://localhost/...#id")) to local "#id"
        // so SVG filters defined inside the same document stay resolved inside foreignObject.
        value = value.replace(/url\(["']?[^)"']*#([^)"']+)["']?\)/g, 'url(#$1)');
      }
      target.style.setProperty(prop, value, computed.getPropertyPriority(prop));
    }
    target.style.animation = 'none';
    target.style.transition = 'none';
  } else if (source instanceof SVGSVGElement && target instanceof SVGSVGElement) {
    const computed = window.getComputedStyle(source);
    target.style.width = computed.width;
    target.style.height = computed.height;
    target.style.display = computed.display;
    target.style.position = computed.position;
    target.style.opacity = computed.opacity;
    target.style.flexShrink = computed.flexShrink;
    target.style.pointerEvents = 'none';
    target.style.overflow = computed.overflow;
  }

  const srcChildren = source.children;
  const dstChildren = target.children;
  const count = Math.min(srcChildren.length, dstChildren.length);
  for (let i = 0; i < count; i += 1) {
    inlineComputedStyles(srcChildren[i], dstChildren[i]);
  }
}

async function toDataUri(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Read failed'));
    reader.onerror = () => reject(new Error('Failed to inline image asset'));
    reader.readAsDataURL(blob);
  });
}

/** Captures the live `<PosterPreview>` DOM node at 1080x1920 so export matches the screen card identically. */
export async function renderPosterFromElement(element: HTMLElement): Promise<Blob> {
  const rect = element.getBoundingClientRect();
  const srcW = Math.round(rect.width);
  const srcH = Math.round(rect.height);
  if (srcW < 10 || srcH < 10) {
    throw new Error('Element has no measurable layout box');
  }

  const clone = element.cloneNode(true) as HTMLElement;
  inlineComputedStyles(element, clone);

  clone.style.width = `${srcW}px`;
  clone.style.height = `${srcH}px`;
  clone.style.margin = '0';
  clone.style.opacity = '1';
  clone.style.transform = 'none';
  clone.style.borderRadius = '0';
  clone.style.border = 'none';
  clone.style.boxShadow = 'none';

  const imgs = Array.from(clone.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const src = img.getAttribute('src');
      if (!src) return;
      try {
        img.setAttribute('src', await toDataUri(src));
      } catch {
        /* keep original src if inlining fails */
      }
    }),
  );

  clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  const serializedHtml = new XMLSerializer().serializeToString(clone);
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${srcW} ${srcH}"><foreignObject x="0" y="0" width="${srcW}" height="${srcH}">${serializedHtml}</foreignObject></svg>`;
  const svgDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to rasterize poster SVG'));
    img.src = svgDataUri;
  });

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported on this device');
  ctx.fillStyle = '#1E1E20';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(image, 0, 0, W, H);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not create image'))),
      'image/png',
    );
  });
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
  options: PosterOptions = {},
): Promise<Blob> {
  if (options.element) {
    try {
      return await renderPosterFromElement(options.element);
    } catch {
      /* fall through to canvas fallback when DOM rasterization isn't available */
    }
  }
  try {
    await Promise.all([
      document.fonts?.load(`900 540px Poppins`),
      document.fonts?.load(`700 58px Poppins`),
      document.fonts?.load(`700 32px Poppins`),
    ]);
  } catch {
    /* fall back to whatever is loaded */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported on this device');

  // Solid charcoal summary card background matching PosterPreview (#1E1E20)
  ctx.fillStyle = '#1E1E20';
  ctx.fillRect(0, 0, W, H);

  // Summary rows matching PosterPreview proportions (hugging above the notched bottom ribbon)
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

  const bottomRibbonHeight = 100;
  const rowHeight = 196;
  const rowsTop = H - bottomRibbonHeight - rows.length * rowHeight;

  // Top hero region (flex-1 equivalent): bowl glyph + gradient initials centered above rows
  const heroCenterY = rowsTop / 2;
  drawMealBowlIcon(ctx, W / 2, heroCenterY - 220, 1.55);

  const initials = extractInitials(summary.fullName ?? summary.firstName, 'EW').toUpperCase();
  const initialsGrad = ctx.createLinearGradient(W * 0.25, heroCenterY - 120, W * 0.75, heroCenterY + 220);
  initialsGrad.addColorStop(0, '#847AFF');
  initialsGrad.addColorStop(0.52, '#AD90C8');
  initialsGrad.addColorStop(1, '#F8E0A2');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = initialsGrad;
  ctx.font = `900 460px ${FONT}`;
  ctx.fillText(initials, W / 2, heroCenterY + 60);

  rows.forEach((row, index) => {
    const y = rowsTop + index * rowHeight;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();

    const centerY = y + rowHeight / 2;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = `700 32px ${FONT}`;
    ctx.fillText(row.label, W / 2, centerY - 22);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 56px ${FONT}`;
    const lines = wrapLines(ctx, row.value, W - 180, 2);
    lines.forEach((line, li) => {
      ctx.fillText(line, W / 2, centerY + 42 + li * 62);
    });
  });

  // Bottom notched ribbon matching PosterPreview SVG path (viewBox 0 0 360 34 -> 1080 x 102)
  const ribbonGrad = ctx.createLinearGradient(0, H, W, H);
  ribbonGrad.addColorStop(0, '#F8E0A2');
  ribbonGrad.addColorStop(0.5, '#AD90C8');
  ribbonGrad.addColorStop(1, '#847AFF');

  const sx = W / 360;
  const sy = bottomRibbonHeight / 34;
  const ribbonTopY = H - bottomRibbonHeight;
  ctx.fillStyle = ribbonGrad;
  ctx.beginPath();
  ctx.moveTo(0, ribbonTopY + 14 * sy);
  ctx.lineTo(122 * sx, ribbonTopY + 14 * sy);
  ctx.bezierCurveTo(131 * sx, ribbonTopY + 14 * sy, 134 * sx, ribbonTopY, 143 * sx, ribbonTopY);
  ctx.lineTo(217 * sx, ribbonTopY);
  ctx.bezierCurveTo(226 * sx, ribbonTopY, 229 * sx, ribbonTopY + 14 * sy, 238 * sx, ribbonTopY + 14 * sy);
  ctx.lineTo(W, ribbonTopY + 14 * sy);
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
