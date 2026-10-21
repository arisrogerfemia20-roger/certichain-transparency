import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { FileBadge, GraduationCap, Home, LayoutDashboard, ShieldCheck } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, SidebarFooter,
} from "@/components/ui/sidebar";
import { Logo } from "./Logo";
import { NetworkStatus, WalletControl } from "./WalletControl";

const nav = [
  { title: "Dashboard Admin", url: "/admin", icon: LayoutDashboard },
  { title: "Daftar Sertifikat", url: "/certificates", icon: FileBadge },
  { title: "Dashboard Mahasiswa", url: "/student", icon: GraduationCap },
  { title: "Verifikasi", url: "/verify", icon: ShieldCheck },
] as const;

function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-4"><Logo dark /></SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((n) => (
                <SidebarMenuItem key={n.url}>
                  <SidebarMenuButton asChild isActive={path === n.url} tooltip={n.title}>
                    <Link to={n.url}><n.icon /><span>{n.title}</span></Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Beranda"><Link to="/"><Home /><span>Beranda</span></Link></SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function DashboardShell({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
           <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-3 border-b bg-background/85 px-4 py-2 backdrop-blur">
            <SidebarTrigger />
             <span className="text-xs font-medium text-muted-foreground"><NetworkStatus /></span>
             <div className="ml-auto"><WalletControl /></div>
          </header>
          <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
              </div>
              {actions}
            </div>
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export function Panel({ title, description, children, className = "" }: { title?: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-xl border bg-card shadow-card ${className}`}>
      {title && (
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
