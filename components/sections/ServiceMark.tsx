import type { Service } from "@/config/services";

type Motif = Service["motif"];

/** Small abstract mark for a service (used in menus and lists). Decorative. */
export function ServiceMark({ motif, className = "" }: { motif: Motif; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-accent-bg text-primary ${className}`}
    >
      <svg viewBox="0 0 40 40" className="size-[70%]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {motif === "identity" && (
          <>
            <circle cx="20" cy="20" r="6" fill="currentColor" stroke="none" />
            <circle cx="20" cy="20" r="11" opacity=".55" />
            <circle cx="20" cy="20" r="16" opacity=".25" />
          </>
        )}
        {motif === "signal" && (
          <>
            <path d="M6 30 15 21l6 5 13-14" />
            <path d="M27 12h7v7" />
            <circle cx="15" cy="21" r="2" fill="currentColor" stroke="none" />
          </>
        )}
        {motif === "interface" && (
          <>
            <rect x="6" y="9" width="28" height="22" rx="3" />
            <path d="M6 15h28" opacity=".6" />
            <rect x="11" y="19" width="9" height="7" rx="1.5" fill="currentColor" stroke="none" />
            <path d="M24 20h6M24 25h4" opacity=".6" />
          </>
        )}
        {motif === "flow" && (
          <>
            <circle cx="9" cy="11" r="3.5" />
            <circle cx="31" cy="11" r="3.5" />
            <circle cx="20" cy="30" r="3.5" fill="currentColor" stroke="none" />
            <path d="M12.5 11h15M11 14l7 13M29 14l-7 13" opacity=".6" />
          </>
        )}
      </svg>
    </span>
  );
}

/**
 * Larger abstract illustration with layered depth, drawn in SVG so it is crisp, theme-aware and tiny.
 * Decorative: always aria-hidden, the surrounding text carries the meaning.
 */
export function ServiceArt({ motif, className = "" }: { motif: Motif; className?: string }) {
  const id = `sa-${motif}`;
  return (
    <svg viewBox="0 0 320 220" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" stopOpacity="1" />
          <stop offset="1" stopColor="var(--primary)" stopOpacity=".72" />
        </linearGradient>
        <linearGradient id={`${id}-soft`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent-soft)" stopOpacity=".9" />
          <stop offset="1" stopColor="var(--accent-soft)" stopOpacity=".35" />
        </linearGradient>
      </defs>

      {motif === "identity" && (
        <g>
          <ellipse cx="160" cy="176" rx="104" ry="18" fill="var(--accent-bg)" />
          <circle cx="160" cy="104" r="78" fill="none" stroke="var(--border-strong)" strokeDasharray="2 6" />
          <circle cx="160" cy="104" r="56" fill="none" stroke="var(--accent-soft)" strokeWidth="1.5" />
          <circle cx="160" cy="104" r="34" fill={`url(#${id}-face)`} />
          <ellipse cx="150" cy="92" rx="12" ry="8" fill="var(--on-primary)" opacity=".28" />
          <g className="motion-safe:animate-[spin_24s_linear_infinite]" style={{ transformOrigin: "160px 104px" }}>
            <circle cx="216" cy="104" r="7" fill="var(--primary)" />
            <circle cx="104" cy="104" r="5" fill="var(--accent-soft)" />
            <circle cx="160" cy="26" r="5" fill="var(--primary)" opacity=".6" />
          </g>
        </g>
      )}

      {motif === "signal" && (
        <g>
          <ellipse cx="160" cy="184" rx="118" ry="16" fill="var(--accent-bg)" />
          {[0, 1, 2, 3, 4].map((i) => {
            const h = 34 + i * 24;
            const x = 62 + i * 44;
            return (
              <g key={i}>
                <path d={`M${x} ${178 - h} l18 -9 l18 9 l-18 9 z`} fill="var(--accent-soft)" opacity=".9" />
                <path d={`M${x} ${178 - h} v${h} l18 9 v-${h} z`} fill={`url(#${id}-face)`} opacity={0.55 + i * 0.1} />
                <path d={`M${x + 36} ${178 - h} v${h} l-18 9 v-${h} z`} fill="var(--primary)" opacity={0.35 + i * 0.08} />
              </g>
            );
          })}
          <path
            d="M48 150 C 100 140, 120 100, 170 96 S 250 50, 286 34"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.5"
            strokeDasharray="5 6"
          />
          <circle cx="286" cy="34" r="6" fill="var(--primary)" />
          <circle cx="286" cy="34" r="14" fill="none" stroke="var(--primary)" opacity=".35" />
        </g>
      )}

      {motif === "interface" && (
        <g>
          <ellipse cx="160" cy="190" rx="120" ry="14" fill="var(--accent-bg)" />
          <g transform="translate(70 40) skewY(-8)">
            <rect width="170" height="118" rx="10" fill="var(--surface)" stroke="var(--border-strong)" />
            <rect width="170" height="20" rx="10" fill="var(--bg-2)" />
            <circle cx="14" cy="10" r="3" fill="var(--accent-soft)" />
            <circle cx="25" cy="10" r="3" fill="var(--accent-soft)" />
            <rect x="14" y="34" width="80" height="10" rx="3" fill="var(--text)" opacity=".85" />
            <rect x="14" y="52" width="110" height="6" rx="3" fill="var(--text-2)" opacity=".4" />
            <rect x="14" y="64" width="96" height="6" rx="3" fill="var(--text-2)" opacity=".4" />
            <rect x="14" y="84" width="54" height="18" rx="9" fill="var(--primary)" />
          </g>
          <g transform="translate(196 76) skewY(-8)">
            <rect width="84" height="96" rx="10" fill={`url(#${id}-face)`} />
            <rect x="12" y="14" width="40" height="6" rx="3" fill="var(--on-primary)" opacity=".85" />
            <rect x="12" y="28" width="60" height="30" rx="5" fill="var(--on-primary)" opacity=".18" />
            <rect x="12" y="66" width="30" height="14" rx="7" fill="var(--on-primary)" opacity=".9" />
          </g>
        </g>
      )}

      {motif === "flow" && (
        <g>
          <ellipse cx="160" cy="188" rx="120" ry="14" fill="var(--accent-bg)" />
          <g fill="none" stroke="var(--border-strong)" strokeWidth="1.5">
            <path id={`${id}-p1`} d="M64 66 C 120 66, 120 110, 160 110" />
            <path id={`${id}-p2`} d="M256 66 C 200 66, 200 110, 160 110" />
            <path id={`${id}-p3`} d="M160 110 C 160 140, 160 150, 160 166" />
          </g>
          {[
            [64, 66],
            [256, 66],
            [160, 166],
          ].map(([x, y], i) => (
            <g key={i}>
              <rect x={x - 22} y={y - 16} width="44" height="32" rx="9" fill="var(--surface)" stroke="var(--border-strong)" />
              <rect x={x - 12} y={y - 4} width="24" height="8" rx="4" fill="var(--accent-soft)" />
            </g>
          ))}
          <circle cx="160" cy="110" r="20" fill={`url(#${id}-face)`} />
          <path d="M152 110h16M160 102v16" stroke="var(--on-primary)" strokeWidth="2.5" strokeLinecap="round" />
          {[1, 2, 3].map((n) => (
            <circle key={n} r="3.5" fill="var(--primary)" className="smil-motion">
              <animateMotion dur={`${2.4 + n * 0.4}s`} repeatCount="indefinite">
                <mpath href={`#${id}-p${n}`} />
              </animateMotion>
            </circle>
          ))}
        </g>
      )}
    </svg>
  );
}
