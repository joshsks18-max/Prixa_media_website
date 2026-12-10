import { Accordion } from "@/components/ui/Accordion";
import type { FaqItem } from "@/config/services";

export function FaqSection({
  items,
  title = "Frequently asked questions",
  lead,
  id = "faq",
  muted = false,
}: {
  items: FaqItem[];
  title?: string;
  lead?: string;
  id?: string;
  muted?: boolean;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={`section-y ${muted ? "bg-bg-2" : ""}`}>
      <div className="container-x grid-cols-site gap-y-10">
        <div className="col-span-4 md:col-span-8 lg:col-span-4">
          <h2 id={`${id}-heading`} className="text-h2">
            {title}
          </h2>
          {lead ? <p className="text-lead mt-5">{lead}</p> : null}
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-7 lg:col-start-6">
          <Accordion items={items} />
        </div>
      </div>
    </section>
  );
}
