"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Bell, CheckCheck, ListChecks, AlertTriangle, Package, FileText,
  ClipboardCheck, UserPlus, MessageSquare, HardHat, ExternalLink,
  ChevronLeft, ChevronRight, ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  type NotificationItem,
} from "@/store/api/notificationApi";
import { useSocketEvent } from "@/lib/socket/useSocketEvent";

const PAGE_SIZE = 10;

const typeMeta: Record<string, { icon: any; color: string; label: string }> = {
  TASK_ASSIGNED:              { icon: ListChecks,     color: "text-blue-600 bg-blue-500/10",       label: "Task" },
  TASK_STATUS_CHANGED:        { icon: ListChecks,     color: "text-blue-600 bg-blue-500/10",       label: "Task" },
  TASK_COMMENT_ADDED:         { icon: MessageSquare,  color: "text-indigo-600 bg-indigo-500/10",   label: "Comment" },
  MILESTONE_DUE_SOON:         { icon: AlertTriangle,  color: "text-amber-600 bg-amber-500/10",     label: "Milestone" },
  MILESTONE_COMPLETED:        { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",     label: "Milestone" },
  PHASE_COMPLETED:            { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",     label: "Phase" },
  MATERIAL_REQUEST_SUBMITTED: { icon: Package,        color: "text-cyan-600 bg-cyan-500/10",       label: "Material" },
  MATERIAL_REQUEST_APPROVED:  { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",     label: "Material" },
  MATERIAL_REQUEST_REJECTED:  { icon: AlertTriangle,  color: "text-red-600 bg-red-500/10",         label: "Material" },
  ALLOCATION_CREATED:         { icon: Package,        color: "text-cyan-600 bg-cyan-500/10",       label: "Allocation" },
  APPROVAL_REQUIRED:          { icon: ClipboardCheck, color: "text-orange-600 bg-orange-500/10",   label: "Approval" },
  APPROVAL_COMPLETED:         { icon: ClipboardCheck, color: "text-green-600 bg-green-500/10",    label: "Approval" },
  INVOICE_SUBMITTED:          { icon: FileText,       color: "text-purple-600 bg-purple-500/10",   label: "Invoice" },
  INVOICE_APPROVED:           { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",     label: "Invoice" },
  INVOICE_REJECTED:           { icon: AlertTriangle,  color: "text-red-600 bg-red-500/10",         label: "Invoice" },
  EXPENSE_APPROVED:           { icon: CheckCheck,     color: "text-green-600 bg-green-500/10",     label: "Expense" },
  CONTRACTOR_ASSIGNED:        { icon: HardHat,        color: "text-cyan-600 bg-cyan-500/10",       label: "Contractor" },
  PROJECT_MEMBER_ADDED:       { icon: UserPlus,       color: "text-emerald-600 bg-emerald-500/10", label: "Team" },
  DOCUMENT_UPLOADED:          { icon: FileText,       color: "text-blue-600 bg-blue-500/10",       label: "Document" },
  MENTION:                    { icon: MessageSquare,  color: "text-indigo-600 bg-indigo-500/10",   label: "Mention" },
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

function normalizeLive(raw: any): NotificationItem {
  return {
    id: raw.id,
    type: raw.type,
    title: raw.title,
    read: raw.read === true || !!raw.readAt,
    readAt: raw.readAt ?? null,
    resourceType: raw.resourceType ?? null,
    resourceId: raw.resourceId ?? null,
    href: raw.href ?? null,
    createdAt: raw.createdAt,
  };
}

type Tab = "unread" | "read";

export default function NotificationsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("unread");   // default: unread only
  const [page, setPage] = useState(1);
  const [liveItems, setLiveItems] = useState<NotificationItem[]>([]);
  const [selected, setSelected] = useState<NotificationItem | null>(null);

  const { data, isLoading, isFetching, refetch } = useGetNotificationsQuery({
    tab, page, limit: PAGE_SIZE,
  });

  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAllRead }] = useMarkAllNotificationsReadMutation();

  useSocketEvent<any>("notification:new", (raw) => {
    // Live items only make sense on the unread tab, first page
    if (page === 1 && tab === "unread") {
      const n = normalizeLive(raw);
      setLiveItems((prev) => [n, ...prev.filter((x) => x.id !== n.id)].slice(0, PAGE_SIZE * 2));
    }
  });

  // Reset paging + live merge when the tab changes
  useEffect(() => {
    setPage(1);
    setLiveItems([]);
  }, [tab]);

  const serverItems = data?.data ?? [];
  const serverIds = new Set(serverItems.map((i) => i.id));
  const liveOnly = page === 1
    ? liveItems.filter((l) => !serverIds.has(l.id))
    : [];

  // Merge live items into the displayed list for the active tab
  const items = (() => {
    if (tab === "unread") {
      const merged = [...liveOnly.filter((n) => !n.read), ...serverItems];
      return merged;
    }
    // read tab: live items that have been marked read in-session
    const readLive = liveItems.filter((l) => l.read && !serverIds.has(l.id));
    return [...readLive, ...serverItems];
  })();

  const serverUnread = data?.pagination.unread ?? 0;
  const serverAll    = data?.pagination.all ?? 0;

  // Live-only contributions to the badges
  const liveUnread = liveOnly.filter((n) => !n.read).length;
  const liveRead   = liveOnly.filter((n) =>  n.read).length;

  const unreadCount = serverUnread + liveUnread;
  const allCount    = serverAll + liveUnread + liveRead;
  const readCount   = allCount - unreadCount;   // always consistent

  const total = tab === "unread"
    ? (data?.pagination.total ?? 0) + liveOnly.filter((n) => !n.read).length
    : (data?.pagination.total ?? 0) + liveOnly.filter((n) =>  n.read).length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleMarkRead = async (id: string) => {
    try {
      await markRead(id).unwrap();
      setLiveItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setSelected((s) => (s && s.id === id ? { ...s, read: true } : s));
      refetch(); // refresh pagination counts from server
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markAllRead().unwrap();
      setLiveItems((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success(`${res.count} notification${res.count === 1 ? "" : "s"} marked as read`);
      refetch();
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const openNotification = (n: NotificationItem) => {
    setSelected(n);
    if (!n.read) handleMarkRead(n.id);
  };

  const openResource = () => {
    if (!selected?.href) return;
    const href = selected.href;
    setSelected(null);
    router.push(href);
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
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={markingAllRead || unreadCount === 0}
          >
            <CheckCheck className="h-4 w-4 mr-2" /> Mark all read
          </Button>
        </div>
      </div>

      {/* Tabs — only Unread and Read */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList>
          <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
          <TabsTrigger value="read">Read ({readCount})</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          <Card>
            <CardContent className="p-2">
              {isLoading ? (
                <div className="space-y-2 py-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Bell className="h-7 w-7 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium">
                    {tab === "unread" ? "You're all caught up" : "No read notifications yet"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {tab === "unread"
                      ? "No unread notifications to show."
                      : "Notifications you've read will appear here."}
                  </p>
                </div>
              ) : (
                items.map((n) => {
                  const meta = typeMeta[n.type] ?? {
                    icon: Bell, color: "text-slate-600 bg-slate-500/10", label: "System",
                  };
                  const Icon = meta.icon;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => openNotification(n)}
                      className={cn(
                        "w-full text-left flex items-start gap-3 p-3 rounded-lg transition-colors group",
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
                            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                                {meta.label}
                              </span>
                              <span>·</span>
                              <span>{timeAgo(n.createdAt)}</span>
                            </div>
                          </div>

                          <span className="h-7 w-7 shrink-0 flex items-center justify-center rounded-md text-muted-foreground group-hover:bg-muted">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}

              {/* Pagination */}
              {total > PAGE_SIZE && (
                <div className="flex items-center justify-between mt-4 pt-3 border-t px-3">
                  <p className="text-xs text-muted-foreground">
                    Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline" size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1 || isFetching}
                    >
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </Button>
                    <span className="text-xs text-muted-foreground px-2">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline" size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages || isFetching}
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Notification modal ──────────────────────────────── */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-md">
          {selected && (() => {
            const meta = typeMeta[selected.type] ?? {
              icon: Bell, color: "text-slate-600 bg-slate-500/10", label: "System",
            };
            const Icon = meta.icon;
            return (
              <>
                <DialogHeader>
                  <div className="flex items-start gap-3">
                    <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center shrink-0", meta.color)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <DialogTitle className="text-base leading-tight">{selected.title}</DialogTitle>
                      <DialogDescription className="text-xs mt-1">
                        {meta.label} · {timeAgo(selected.createdAt)}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="text-sm text-muted-foreground space-y-1">
                  {selected.resourceType && (
                    <p>
                      <span className="text-foreground font-medium">Type:</span>{" "}
                      {selected.resourceType}
                    </p>
                  )}
                  {selected.resourceId && (
                    <p className="font-mono text-xs">
                      <span className="text-foreground font-medium font-sans">ID:</span>{" "}
                      {selected.resourceId.slice(0, 12)}
                    </p>
                  )}
                </div>

                <DialogFooter className="gap-2 sm:gap-2">
                  {!selected.read ? (
                    <Button variant="outline" size="sm" onClick={() => handleMarkRead(selected.id)}>
                      <CheckCheck className="h-4 w-4 mr-2" /> Mark read
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground mr-auto self-center">
                      Marked as read
                    </span>
                  )}
                  {selected.href && (
                    <Button size="sm" onClick={openResource}>
                      Open <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  )}
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}