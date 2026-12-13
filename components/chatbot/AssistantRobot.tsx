import { useId } from "react";

/**
 * Mascot for the assistant launcher: a small friendly robot with a white helmet head, a dark visor with
 * glowing "smiling" eyes and a little body, standing in an orange hologram ring.
 * Drawn here as SVG (no images). Motion (ring turn, glow breathe, gentle float, blink) lives in the
 * .robot-* rules in app/globals.css and stops for visitors who prefer reduced motion.
 */
export function AssistantRobot({ size = 40, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const shell = `${id}-shell`;
  const visor = `${id}-visor`;
  const glow = `${id}-glow`;
  const halo = `${id}-halo`;
  return (
    <span
      aria-hidden="true"
      className={`assistant-robot relative inline-block shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <radialGradient id={halo} cx="50%" cy="55%" r="50%">
            <stop offset="0" stopColor="#ff8a1f" stopOpacity=".55" />
            <stop offset=".6" stopColor="#ff7a00" stopOpacity=".18" />
            <stop offset="1" stopColor="#ff7a00" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={shell} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".65" stopColor="#eef1f6" />
            <stop offset="1" stopColor="#c9d0dc" />
          </linearGradient>
          <linearGradient id={visor} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b2133" />
            <stop offset="1" stopColor="#05070d" />
          </linearGradient>
          <filter id={glow} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation=".9" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Hologram: soft halo, a turning dashed ring and a solid arc */}
        <circle className="robot-halo" cx="24" cy="25" r="24" fill={`url(#${halo})`} />
        <g className="robot-ring">
          <circle cx="24" cy="24" r="22" fill="none" stroke="#ff8a1f" strokeOpacity=".55" strokeWidth="1" strokeDasharray="2 4.5" />
          <path d="M8.4 12.5A19.5 19.5 0 0 1 30 5.4" fill="none" stroke="#ffa64d" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M42.3 30.5A19.5 19.5 0 0 1 33 41" fill="none" stroke="#ffa64d" strokeOpacity=".8" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        <g className="robot-bot">
          {/* Arms */}
          <rect x="11.6" y="32" width="4" height="8" rx="2" fill="#b9c1cf" />
          <rect x="32.4" y="32" width="4" height="8" rx="2" fill="#b9c1cf" />
          {/* Body */}
          <rect x="14.5" y="30" width="19" height="13" rx="5.5" fill={`url(#${shell})`} />
          <path d="M18 40.6h12" stroke="#ff8a1f" strokeWidth="1.2" strokeLinecap="round" opacity=".85" filter={`url(#${glow})`} />
          {/* Neck */}
          <rect x="20" y="27.5" width="8" height="3.5" rx="1.5" fill="#2a3142" />
          {/* Ear pods */}
          <rect x="7.6" y="13.5" width="4.4" height="10" rx="2.2" fill="#d5dbe5" />
          <rect x="36" y="13.5" width="4.4" height="10" rx="2.2" fill="#d5dbe5" />
          {/* Helmet head */}
          <rect x="10" y="6.5" width="28" height="23" rx="10.5" fill={`url(#${shell})`} />
          <path d="M15 9.6c2.6-1.3 6.4-1.8 9.6-1.7" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".9" />
          {/* Visor */}
          <rect x="13" y="11" width="22" height="15" rx="6.5" fill={`url(#${visor})`} />
          <path d="M15.5 13.6c1.5-.8 3.5-1.1 5.3-1.1" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1" strokeLinecap="round" />
          {/* Glowing smiling eyes */}
          <g className="robot-eyes" filter={`url(#${glow})`}>
            <path d="M17.4 20.6c.6-2.9 4.6-2.9 5.2 0" fill="none" stroke="#ff9a2e" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M25.4 20.6c.6-2.9 4.6-2.9 5.2 0" fill="none" stroke="#ff9a2e" strokeWidth="1.9" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    </span>
  );
}
