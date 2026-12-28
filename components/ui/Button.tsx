import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type Variant = "primary" | "secondary" | "ghost" | "inverse" | "inverse-outline" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "group/btn relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold select-none " +
  "rounded-full transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-out " +
  "active:translate-y-px disabled:pointer-events-none disabled:opacity-55 focus-visible:outline-offset-4";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover shadow-[0_8px_24px_-12px_var(--accent)]",
  secondary: "border border-line-strong text-ink bg-transparent hover:border-primary hover:text-primary",
  ghost: "text-ink hover:text-primary hover:bg-accent-bg",
  inverse: "bg-[var(--cream)] text-[#0d1a45] hover:bg-white",
  "inverse-outline": "border border-white/45 text-white hover:bg-white/10 hover:border-white",
  danger: "bg-danger text-white hover:opacity-90",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[0.9375rem]",
  lg: "h-13 px-7 text-base min-h-[52px]",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconPosition?: "start" | "end";
  children: ReactNode;
  className?: string;
}

function Inner({ icon, iconPosition = "end", children }: Pick<CommonProps, "icon" | "iconPosition" | "children">) {
  const ic = icon ? (
    <Icon
      name={icon}
      size={18}
      className={iconPosition === "end" ? "transition-transform duration-200 group-hover/btn:translate-x-0.5" : ""}
    />
  ) : null;
  return (
    <>
      {iconPosition === "start" && ic}
      <span>{children}</span>
      {iconPosition === "end" && ic}
    </>
  );
}

export function ButtonLink({
  href,
  variant,
  size,
  icon,
  iconPosition,
  children,
  className = "",
  ...rest
}: CommonProps & Omit<ComponentProps<typeof Link>, "className" | "children">) {
  const external = typeof href === "string" && /^(https?:|mailto:|tel:)/.test(href);
  if (external) {
    const isHttp = String(href).startsWith("http");
    return (
      <a
        href={String(href)}
        className={buttonClasses(variant, size, className)}
        {...(isHttp ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...(rest as ComponentProps<"a">)}
      >
        <Inner icon={icon} iconPosition={iconPosition}>
          {children}
        </Inner>
      </a>
    );
  }
  return (
    <Link href={href} className={buttonClasses(variant, size, className)} {...rest}>
      <Inner icon={icon} iconPosition={iconPosition}>
        {children}
      </Inner>
    </Link>
  );
}

export function Button({
  variant,
  size,
  icon,
  iconPosition,
  children,
  className = "",
  loading,
  ...rest
}: CommonProps & { loading?: boolean } & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button
      className={buttonClasses(variant, size, className)}
      aria-busy={loading || undefined}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <Spinner /> : null}
      <Inner icon={loading ? undefined : icon} iconPosition={iconPosition}>
        {children}
      </Inner>
    </button>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}
