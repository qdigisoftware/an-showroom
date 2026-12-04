interface SvgProps {
  className?: string;
}

/**
 * Festive golden Christmas bells with red bow & holly berries.
 */
export function ChristmasBellSvg({ className = 'w-5 h-5' }: SvgProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} xmas-bell-sway`}
    >
      {/* Left tilted golden bell */}
      <g transform="rotate(-12 24 34)">
        <path
          d="M24 14c-8 0-13 6-13 15 0 7-3 11-5 13h36c-2-2-5-6-5-13 0-9-5-15-13-15Z"
          fill="#F59E0B"
          stroke="#B45309"
          strokeWidth="2"
        />
        <path d="M18 19c-2 2-3 6-3 11" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="24" cy="45" r="3.5" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
      </g>

      {/* Right tilted golden bell */}
      <g transform="rotate(14 40 36)">
        <path
          d="M40 16c-7.5 0-12 5.5-12 14 0 6.5-2.5 10-4.5 12h33c-2-2-4.5-5.5-4.5-12 0-8.5-4.5-14-12-14Z"
          fill="#FBBF24"
          stroke="#B45309"
          strokeWidth="2"
        />
        <path d="M35 21c-2 2-2.5 5.5-2.5 9.5" stroke="#FEF3C7" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="40" cy="45" r="3.5" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
      </g>

      {/* Holly leaves & red festive bow */}
      <path d="M22 14c-4-4-10-4-12 1 4 3 8 3 12-1Z" fill="#15803D" />
      <path d="M42 14c4-4 10-4 12 1-4 3-8 3-12-1Z" fill="#166534" />
      <path d="M32 15c-6-5-13-1-10 4 3 3 7 1 10-2 3 3 7 5 10 2 3-5-4-9-10-4Z" fill="#DC2626" />
      <circle cx="32" cy="15" r="3.2" fill="#B91C1C" stroke="#FCA5A5" strokeWidth="1" />
    </svg>
  );
}

/**
 * Decorated evergreen Christmas tree with star topper and red/gold baubles.
 */
export function ChristmasTreeSvg({ className = 'w-6 h-6' }: SvgProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      {/* Trunk */}
      <rect x="27" y="50" width="10" height="9" rx="2" fill="#78350F" />
      {/* Base shadow */}
      <ellipse cx="32" cy="59.5" rx="16" ry="2.5" fill="#064E3B" fillOpacity="0.22" />
      {/* Foliage Tiers */}
      <path d="M32 23 11 51h42L32 23Z" fill="#065F46" />
      <path d="M32 15 15 39h34L32 15Z" fill="#047857" />
      <path d="M32 9 20 27h24L32 9Z" fill="#059669" />
      {/* Garland highlights */}
      <path d="M22 25c4 3 16 3 20 0" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17 37c6 4 24 4 30 0" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 48c7 4 29 4 36 0" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
      {/* Star topper */}
      <path
        d="M32 2.5 34.1 7l4.9.6-3.6 3.4.9 4.8-4.3-2.4-4.3 2.4.9-4.8-3.6-3.4 4.9-.6L32 2.5Z"
        fill="#FBBF24"
        stroke="#B45309"
        strokeWidth="1"
      />
      {/* Ornaments */}
      <circle cx="27" cy="22" r="2.1" fill="#EF4444" />
      <circle cx="36" cy="24" r="1.9" fill="#FDE047" />
      <circle cx="23" cy="34" r="2.2" fill="#FBBF24" />
      <circle cx="33" cy="35" r="2.3" fill="#DC2626" />
      <circle cx="40" cy="33" r="2" fill="#34D399" />
      <circle cx="20" cy="46" r="2.3" fill="#DC2626" />
      <circle cx="32" cy="44" r="2.4" fill="#FBBF24" />
      <circle cx="43" cy="46" r="2.2" fill="#EF4444" />
    </svg>
  );
}

const BULB_COLORS = ['#EF4444', '#FBBF24', '#10B981', '#F87171', '#FDE047', '#34D399'];

/**
 * Slim string of twinkling festive fairy lights across navbar / section edges.
 */
export function ChristmasFairyLights({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden pointer-events-none select-none flex items-start justify-between px-2 h-3.5 ${className}`}
    >
      {Array.from({ length: 24 }).map((_, idx) => {
        const color = BULB_COLORS[idx % BULB_COLORS.length];
        return (
          <div
            key={idx}
            className="flex flex-col items-center shrink-0"
            style={{ animationDelay: `${(idx % 6) * 0.28}s` }}
          >
            <span className="w-1 h-1 bg-emerald-950/60 block" />
            <span
              className="w-2 h-2.5 rounded-full xmas-light-twinkle"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 6px ${color}`,
                animationDelay: `${(idx % 4) * 0.35}s`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

const SNOWFLAKES = [
  { left: '4%', delay: '0s', duration: '11s', size: 'text-[11px]', opacity: 'opacity-45' },
  { left: '12%', delay: '2.5s', duration: '13s', size: 'text-xs', opacity: 'opacity-35' },
  { left: '21%', delay: '1.1s', duration: '10s', size: 'text-[10px]', opacity: 'opacity-40' },
  { left: '30%', delay: '4.2s', duration: '14s', size: 'text-sm', opacity: 'opacity-30' },
  { left: '42%', delay: '0.7s', duration: '12s', size: 'text-[11px]', opacity: 'opacity-40' },
  { left: '53%', delay: '3.4s', duration: '11.5s', size: 'text-xs', opacity: 'opacity-35' },
  { left: '64%', delay: '1.8s', duration: '13.5s', size: 'text-[10px]', opacity: 'opacity-45' },
  { left: '75%', delay: '5.1s', duration: '12.5s', size: 'text-sm', opacity: 'opacity-30' },
  { left: '84%', delay: '0.4s', duration: '10.5s', size: 'text-[11px]', opacity: 'opacity-40' },
  { left: '93%', delay: '2.9s', duration: '13s', size: 'text-xs', opacity: 'opacity-35' },
];

/**
 * Lightweight, non-interactive gentle snowfall overlay across the storefront.
 */
export function ChristmasSnowOverlay() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none overflow-hidden no-print"
    >
      {SNOWFLAKES.map((flake, i) => (
        <span
          key={i}
          className={`absolute -top-6 text-sky-100 drop-shadow-[0_1px_2px_rgba(15,23,42,0.35)] select-none xmas-snow-fall ${flake.size} ${flake.opacity}`}
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}

/**
 * Subtle Pine Tree silhouette corners & hanging bells behind the Hero showcase.
 */
export function HeroChristmasBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Warm golden glow + snow sparkle dots */}
      <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl" />

      {/* Hanging Bells top-right accent (desktop & tablet) */}
      <div className="hidden sm:block absolute top-3 right-8 opacity-85">
        <ChristmasBellSvg className="w-14 h-14 drop-shadow-lg" />
      </div>

      {/* Decorative pine trees along bottom edge */}
      <div className="absolute bottom-0 left-3 sm:left-8 flex items-end gap-2 opacity-20 sm:opacity-30">
        <ChristmasTreeSvg className="w-16 h-16 sm:w-24 sm:h-24" />
        <ChristmasTreeSvg className="w-10 h-10 sm:w-14 sm:h-14" />
      </div>
      <div className="hidden md:flex absolute bottom-0 right-10 items-end gap-2 opacity-25">
        <ChristmasTreeSvg className="w-14 h-14" />
        <ChristmasTreeSvg className="w-24 h-24" />
      </div>
    </div>
  );
}
