import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ContactDock } from "@/components/layout/ContactDock";
import { Analytics } from "@/components/analytics/Analytics";
import { flags } from "@/lib/server-env";
import { publicEnv } from "@/lib/env";
import { JsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const f = flags();
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
      <a href="#main" className="sr-only-focusable">
        Skip to main content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
      <ContactDock aiEnabled={f.aiChatbot} />
      <Analytics
        enabled={f.analytics}
        gaId={publicEnv.NEXT_PUBLIC_GA_MEASUREMENT_ID}
        pixelId={publicEnv.NEXT_PUBLIC_META_PIXEL_ID}
      />
    </>
  );
}
