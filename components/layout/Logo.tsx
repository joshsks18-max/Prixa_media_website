import Link from "next/link";
import Image from "next/image";
import { brand } from "@/config/brand";

/**
 * Brand logo.
 *
 * PLACEHOLDER: the official Prixa Media logo has not been supplied yet. Until `brand.logo.official`
 * is set, this renders a temporary text wordmark. Do not treat the wordmark as the official logo.
 * When the logo arrives, add light/dark files to /public/logos and set brand.logo.official.
 */
export function Logo({ className = "", inverse = false }: { className?: string; inverse?: boolean }) {
  const official = brand.logo.official;
  return (
    <Link
      href="/"
      className={`inline-flex min-h-11 items-center rounded-md ${className}`}
      aria-label={`${brand.name} — home`}
    >
      {official ? (
        <>
          <Image
            src={inverse ? official.dark : official.light}
            alt={brand.name}
            width={official.width}
            height={official.height}
            priority
            className={inverse ? "" : "dark:hidden"}
          />
          {!inverse && (
            <Image
              src={official.dark}
              alt={brand.name}
              width={official.width}
              height={official.height}
              priority
              className="hidden dark:block"
            />
          )}
        </>
      ) : (
        <Wordmark inverse={inverse} />
      )}
    </Link>
  );
}

function Wordmark({ inverse }: { inverse: boolean }) {
  return (
    <span
      data-logo-placeholder="true"
      className={`whitespace-nowrap font-display text-[1.375rem] leading-none tracking-[-0.03em] ${inverse ? "text-white" : "text-ink"}`}
    >
      <span className="font-extrabold">Prixa</span>
      <span className={`font-medium ${inverse ? "text-white/80" : "text-primary"}`}> Media</span>
    </span>
  );
}
