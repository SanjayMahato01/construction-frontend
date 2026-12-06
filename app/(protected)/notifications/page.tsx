"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { notifications as seedNotifications, Notification, NotificationType } from "@/lib/mock-data";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Bell, CheckCheck, ListChecks, AlertTriangle, Package, FileText,
  ClipboardCheck, UserPlus, MessageSquare, HardHat, ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const typeMeta: Record<
  NotificationType,
  { icon: any; color: string; label: string }
> = {
  TASK_ASSIGNED:             { icon: ListChecks,     color: "text-blue-600 bg-blue-500/10",         label: "Task" },
  TASK_STATUS_CHANGED:       { icon: ListChecks,     color: "text-blue-600 bg-blue-500/10",         label: "Task" },
  TASK_COMMENT_ADDED:        { icon: MessageSquare,  color: "text-indigo-600 bg-indigo-500/10",     label: "Comment" },
  MILESTONE_DUE_SOON:        { icon: AlertTriangle,  color: "text-amber-600 bg-amber-500/10",       label: "Milestone" },
  MILESTONE_COMPLETED:       { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",       label: "Milestone" },
  MATERIAL_REQUEST_SUBMITTED:{ icon: Package,        color: "text-cyan-600 bg-cyan-500/10",         label: "Material" },
  MATERIAL_REQUEST_APPROVED: { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",       label: "Material" },
  MATERIAL_REQUEST_REJECTED: { icon: AlertTriangle,  color: "text-red-600 bg-red-500/10",           label: "Material" },
  INVOICE_SUBMITTED:         { icon: FileText,       color: "text-purple-600 bg-purple-500/10",     label: "Invoice" },
  INVOICE_APPROVED:          { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",       label: "Invoice" },
  INVOICE_REJECTED:          { icon: AlertTriangle,  color: "text-red-600 bg-red-500/10",           label: "Invoice" },
  APPROVAL_REQUIRED:         { icon: ClipboardCheck, color: "text-orange-600 bg-orange-500/10",     label: "Approval" },
  CONTRACTOR_ASSIGNED:       { icon: HardHat,        color: "text-cyan-600 bg-cyan-500/10",         label: "Contractor" },
  PROJECT_MEMBER_ADDED:      { icon: UserPlus,       color: "text-emerald-600 bg-emerald-500/10",   label: "Team" },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>(seedNotifications);
  const [tab, setTab] = useState<"all" | "unread" | "read">("all");

  const userItems = useMemo(
    () => items.filter((n) => n.userId === user?.id),
    [items, user?.id]
  );

  const filtered = useMemo(() => {
    if (tab === "unread") return userItems.filter((n) => !n.read);
    if (tab === "read") return userItems.filter((n) => n.read);
    return userItems;
  }, [userItems, tab]);

  const unreadCount = userItems.filter((n) => !n.read).length;

  const markRead = (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = () => {
    setItems((prev) =>
      prev.map((n) => (n.userId === user?.id ? { ...n, read: true } : n))
    );
    toast.success("All notifications marked as read");
  };

  const markAllUnread = () => {
    setItems((prev) =>
      prev.map((n) => (n.userId === user?.id ? { ...n, read: false } : n))
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            Notifications
            {unreadCount > 0 && (
              <Badge className="bg-orange-500 hover:bg-orange-500 text-white">
                {unreadCount} new
              </Badge>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            Assignments, approvals, deadlines and project activity
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4 mr-2" /> Mark all read
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={markAllUnread}>
              Mark all unread
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="all">All ({userItems.length})</TabsTrigger>
          <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
          <TabsTrigger value="read">Read ({userItems.length - unreadCount})</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          <Card>
            <CardContent className="p-2">
              {filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Bell className="h-7 w-7 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium">You're all caught up</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    No {tab !== "all" ? tab : ""} notifications to show.
                  </p>
                </div>
              )}

              {filtered.map((n) => {
                const meta = typeMeta[n.type];
                const Icon = meta.icon;
                return (
                  <div
                    key={n.id}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-lg transition-colors group",
                      !n.read ? "bg-blue-500/5 hover:bg-blue-500/10" : "hover:bg-muted/50"
                    )}
                  >
                    <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center shrink-0", meta.color)}>
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={cn("text-sm leading-tight", !n.read ? "font-semibold" : "font-medium")}>
                              {n.title}
                            </p>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />}
                          </div>
                          {n.body && (
                            <p className="text-xs text-muted-foreground mt-1">{n.body}</p>
                          )}
                          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                              {meta.label}
                            </span>
                            <span>·</span>
                            <span>{timeAgo(n.createdAt)}</span>
                            {n.actorName && (
                              <>
                                <span>·</span>
                                <span className="flex items-center gap-1">
                                  {n.actorAvatar && (
                                    <Avatar className="h-4 w-4">
                                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-white text-[8px]">
                                        {n.actorAvatar}
                                      </AvatarFallback>
                                    </Avatar>
                                  )}
                                  {n.actorName}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {n.href && (
                            <Button  variant="ghost" size="sm" className="h-7 px-2">
                              <Link href={n.href} onClick={() => markRead(n.id)}>
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span className="sr-only">Open</span>
                              </Link>
                            </Button>
                          )}
                          {!n.read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => markRead(n.id)}
                            >
                              Mark read
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}