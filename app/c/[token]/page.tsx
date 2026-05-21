import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { ClientPortal } from "./client-portal";

export const dynamic = "force-dynamic";

export default async function ClientPortalPage({ params }: { params: { token: string } }) {
  const db = createSupabaseAdminClient();
  const { data: campaign } = await db
    .from("campaigns")
    .select("*, client:clients(company)")
    .eq("client_token", params.token)
    .single();
  if (!campaign) return notFound();

  const { data: campaignKocs } = await db
    .from("campaign_kocs")
    .select("*, koc:kocs(*, koc_verticals(vertical:verticals(*)))")
    .eq("campaign_id", campaign.id)
    .order("created_at");

  const normalized = (campaignKocs ?? []).map((ck: any) => ({
    ...ck,
    koc: {
      ...ck.koc,
      verticals: (ck.koc?.koc_verticals ?? []).map((kv: any) => kv.vertical).filter(Boolean),
    },
  }));

  return <ClientPortal token={params.token} campaign={campaign as any} campaignKocs={normalized as any} />;
}
