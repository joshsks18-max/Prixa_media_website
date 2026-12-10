import { NewLeadForm } from "@/components/admin/NewLeadForm";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Add lead" };

export default function NewLeadPage() {
  return (
    <>
      <PageTitle title="Add a lead" description="For enquiries that came in by phone, WhatsApp, email or referral." />
      <div className="max-w-2xl rounded-[var(--radius-md)] border border-line bg-surface p-6">
        <NewLeadForm />
      </div>
    </>
  );
}
