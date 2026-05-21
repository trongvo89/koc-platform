import { redirect } from "next/navigation";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase/server";
import type { AppUser } from "@/lib/types";

export async function requireAdmin(): Promise<AppUser> {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) {
    redirect("/login");
  }

  const admin = createSupabaseAdminClient();
  const { data: appUser } = await admin
    .from("users")
    .select("*")
    .eq("email", user.email!)
    .maybeSingle();

  if (!appUser) {
    // Auto-provision: any logged-in user is added to the single MVP org as staff.
    const { data: org } = await admin.from("organizations").select("id").eq("slug", "my-agency").single();
    const { data: created } = await admin
      .from("users")
      .insert({
        org_id: org!.id,
        email: user.email!,
        name: user.user_metadata?.full_name || user.email!.split("@")[0],
        role: "admin",
      })
      .select()
      .single();
    return created as AppUser;
  }
  return appUser as AppUser;
}

export async function getOrgId() {
  const me = await requireAdmin();
  return me.org_id;
}
