import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/LegalPage";
import { legalUpdated, termsSections } from "@/config/legal";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms for using the Prixa Media website.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      path="/terms"
      updated={legalUpdated}
      intro="Please read these terms before using this website."
      sections={termsSections}
      tangerine={[1, 3, 6, 8]}
    />
  );
}
