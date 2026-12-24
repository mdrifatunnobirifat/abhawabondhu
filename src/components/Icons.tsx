import { useId } from 'react';
import type { ActivityId, WindowStatus } from '../types/weather';

interface IconProps {
  className?: string;
}

/**
 * 3D clay-style vector weather glyphs inspired by modern tactile dark weather apps.
 * Pure inline SVG with radial gradients & soft drop shadows — ultra-fast & crisp at any DPI.
 */
export function WeatherGlyph({
  code,
  isDay = true,
  className = 'w-12 h-12'
}: {
  code: number | null;
  isDay?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const c = code ?? 0;

  const sunGrad = `sun-${uid}`;
  const cloudWhite = `cw-${uid}`;
  const cloudDark = `cd-${uid}`;
  const boltGrad = `bt-${uid}`;
  const rainGrad = `rn-${uid}`;
  const moonGrad = `mn-${uid}`;
  const shadow = `sh-${uid}`;

  const defs = (
    <defs>
      <radialGradient id={sunGrad} cx="35%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#FFE875" />
        <stop offset="55%" stopColor="#FFB02E" />
        <stop offset="100%" stopColor="#E67E17" />
      </radialGradient>
      <radialGradient id={cloudWhite} cx="38%" cy="28%" r="75%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="65%" stopColor="#E2E8F0" />
        <stop offset="100%" stopColor="#B8C2D1" />
      </radialGradient>
      <radialGradient id={cloudDark} cx="35%" cy="25%" r="80%">
        <stop offset="0%" stopColor="#C2C8D6" />
        <stop offset="55%" stopColor="#8A94A6" />
        <stop offset="100%" stopColor="#5D6678" />
      </radialGradient>
      <linearGradient id={boltGrad} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF07A" />
        <stop offset="55%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EAB308" />
      </linearGradient>
      <linearGradient id={rainGrad} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#7DD3FC" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
      <radialGradient id={moonGrad} cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="60%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#94A3B8" />
      </radialGradient>
      <filter id={shadow} x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#090c14" floodOpacity="0.4" />
      </filter>
    </defs>
  );

  // Thunderstorm (3D storm cloud + puff + glowing bolt + plump drops)
  if (c >= 95) {
    return (
      <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        {defs}
        <g filter={`url(#${shadow})`}>
          {/* Back white puff */}
          <path
            d="M28 42h24a10 10 0 0 0 1-19.9A13 13 0 0 0 28 24a9 9 0 0 0 0 18Z"
            fill={`url(#${cloudWhite})`}
          />
          {/* Blue clay raindrops */}
          <ellipse cx="22" cy="56" rx="3.2" ry="5" transform="rotate(18 22 56)" fill={`url(#${rainGrad})`} />
          <ellipse cx="18" cy="70" rx="2.8" ry="4.6" transform="rotate(18 18 70)" fill={`url(#${rainGrad})`} />
          <ellipse cx="30" cy="66" rx="3" ry="4.8" transform="rotate(18 30 66)" fill={`url(#${rainGrad})`} />
          {/* Main dark storm cloud */}
          <path
            d="M36 62h33a14 14 0 0 0 2-27.8A20 20 0 0 0 34 32a15 15 0 0 0 2 30Z"
            fill={`url(#${cloudDark})`}
          />
          {/* Bold 3D yellow lightning bolt */}
          <path
            d="M47 51l-12 20h13l-4 15 20-23H50l6-12h-9Z"
            fill={`url(#${boltGrad})`}
            stroke="#FFF7B2"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  }

  // Rain / Drizzle / Showers (sun peeking behind fluffy 3D cloud + diagonal cyan streaks)
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) {
    return (
      <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        {defs}
        <g filter={`url(#${shadow})`}>
          {isDay && (
            <>
              <g stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" opacity="0.9">
                <path d="M58 10v6M78 18l-4 4M86 38h-6M38 18l4 4" />
              </g>
              <circle cx="58" cy="34" r="15" fill={`url(#${sunGrad})`} />
            </>
          )}
          <path
            d="M27 60h42a13 13 0 0 0 2-25.8A18 18 0 0 0 36 33a14 14 0 0 0-9 27Z"
            fill={`url(#${cloudWhite})`}
          />
          <g stroke={`url(#${rainGrad})`} strokeWidth="4.2" strokeLinecap="round">
            <path d="M33 66l-5 11" />
            <path d="M47 68l-5 13" />
            <path d="M61 66l-5 11" />
          </g>
        </g>
      </svg>
    );
  }

  // Fog
  if (c === 45 || c === 48) {
    return (
      <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        {defs}
        <g filter={`url(#${shadow})`}>
          <path
            d="M24 52h46a13 13 0 0 0 2-25.8A18 18 0 0 0 36 25a14 14 0 0 0-12 27Z"
            fill={`url(#${cloudWhite})`}
          />
          <rect x="20" y="61" width="54" height="5.5" rx="3" fill="#CBD5E1" opacity="0.85" />
          <rect x="28" y="72" width="40" height="5.5" rx="3" fill="#94A3B8" opacity="0.7" />
        </g>
      </svg>
    );
  }

  // Overcast
  if (c === 3) {
    return (
      <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        {defs}
        <g filter={`url(#${shadow})`}>
          <path
            d="M36 48h34a11 11 0 0 0 1-22A15 15 0 0 0 42 27a11 11 0 0 0-6 21Z"
            fill={`url(#${cloudWhite})`}
            opacity="0.9"
          />
          <path
            d="M24 68h44a14 14 0 0 0 2-27.8A19 19 0 0 0 33 38a15 15 0 0 0-9 30Z"
            fill={`url(#${cloudDark})`}
          />
        </g>
      </svg>
    );
  }

  // Partly cloudy
  if (c === 1 || c === 2) {
    return (
      <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        {defs}
        <g filter={`url(#${shadow})`}>
          {isDay ? (
            <>
              <g stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" opacity="0.9">
                <path d="M58 10v6M77 18l-4 4M85 37h-6M40 19l4 4M76 54l-3-3" />
              </g>
              <circle cx="58" cy="36" r="16" fill={`url(#${sunGrad})`} />
            </>
          ) : (
            <path d="M62 18a15 15 0 1 0 12 24 12 12 0 0 1-12-24Z" fill={`url(#${moonGrad})`} />
          )}
          <path
            d="M24 69h42a13.5 13.5 0 0 0 1.8-26.9A18.5 18.5 0 0 0 32 41a14 14 0 0 0-8 28Z"
            fill={`url(#${cloudWhite})`}
          />
        </g>
      </svg>
    );
  }

  // Clear day (glossy 3D sun)
  if (isDay) {
    return (
      <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        {defs}
        <g filter={`url(#${shadow})`}>
          <g stroke="#FBBF24" strokeWidth="4.2" strokeLinecap="round">
            <path d="M48 11v8M48 77v8M11 48h8M77 48h8M21.8 21.8l5.7 5.7M68.5 68.5l5.7 5.7M74.2 21.8l-5.7 5.7M27.5 68.5l-5.7 5.7" />
          </g>
          <circle cx="48" cy="48" r="22" fill={`url(#${sunGrad})`} />
          <ellipse cx="41" cy="40" rx="8" ry="5" transform="rotate(-25 41 40)" fill="#FFFBEB" opacity="0.45" />
        </g>
      </svg>
    );
  }

  // Clear night (3D crescent moon + soft sparkle stars)
  return (
    <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      {defs}
      <g filter={`url(#${shadow})`}>
        <path
          d="M57 18a26 26 0 1 0 21 41 21 21 0 0 1-21-41Z"
          fill={`url(#${moonGrad})`}
        />
        <circle cx="67" cy="24" r="2.8" fill="#FDE68A" />
        <circle cx="77" cy="36" r="2" fill="#E0E7FF" opacity="0.85" />
        <circle cx="24" cy="28" r="2" fill="#E0E7FF" opacity="0.7" />
      </g>
    </svg>
  );
}

export function StatusIcon({
  status,
  className = 'w-4 h-4'
}: {
  status: WindowStatus;
  className?: string;
}) {
  if (status === 'GO') {
    return (
      <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" />
        <path
          d="M6.5 10.2l2.3 2.3 4.7-4.8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (status === 'WAIT') {
    return (
      <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M10 3l8 14H2L10 3Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M10 8v4M10 14.5h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" />
      <path
        d="M7 7l6 6M13 7l-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ActivityIcon({
  id,
  className = 'w-5 h-5'
}: {
  id: ActivityId;
  className?: string;
}) {
  switch (id) {
    case 'commute':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="4" y="6" width="16" height="11" rx="2" />
          <path d="M4 11h16M7 17v2M17 17v2M8 14h.01M16 14h.01" strokeLinecap="round" />
        </svg>
      );
    case 'heat':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" strokeLinecap="round" />
        </svg>
      );
    case 'air':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7" strokeLinecap="round" />
        </svg>
      );
    case 'fieldwork':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 21V9M12 13c0-4 3-7 7-7 0 4-3 7-7 7ZM12 11c0-3-2.5-5-6-5 0 3 2.5 5 6 5Z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'ferry':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M3 15l9-3 9 3-2 4H5l-2-4ZM12 12V5l6 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0" strokeLinecap="round" />
        </svg>
      );
  }
}

export function PinIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export function GpsIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
    </svg>
  );
}

export function RefreshIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M20 11a8 8 0 1 0 2 5.3M20 4v7h-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StarIcon({
  filled = false,
  className = 'w-5 h-5'
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.8L6.6 19.7l1-6-4.4-4.3 6.1-.9L12 3Z" strokeLinejoin="round" />
    </svg>
  );
}

export function ExternalIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M14 4h6v6M10 14L20 4M19 14v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
