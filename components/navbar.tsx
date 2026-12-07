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
  Settings,
  User,
  UserX,
  Eye,
  CheckCheck,
  ListChecks,
  AlertTriangle,
  Package,
  FileText,
  ClipboardCheck,
  UserPlus,
  MessageSquare,
  HardHat,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
import {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  type NotificationItem,
} from "@/store/api/notificationApi";
import { useSocketEvent } from "@/lib/socket/useSocketEvent";
import { SOCKET_EVENTS } from "@/lib/socket/events";

const typeIcon: Record<string, any> = {
  TASK_ASSIGNED: ListChecks,
  TASK_STATUS_CHANGED: ListChecks,
  TASK_COMMENT_ADDED: MessageSquare,
  MILESTONE_DUE_SOON: AlertTriangle,
  MILESTONE_COMPLETED: CheckCheck,
  PHASE_COMPLETED: CheckCheck,
  MATERIAL_REQUEST_SUBMITTED: Package,
  MATERIAL_REQUEST_APPROVED: CheckCheck,
  MATERIAL_REQUEST_REJECTED: AlertTriangle,
  ALLOCATION_CREATED: Package,
  APPROVAL_REQUIRED: ClipboardCheck,
  APPROVAL_COMPLETED: ClipboardCheck,
  INVOICE_SUBMITTED: FileText,
  INVOICE_APPROVED: CheckCheck,
  INVOICE_REJECTED: AlertTriangle,
  EXPENSE_APPROVED: CheckCheck,
  CONTRACTOR_ASSIGNED: HardHat,
  PROJECT_MEMBER_ADDED: UserPlus,
  DOCUMENT_UPLOADED: FileText,
  MENTION: MessageSquare,
};

function timeAgo(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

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
  const [confirmAction, setConfirmAction] = useState<"logout" | "stopImpersonate" | null>(null);

  // ✅ Custom dropdown state
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // ✅ Unread count (only need pagination.unread)
  const { data: unreadData, refetch: refetchUnread } = useGetNotificationsQuery(
    { tab: "unread", page: 1, limit: 1 },
    { skip: !user, refetchOnMountOrArgChange: true }
  );

  // ✅ Latest 5 for the dropdown
  const { data: latestData, refetch: refetchLatest } = useGetNotificationsQuery(
    { tab: "all", page: 1, limit: 5 },
    { skip: !user, refetchOnMountOrArgChange: true }
  );

  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAllRead }] = useMarkAllNotificationsReadMutation();

  useSocketEvent(SOCKET_EVENTS.NOTIFICATION_NEW, () => {
    refetchUnread();
    refetchLatest();
  });

  useEffect(() => {
    if (user) {
      refetchUnread();
      refetchLatest();
    }
  }, [pathname, user, refetchUnread, refetchLatest]);

  // ✅ Click outside → close dropdown
  useEffect(() => {
    if (!notifOpen) return;
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [notifOpen]);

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

  const handleMarkRead = async (id: string) => {
    try {
      await markRead(id).unwrap();
      refetchUnread();
      refetchLatest();
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markAllRead().unwrap();
      toast.success(`${res.count} notification${res.count === 1 ? "" : "s"} marked as read`);
      refetchUnread();
      refetchLatest();
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const openNotification = (n: NotificationItem) => {
    if (!n.read) handleMarkRead(n.id);
    setNotifOpen(false);
    router.push("/notifications");
  };

  if (!user) return null;

  const isImpersonating = !!impersonatedBy;
  const displayName = user.name ?? "User";
  const roleLabel = user.role.replaceAll("_", " ").toLowerCase();
  const initials =
    displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "U";

  const canSettings = isRouteAllowed("/settings", user.role);
  const canNotifications = isRouteAllowed("/notifications", user.role);

  const unread = unreadData?.pagination.unread ?? 0;
  const latest = latestData?.data ?? [];

  return (
    <>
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
            onClick={() => setConfirmAction("stopImpersonate")}
            disabled={stopping}
          >
            <UserX className="h-4 w-4 mr-1.5" />
            Exit impersonation
          </Button>
        </div>
      )}

      <header className="sticky top-0 z-30 h-16 border-b bg-background/80 backdrop-blur-md flex items-center gap-3 px-4 lg:px-6">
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

        <Button variant="ghost" size="icon" onClick={toggleFullscreen} title="Toggle fullscreen">
          {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
        </Button>

        {canNotifications && (
          <div className="relative" ref={notifRef}>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              title="Notifications"
              onClick={() => setNotifOpen((o) => !o)}
              aria-haspopup="true"
              aria-expanded={notifOpen}
            >
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-orange-500 text-[10px] font-bold text-white flex items-center justify-center">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Button>

            {notifOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-80 rounded-lg border bg-popover text-popover-foreground shadow-lg z-50 overflow-hidden animate-in fade-in-0 zoom-in-95"
              >
                <div className="flex items-center justify-between px-3 py-2 border-b">
                  <span className="text-sm font-semibold">Notifications</span>
                  {unread > 0 && (
                    <button
                      type="button"
                      className="text-xs inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-muted disabled:opacity-50"
                      onClick={handleMarkAllRead}
                      disabled={markingAllRead}
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto">
                  {latest.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <Bell className="h-7 w-7 text-muted-foreground mb-2" />
                      <p className="text-xs text-muted-foreground">No notifications</p>
                    </div>
                  ) : (
                    latest.map((n) => {
                      const Icon = typeIcon[n.type] ?? Bell;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openNotification(n)}
                          className={`w-full text-left flex items-start gap-2 px-3 py-2.5 border-b last:border-b-0 hover:bg-muted/50 transition-colors ${
                            !n.read ? "bg-blue-500/5" : ""
                          }`}
                        >
                          <div className="h-7 w-7 rounded-md bg-muted flex items-center justify-center shrink-0 mt-0.5">
                            <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs leading-tight truncate ${
                                !n.read ? "font-semibold" : "font-medium"
                              }`}
                            >
                              {n.title}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {timeAgo(n.createdAt)}
                            </p>
                          </div>
                          {!n.read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="border-t p-2">
                  <button
                    type="button"
                    className="w-full text-xs py-1.5 rounded hover:bg-muted"
                    onClick={() => {
                      setNotifOpen(false);
                      router.push("/notifications");
                    }}
                  >
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <ThemeToggle />

        <div className="flex items-center gap-2 px-2">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-gradient-to-br from-blue-600 to-orange-500 text-white text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:block text-left">
            <div className="text-sm font-medium leading-tight">{displayName}</div>
            <div className="text-[11px] text-muted-foreground capitalize">{roleLabel}</div>
          </div>
        </div>
      </header>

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