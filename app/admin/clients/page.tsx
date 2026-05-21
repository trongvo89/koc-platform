import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClientsManager } from "./clients-manager";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();
  const { data: clients } = await db
    .from("clients")
    .select("*")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Clients</h1>
        <p className="text-sm text-muted-foreground">Quản lý danh sách brand / khách hàng.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Danh sách</CardTitle>
        </CardHeader>
        <CardContent>
          <ClientsManager initial={clients ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
