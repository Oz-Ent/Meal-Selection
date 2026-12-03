import { BRAND } from './palettes';

/** Illustrated jollof plate — used on the intro and wherever a real photo is missing. */
export function Plate({ size = 200 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="wr-plate-rim" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9E2CF" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="186" rx="70" ry="9" fill="rgba(0,0,0,0.28)" />
      <circle cx="100" cy="100" r="88" fill="url(#wr-plate-rim)" />
      <circle cx="100" cy="100" r="66" fill="#F4EEDD" stroke="#E2D8BE" strokeWidth="2" />
      {/* jollof mound */}
      <circle cx="86" cy="96" r="30" fill="#E4572E" />
      <circle cx="74" cy="86" r="6" fill="#F08A4B" />
      <circle cx="96" cy="80" r="5" fill="#F08A4B" />
      <circle cx="92" cy="108" r="6" fill="#C2410C" />
      {/* plantain slices */}
      <ellipse
        cx="128"
        cy="84"
        rx="14"
        ry="9"
        fill={BRAND.plantain}
        transform="rotate(-25 128 84)"
      />
      <ellipse cx="132" cy="106" rx="14" ry="9" fill="#F5B024" transform="rotate(15 132 106)" />
      {/* greens */}
      <path d="M104 128 q14 -14 30 -4 q-12 14 -30 4z" fill={BRAND.leaf} />
      <path d="M78 130 q10 -10 22 -2 q-9 10 -22 2z" fill="#16A34A" />
    </svg>
  );
}
