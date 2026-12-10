/**
 * Static SVG version of the ecosystem. Shown instantly (server-rendered), kept as the fallback when
 * WebGL is unavailable, 3D is disabled, or the scene fails. Decorative: labels are separate HTML links.
 */
export function HeroPoster({ className = "" }: { className?: string }) {
  const nodes = [
    { x: 118, y: 168, shape: "identity" },
    { x: 482, y: 168, shape: "signal" },
    { x: 482, y: 392, shape: "interface" },
    { x: 118, y: 392, shape: "flow" },
  ] as const;
  const cx = 300;
  const cy = 280;
  return (
    <svg viewBox="0 0 600 560" className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="hp-core" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="var(--accent-soft)" />
          <stop offset=".45" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--primary)" stopOpacity=".75" />
        </radialGradient>
        <radialGradient id="hp-node" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="var(--accent-soft)" />
          <stop offset=".6" stopColor="var(--primary)" />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx="250" ry="200" fill="none" stroke="var(--border)" />
      {nodes.map((n, i) => {
        const nx = nodes[(i + 1) % 4];
        return (
          <path
            key={`l${i}`}
            d={`M${n.x} ${n.y} Q ${(n.x + nx.x) / 2 + (n.x + nx.x - 2 * cx) * 0.28} ${(n.y + nx.y) / 2 + (n.y + nx.y - 2 * cy) * 0.28} ${nx.x} ${nx.y}`}
            fill="none"
            stroke="var(--accent-soft)"
            strokeDasharray="3 9"
            strokeWidth="1.5"
          />
        );
      })}
      {nodes.map((n, i) => (
        <path
          key={`s${i}`}
          d={`M${cx} ${cy} Q ${(cx + n.x) / 2} ${(cy + n.y) / 2 - 30} ${n.x} ${n.y}`}
          fill="none"
          stroke="var(--primary)"
          strokeDasharray="8 6"
          strokeWidth="1.75"
          opacity=".7"
        />
      ))}
      <ellipse cx={cx} cy={cy} rx="118" ry="38" fill="none" stroke="var(--primary)" opacity=".5" transform={`rotate(-8 ${cx} ${cy})`} />
      <polygon
        points={Array.from({ length: 6 })
          .map((_, i) => {
            const a = (Math.PI / 3) * i - Math.PI / 2;
            return `${cx + Math.cos(a) * 92},${cy + Math.sin(a) * 92}`;
          })
          .join(" ")}
        fill="none"
        stroke="var(--accent-soft)"
        strokeWidth="1.25"
      />
      <polygon
        points={Array.from({ length: 6 })
          .map((_, i) => {
            const a = (Math.PI / 3) * i;
            return `${cx + Math.cos(a) * 64},${cy + Math.sin(a) * 64}`;
          })
          .join(" ")}
        fill="url(#hp-core)"
      />
      <path d={`M${cx - 64} ${cy} L${cx} ${cy - 20} L${cx + 64} ${cy} M${cx} ${cy - 20} L${cx} ${cy + 55}`} stroke="#fff" strokeOpacity=".25" fill="none" />
      {nodes.map((n) => (
        <g key={n.shape} transform={`translate(${n.x} ${n.y})`}>
          {n.shape === "identity" && (
            <>
              <circle r="28" fill="url(#hp-node)" />
              <ellipse rx="44" ry="14" fill="none" stroke="var(--accent-soft)" strokeWidth="3" transform="rotate(-20)" />
            </>
          )}
          {n.shape === "signal" && (
            <>
              <path d="M0 -34 L30 22 L-30 22 Z" fill="url(#hp-node)" />
              <ellipse cy="30" rx="32" ry="8" fill="none" stroke="var(--accent-soft)" strokeWidth="2.5" />
            </>
          )}
          {n.shape === "interface" && (
            <>
              <rect x="-36" y="-24" width="72" height="48" rx="6" fill="url(#hp-node)" />
              <rect x="-14" y="-8" width="44" height="30" rx="5" fill="var(--accent-soft)" opacity=".85" />
            </>
          )}
          {n.shape === "flow" && (
            <>
              <circle r="28" fill="none" stroke="url(#hp-node)" strokeWidth="16" />
              <ellipse rx="10" ry="28" fill="none" stroke="var(--accent-soft)" strokeWidth="3" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
