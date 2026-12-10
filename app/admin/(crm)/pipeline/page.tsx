import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { PageTitle } from "@/components/admin/ui";
import { Pipeline, type PipelineLead } from "@/components/admin/Pipeline";

export const metadata = { title: "Pipeline" };

export default function PipelinePage() {
  return (
    <>
      <PageTitle title="Pipeline" description="Drag a lead to another stage, or use the menu on each card. Archived leads are hidden." />
      <Suspense fallback={<p className="text-ink-2">Loading pipeline…</p>}>
        <Board />
      </Suspense>
    </>
  );
}

async function Board() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("leads")
    .select("id, full_name, business_name, reference, status, services")
    .is("archived_at", null)
    .order("updated_at", { ascending: false })
    .limit(500);
  return <Pipeline leads={(data ?? []) as PipelineLead[]} />;
}
