"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Building2, LayoutDashboard, FolderKanban, KanbanSquare, HardHat,
  Package, ClipboardCheck, Settings, LogOut, ChevronLeft, ChevronRight,
  Users, ShieldCheck, Bell, FileText, Receipt, Activity, UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState, useEffect } from "react";
import { useAppSelector } from "@/store/hooks";
import {
  selectCurrentUser,
  selectImpersonatedBy,
} from "@/store/slices/authSlice";
import {
  useLogoutMutation,
  useStopImpersonateMutation,
} from "@/store/api/authApi";
import { isRouteAllowed } from "@/lib/permissions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";

// ─── Nav definition ──────────────────────────────────────────────────
const NAV_ITEMS = [
  { href: "/dashboard",     label: "Dashboard",     icon: LayoutDashboard },
  { href: "/projects",      label: "Projects",      icon: FolderKanban },
  { href: "/tasks",         label: "Task Board",    icon: KanbanSquare },
  { href: "/users",         label: "Team & Users",  icon: Users },
  { href: "/inventory",     label: "Inventory",     icon: Package },
  { href: "/approvals",     label: "Approvals",     icon: ClipboardCheck },
  { href: "/invoices",      label: "Invoices",      icon: FileText },
  { href: "/expenses",      label: "Expenses",      icon: Receipt },
  { href: "/activity",      label: "Activity Log",  icon: Activity },
  { href: "/notifications", label: "Notifications", icon: Bell },
  // { href: "/settings",      label: "Settings",      icon: Settings },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const user = useAppSelector(selectCurrentUser);
  const impersonatedBy = useAppSelector(selectImpersonatedBy);

  const [logout, { isLoading: loggingOut }] = useLogoutMutation();
  const [stopImpersonate, { isLoading: stopping }] = useStopImpersonateMutation();

  const [collapsed, setCollapsed] = useState(false);

  // 👇 confirmation state
  const [confirmAction, setConfirmAction] = useState<"logout" | "stopImpersonate" | null>(null);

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

  // ── Actual actions (run only after confirm) ─────────────────────
  const performLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      /* slice cleared by onQueryStarted */
    } finally {
      setConfirmAction(null);
      router.replace("/login");
    }
  };

  const performStopImpersonate = async () => {
    const toastId = toast.loading("Returning to your admin session…");
    try {
      await stopImpersonate().unwrap();
      toast.success("Impersonation ended", {
        id: toastId,
        description: "You are back to your super admin account.",
      });
      setConfirmAction(null);
      router.replace("/organization");
    } catch (err: any) {
      toast.error("Failed to exit impersonation", {
        id: toastId,
        description: err?.data?.error ?? "Something went wrong.",
      });
    }
  };

  if (!user) return null;

  const isImpersonating = !!impersonatedBy;
  const visibleItems = NAV_ITEMS.filter((item) =>
    isRouteAllowed(item.href, user.role)
  );

  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const orgName = isSuperAdmin ? "All Organizations" : user.organizationId;
  const orgInitial = (user.name?.[0] ?? "B").toUpperCase();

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
              <div className="text-[10px] text-muted-foreground truncate">{orgName}</div>
            </div>
          )}
        </div>

        {/* Org badge */}
        {!collapsed && (
          <div className="px-3 pt-3">
            <div className="rounded-lg bg-gradient-to-r from-blue-500/10 to-orange-500/10 border px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center text-white text-[10px] font-bold">
                  {orgInitial}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{user.name}</div>
                  <div className="text-[10px] text-muted-foreground capitalize">
                    {user.role.replaceAll("_", " ").toLowerCase()}
                  </div>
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
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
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
                  <TooltipTrigger>{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }
            return <div key={item.href}>{link}</div>;
          })}
        </nav>

        {/* Footer */}
        <div className="border-t p-2 space-y-1">
          {!collapsed && isSuperAdmin && (
            <Link
              href="/organization"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted"
            >
              <ShieldCheck className="h-[18px] w-[18px]" /> Switch Organization
            </Link>
          )}

          {/* 👇 Logout / Exit impersonation — always opens confirm */}
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-full"
                  onClick={() =>
                    setConfirmAction(isImpersonating ? "stopImpersonate" : "logout")
                  }
                >
                  {isImpersonating ? (
                    <UserX className="h-[18px] w-[18px]" />
                  ) : (
                    <LogOut className="h-[18px] w-[18px]" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {isImpersonating ? "Exit impersonation" : "Logout"}
              </TooltipContent>
            </Tooltip>
          ) : isImpersonating ? (
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-purple-600 hover:text-purple-600"
              onClick={() => setConfirmAction("stopImpersonate")}
              disabled={stopping}
            >
              <UserX className="h-[18px] w-[18px]" />
              {stopping ? "Exiting…" : "Exit impersonation"}
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-muted-foreground"
              onClick={() => setConfirmAction("logout")}
              disabled={loggingOut}
            >
              <LogOut className="h-[18px] w-[18px]" />
              {loggingOut ? "Logging out…" : "Logout"}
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

      {/* ── Confirmations (rendered outside aside, still inside TooltipProvider scope is fine) */}
      <ConfirmDialog
        open={confirmAction === "logout"}
        title="Log out?"
        description="You'll need to sign in again to continue. Any unsaved changes will be lost."
        confirmLabel="Log out"
        variant="destructive"
        loading={loggingOut}
        onConfirm={performLogout}
        onClose={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === "stopImpersonate"}
        title="Exit impersonation?"
        description={
          <>
            You are currently acting as <strong>{user.name}</strong>. Exit to
            return to your super admin account.
          </>
        }
        confirmLabel="Exit impersonation"
        variant="default"
        loading={stopping}
        onConfirm={performStopImpersonate}
        onClose={() => setConfirmAction(null)}
      />
    </TooltipProvider>
  );
}