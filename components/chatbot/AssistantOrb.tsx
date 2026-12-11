/**
 * Animated mark for the assistant launcher: a glowing royal-blue orb with a slowly turning light ring,
 * a sparkle in the middle and two small sparks in orbit. Pure CSS/SVG (no images, no JS animation).
 * All motion stops for visitors who prefer reduced motion (see .orb-* rules in app/globals.css).
 */
export function AssistantOrb({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`assistant-orb relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <span className="orb-glow absolute -inset-1 rounded-full" />
      <span className="orb-core absolute inset-0 rounded-full" />
      <span className="orb-ring absolute inset-0 rounded-full" />
      <span className="orb-orbit absolute inset-0">
        <span className="orb-spark orb-spark-a" />
        <span className="orb-spark orb-spark-b" />
      </span>
      <svg viewBox="0 0 24 24" className="orb-star absolute inset-[22%] size-[56%] text-white">
        <path
          fill="currentColor"
          d="M12 2.5c.5 4.6 2.6 7 7.5 7.6-4.9.6-7 3-7.5 7.6-.5-4.6-2.6-7-7.5-7.6 4.9-.6 7-3 7.5-7.6Z"
        />
        <path fill="currentColor" opacity=".85" d="M18.5 15.5c.2 1.7 1 2.6 2.8 2.8-1.8.2-2.6 1.1-2.8 2.8-.2-1.7-1-2.6-2.8-2.8 1.8-.2 2.6-1.1 2.8-2.8Z" />
      </svg>
    </span>
  );
}
