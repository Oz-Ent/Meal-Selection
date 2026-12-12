import { ThermalShaderShape, type ThermalLut } from './ThermalShaderShape';

const FLAME_VIEWBOX = '0 0 815.77 1045.28';

// Path extracted directly from src/assets/recap/SVG/HeartSVGREcapFlame.svg
const FLAME_PATH =
  'M504.14,1037.07c-91.17,18.64-193.36-.31-193.36-.31C148.79,1025.33,20.4,901.66,2.65,741.27c-15.49-140.03,38.79-265.34,111.44-377.21,9.27,45.93,12.21,85.47,33.85,120.97C202.39,258.17,330.78,85.58,541,0c-24.53,101.07-1.6,201.23,61.58,280.59,43.17,54.24,85.1,105.27,122.46,163.42,35.47,55.04,62.79,110.54,79.16,172.88,54.06,205.91-87.18,405.18-300.05,420.18Z';

const FLAME_LUT: ThermalLut = {
  r: '0.08 0.22 0.45 0.69 0.87 0.97 0.99 0.99 1.00',
  g: '0.08 0.04 0.06 0.07 0.15 0.36 0.66 0.88 0.96',
  b: '0.09 0.36 0.56 0.31 0.11 0.05 0.08 0.20 0.62',
  a: '0.15 0.72 0.95 1.00 1.00 1.00 1.00 1.00 1.00',
};

export interface SpiceFlameProps {
  className?: string;
}

/** Animated thermal flame built from HeartSVGREcapFlame.svg via the shared ThermalShaderShape pipeline. */
export function SpiceFlame({ className = '' }: SpiceFlameProps) {
  return (
    <ThermalShaderShape
      testId="wrapped-spice-flame"
      viewBox={FLAME_VIEWBOX}
      lut={FLAME_LUT}
      stripePeriod={1100}
      className={`h-52 w-44 sm:h-56 sm:w-48 ${className}`}
      ambientBackground="radial-gradient(circle at 50% 60%, rgba(250, 204, 21, 0.52) 0%, rgba(239, 68, 68, 0.42) 48%, rgba(126, 34, 206, 0.28) 78%, transparent 100%)"
      renderShape={(props) => <path d={FLAME_PATH} {...props} />}
    />
  );
}

export default SpiceFlame;
