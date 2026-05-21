import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { LogoutButton } from "@/components/admin/logout-button";
import { LayoutDashboard, Users, Briefcase, Megaphone, Tag } from "lucide-react";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/campaigns", label: "Campaign", icon: Megaphone },
  { href: "/admin/kocs", label: "KOC pool", icon: Users },
  { href: "/admin/clients", label: "Clients", icon: Briefcase },
  { href: "/admin/settings/verticals", label: "Verticals", icon: Tag },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  return (
    <div className="flex min-h-screen">
      <aside className="hidden md:flex w-60 flex-col border-r bg-muted/30">
        <div className="px-6 py-5 border-b">
          <div className="font-semibold tracking-tight">KOC Platform</div>
          <div className="text-xs text-muted-foreground mt-1">Agency admin</div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-accent transition-colors"
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t text-xs">
          <div className="font-medium truncate">{me.name}</div>
          <div className="text-muted-foreground truncate">{me.email}</div>
          <div className="mt-3"><LogoutButton /></div>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <div className="md:hidden border-b px-4 py-3 flex items-center justify-between">
          <div className="font-semibold">KOC Platform</div>
          <LogoutButton />
        </div>
        <div className="p-6 md:p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
