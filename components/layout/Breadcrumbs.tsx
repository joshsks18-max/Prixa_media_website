import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  const all = [{ name: "Home", path: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol className="flex flex-wrap items-center gap-1.5 text-ink-2">
          {all.map((it, i) => {
            const last = i === all.length - 1;
            return (
              <li key={it.path} className="inline-flex items-center gap-1.5">
                {last ? (
                  <span aria-current="page" className="font-medium text-ink">
                    {it.name}
                  </span>
                ) : (
                  <>
                    <Link href={it.path} className="inline-flex min-h-8 items-center hover:text-primary">
                      {it.name}
                    </Link>
                    <Icon name="chevron-right" size={14} />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(all)} />
    </>
  );
}
