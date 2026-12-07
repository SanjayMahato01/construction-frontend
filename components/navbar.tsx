"use client";

import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Bell,
  LogOut,
  Maximize,
  Minimize,
  Menu,
  Search,
  Settings,
  User,
  UserX,
  Eye,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Sidebar } from "./sidebar";
import { useAppSelector } from "@/store/hooks";
import {
  selectCurrentUser,
  selectImpersonatedBy,
} from "@/store/slices/authSlice";
import {
  useLogoutMutation,
  useStopImpersonateMutation,
} from "@/store/api/authApi";
import { ROUTE_LABELS, isRouteAllowed } from "@/lib/permissions";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog"; 

const UNREAD_NOTIFICATIONS = 3;

function getPageTitle(pathname: string): string {
  if (ROUTE_LABELS[pathname]) return ROUTE_LABELS[pathname];
  const match = Object.keys(ROUTE_LABELS)
    .filter((k) => pathname === k || pathname.startsWith(k + "/"))
    .sort((a, b) => b.length - a.length)[0];
  return match ? ROUTE_LABELS[match] : "Dashboard";
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const user = useAppSelector(selectCurrentUser);
  const impersonatedBy = useAppSelector(selectImpersonatedBy);

  const [logout, { isLoading: loggingOut }] = useLogoutMutation();
  const [stopImpersonate, { isLoading: stopping }] = useStopImpersonateMutation();

  const [isFullscreen, setIsFullscreen] = useState(false);

  // 👇 New: confirmation modal state
  const [confirmAction, setConfirmAction] = useState<"logout" | "stopImpersonate" | null>(null);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen toggle failed", err);
    }
  };

  // ── Actual actions (called only after confirmation) ───────────────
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
  const displayName = user.name ?? "User";
  const roleLabel = user.role.replaceAll("_", " ").toLowerCase();
  const initials =
    displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "U";

  const canSettings = isRouteAllowed("/settings", user.role);
  const canNotifications = isRouteAllowed("/notifications", user.role);
  const canProfile = true;

  const unread = UNREAD_NOTIFICATIONS;

  return (
    <>
      {/* Impersonation banner */}
      {isImpersonating && (
        <div className="sticky top-0 z-40 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Impersonating <strong>{displayName}</strong>{" "}
              <span className="opacity-80">({user.role})</span>
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="bg-white/15 border-white/40 text-white hover:bg-white/25 shrink-0"
            onClick={() => setConfirmAction("stopImpersonate")}   // 👈 confirm first
            disabled={stopping}
          >
            <UserX className="h-4 w-4 mr-1.5" />
            Exit impersonation
          </Button>
        </div>
      )}

      <header className="sticky top-0 z-30 h-16 border-b bg-background/80 backdrop-blur-md flex items-center gap-3 px-4 lg:px-6">
        {/* Mobile sidebar trigger */}
        <Sheet>
          <SheetTrigger>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <Sidebar />
          </SheetContent>
        </Sheet>

        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold truncate">{getPageTitle(pathname)}</h2>
          <p className="text-xs text-muted-foreground hidden sm:block">
            Welcome back, {displayName.split(" ")[0]}
          </p>
        </div>

        <div className="hidden md:flex items-center gap-2 rounded-lg border bg-muted/40 px-3 h-9 w-64">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search projects, tasks..."
            className="bg-transparent outline-none text-sm flex-1 placeholder:text-muted-foreground"
          />
        </div>

        <Button variant="ghost" size="icon" onClick={toggleFullscreen} title="Toggle fullscreen">
          {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
        </Button>

        {canNotifications && (
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={() => router.push("/notifications")}
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-orange-500 text-[10px] font-bold text-white flex items-center justify-center">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Button>
        )}

        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="ghost" className="gap-2 px-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-gradient-to-br from-blue-600 to-orange-500 text-white text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block text-left">
                <div className="text-sm font-medium leading-tight">{displayName}</div>
                <div className="text-[11px] text-muted-foreground capitalize">{roleLabel}</div>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />

            {canProfile && (
              <DropdownMenuItem onClick={() => router.push("/profile")}>
                <User className="mr-2 h-4 w-4" /> Profile
              </DropdownMenuItem>
            )}
            {canSettings && (
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <Settings className="mr-2 h-4 w-4" /> Settings
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            {isImpersonating ? (
              <DropdownMenuItem
                className="text-purple-600 focus:text-purple-600"
                onClick={() => setConfirmAction("stopImpersonate")}   // 👈
                disabled={stopping}
              >
                <UserX className="mr-2 h-4 w-4" />
                Exit impersonation
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                onClick={() => setConfirmAction("logout")}            // 👈
                disabled={loggingOut}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* ── Logout confirmation ─────────────────────────────────── */}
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

      {/* ── Exit impersonation confirmation ─────────────────────── */}
      <ConfirmDialog
        open={confirmAction === "stopImpersonate"}
        title="Exit impersonation?"
        description={
          <>
            You are currently acting as <strong>{displayName}</strong>. Exit to return
            to your super admin account.
          </>
        }
        confirmLabel="Exit impersonation"
        variant="default"
        loading={stopping}
        onConfirm={performStopImpersonate}
        onClose={() => setConfirmAction(null)}
      />
    </>
  );
}