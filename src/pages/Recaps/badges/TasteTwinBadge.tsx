import TasteTwinImg from '../../../assets/recap/TasteTwin.webp';

export interface TasteTwinBadgeProps {
  name?: string | null;
  initials?: string;
  className?: string;
}

/**
 * Extracts only the first two initials from a name (e.g. "Kwame Mensah" -> "KM", "Sarah" -> "S").
 */
export function extractInitials(name?: string | null): string {
  if (!name) return 'TT';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function TasteTwinBadge({
  name,
  initials,
  className = '',
}: TasteTwinBadgeProps) {
  const displayInitials = initials ? initials.slice(0, 2).toUpperCase() : extractInitials(name);

  return (
    <div
      data-testid="recap-taste-twin-badge"
      className={`relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center select-none ${className}`}
    >
      <img
        src={TasteTwinImg}
        alt={name ? `Taste twin: ${name}` : 'Taste Twin'}
        className="h-full w-full object-contain pointer-events-none drop-shadow-sm"
      />

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span
          className="text-5xl font-black"
          style={{ color: '#E7B766FF' }}
        >
          {displayInitials}
        </span>
      </div>
    </div>
  );
}

export default TasteTwinBadge;
