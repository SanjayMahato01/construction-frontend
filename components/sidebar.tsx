"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { organizations } from "@/lib/mock-data";
import {
  Building2, LayoutDashboard, FolderKanban, KanbanSquare, HardHat,
  Package, ClipboardCheck, Settings, LogOut, ChevronLeft, ChevronRight,
  Users, ShieldCheck,
  Bell,
  FileText,
  Receipt,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useState, useEffect } from "react";


const navItems = [
  { href: "/dashboard",     label: "Dashboard",     icon: LayoutDashboard, roles: ["ORG_ADMIN","PROJECT_MANAGER","SITE_ENGINEER","CONTRACTOR","SUPER_ADMIN"] },
  { href: "/projects",      label: "Projects",      icon: FolderKanban,    roles: ["ORG_ADMIN","PROJECT_MANAGER","SITE_ENGINEER","SUPER_ADMIN"] },
  { href: "/tasks",         label: "Task Board",    icon: KanbanSquare,    roles: ["ORG_ADMIN","PROJECT_MANAGER","SITE_ENGINEER","CONTRACTOR","SUPER_ADMIN"] },
  { href: "/users",         label: "Team & Users",  icon: Users,           roles: ["ORG_ADMIN","SUPER_ADMIN"] },
  { href: "/contractors",   label: "Contractors",   icon: HardHat,         roles: ["ORG_ADMIN","PROJECT_MANAGER","SUPER_ADMIN"] },
  { href: "/inventory",     label: "Inventory",     icon: Package,         roles: ["ORG_ADMIN","PROJECT_MANAGER","SITE_ENGINEER","SUPER_ADMIN"] },
  { href: "/approvals",     label: "Approvals",     icon: ClipboardCheck,  roles: ["ORG_ADMIN","PROJECT_MANAGER","SUPER_ADMIN"] },
  { href: "/invoices",      label: "Invoices",      icon: FileText,        roles: ["ORG_ADMIN","PROJECT_MANAGER","CONTRACTOR","SUPER_ADMIN"] },
  { href: "/expenses",      label: "Expenses",      icon: Receipt,         roles: ["ORG_ADMIN","PROJECT_MANAGER","SUPER_ADMIN"] },
  { href: "/activity",      label: "Activity Log",  icon: Activity,        roles: ["ORG_ADMIN","PROJECT_MANAGER","SITE_ENGINEER","CONTRACTOR","SUPER_ADMIN"] },  // ← NEW
  { href: "/notifications", label: "Notifications", icon: Bell,            roles: ["ORG_ADMIN","PROJECT_MANAGER","SITE_ENGINEER","CONTRACTOR","SUPER_ADMIN"] },
  { href: "/settings",      label: "Settings",      icon: Settings,        roles: ["ORG_ADMIN","PROJECT_MANAGER","SITE_ENGINEER","CONTRACTOR","SUPER_ADMIN"] },
];
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, selectedOrgId } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("sidebar_collapsed");
    if (stored) setCollapsed(stored === "true");
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem("sidebar_collapsed", String(!c));
      return !c;
    });
  };

  if (!user) return null;

  const org = organizations.find((o) => o.id === selectedOrgId);
  const visibleItems = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <TooltipProvider>
      <aside
        className={cn(
          "h-screen sticky top-0 flex flex-col bg-card border-r transition-all duration-300",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        {/* Logo */}
        <div className={cn("h-16 flex items-center border-b px-4 gap-3", collapsed && "justify-center px-2")}>
          <div className="h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-bold leading-tight truncate">BuildFlow</div>
              <div className="text-[10px] text-muted-foreground truncate">{org?.name ?? "Workspace"}</div>
            </div>
          )}
        </div>

        {/* Org badge */}
        {!collapsed && org && (
          <div className="px-3 pt-3">
            <div className="rounded-lg bg-gradient-to-r from-blue-500/10 to-orange-500/10 border px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center text-white text-[10px] font-bold">
                  {org.logo}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{org.name}</div>
                  <div className="text-[10px] text-muted-foreground">{org.industry}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {!collapsed && (
            <p className="px-3 pb-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              Menu
            </p>
          )}
          {visibleItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;

            const link = (
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  collapsed && "justify-center px-0"
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && active && <ChevronRight className="ml-auto h-4 w-4" />}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger >{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }
            return <div key={item.href}>{link}</div>;
          })}
        </nav>

        {/* Footer */}
        <div className="border-t p-2 space-y-1">
          {!collapsed && user.role === "SUPER_ADMIN" && (
            <Link
              href="/organization"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted"
            >
              <ShieldCheck className="h-[18px] w-[18px]" /> Switch Organization
            </Link>
          )}

          {collapsed ? (
            <Tooltip>
              <TooltipTrigger >
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-full"
                  onClick={() => { logout(); router.replace("/login"); }}
                >
                  <LogOut className="h-[18px] w-[18px]" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Logout</TooltipContent>
            </Tooltip>
          ) : (
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-muted-foreground"
              onClick={() => { logout(); router.replace("/login"); }}
            >
              <LogOut className="h-[18px] w-[18px]" /> Logout
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "w-full text-muted-foreground",
              collapsed ? "justify-center" : "justify-start gap-3"
            )}
            onClick={toggle}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <><ChevronLeft className="h-4 w-4" /> Collapse</>
            )}
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}