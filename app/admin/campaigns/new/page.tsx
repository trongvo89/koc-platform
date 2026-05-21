import Link from "next/link";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { NewCampaignForm } from "./new-campaign-form";

export const dynamic = "force-dynamic";

export default async function NewCampaignPage() {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();
  const { data: clients } = await db
    .from("clients")
    .select("id, company")
    .eq("org_id", orgId)
    .order("company");

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/campaigns"><ArrowLeft className="h-4 w-4" /> Quay lại</Link>
        </Button>
      </div>
      <div>
        <h1 className="text-2xl font-semibold">Tạo campaign</h1>
      </div>
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Thông tin campaign</CardTitle>
        </CardHeader>
        <CardContent>
          <NewCampaignForm clients={clients ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
