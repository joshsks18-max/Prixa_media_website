import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/LegalPage";
import { legalUpdated, privacySections } from "@/config/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Prixa Media collects, uses and protects information from website visitors and enquiries.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      path="/privacy-policy"
      updated={legalUpdated}
      intro="This policy explains what information Prixa Media collects through this website, why, and the choices you have."
      sections={privacySections}
      tangerine={[1, 4, 7]}
    />
  );
}
