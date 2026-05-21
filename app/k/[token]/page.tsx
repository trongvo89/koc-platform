import { notFound } from "next/navigation";
import { loadCampaignKocByToken } from "@/lib/portal";
import { KocPortal } from "./koc-portal";

export const dynamic = "force-dynamic";

export default async function KocPortalPage({ params }: { params: { token: string } }) {
  const ck = await loadCampaignKocByToken(params.token);
  if (!ck) return notFound();
  return <KocPortal token={params.token} ck={ck as any} />;
}
