import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImportWizard } from "./import-wizard";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ImportKocsPage() {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();
  const { data: verticals } = await db
    .from("verticals")
    .select("*")
    .eq("org_id", orgId)
    .order("name");
  const { data: existing } = await db
    .from("kocs")
    .select("id, name, email, phone")
    .eq("org_id", orgId);
  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/kocs"><ArrowLeft className="h-4 w-4" /> Quay lại KOC pool</Link>
        </Button>
      </div>
      <div>
        <h1 className="text-2xl font-semibold">Import KOC từ file</h1>
        <p className="text-sm text-muted-foreground">Chấp nhận CSV, XLSX, XLS.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Tải lên</CardTitle>
        </CardHeader>
        <CardContent>
          <ImportWizard verticals={verticals ?? []} existing={existing ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
