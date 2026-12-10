import type { ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`container-x ${className}`}>{children}</div>;
}

export function Section({
  children,
  className = "",
  id,
  tone = "default",
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  tone?: "default" | "muted" | "accent";
  labelledBy?: string;
}) {
  const bg = tone === "muted" ? "bg-bg-2" : tone === "accent" ? "bg-accent-bg" : "";
  return (
    <section id={id} aria-labelledby={labelledBy} className={`section-y ${bg} ${className}`}>
      {children}
    </section>
  );
}

/** Section heading block: optional kicker line (only where it adds information), H2 and lead. */
export function SectionHeading({
  id,
  title,
  lead,
  kicker,
  align = "start",
  className = "",
  as: Tag = "h2",
}: {
  id?: string;
  title: ReactNode;
  lead?: ReactNode;
  kicker?: ReactNode;
  align?: "start" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      {kicker ? <p className="mb-4 text-sm font-semibold text-primary">{kicker}</p> : null}
      <Tag id={id} className={Tag === "h1" ? "text-display" : "text-h2"}>
        {title}
      </Tag>
      {lead ? <p className="text-lead mt-5 measure">{lead}</p> : null}
    </div>
  );
}
