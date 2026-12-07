"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Activity, Search, ChevronLeft, ChevronRight, FileText, ClipboardCheck,
  Package, HardHat, FolderKanban, Users, DollarSign, Upload, ListChecks,
  UserPlus, LogIn, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useGetActivityLogsQuery,
  type ActivityLogItem,
} from "@/store/api/activityApi";
import { useSocketEvent } from "@/lib/socket/useSocketEvent";

const PAGE_SIZE = 8;

// Map each AuditAction to icon + color + human verb
const actionMeta: Record<
  string,
  { icon: any; color: string; verb: string; group: string }
> = {
  PROJECT_CREATED:            { icon: FolderKanban,  color: "text-blue-600 bg-blue-500/10",       verb: "created project",        group: "project" },
  PROJECT_UPDATED:            { icon: FolderKanban,  color: "text-blue-600 bg-blue-500/10",       verb: "updated project",        group: "project" },
  PROJECT_STATUS_CHANGED:     { icon: FolderKanban,  color: "text-amber-600 bg-amber-500/10",     verb: "changed project status", group: "project" },
  PROJECT_DELETED:            { icon: FolderKanban,  color: "text-red-600 bg-red-500/10",         verb: "deleted project",        group: "project" },
  TASK_CREATED:               { icon: ListChecks,    color: "text-indigo-600 bg-indigo-500/10",   verb: "created task",           group: "task" },
  TASK_UPDATED:               { icon: ListChecks,    color: "text-indigo-600 bg-indigo-500/10",   verb: "updated task",           group: "task" },
  TASK_STATUS_CHANGED:        { icon: ListChecks,    color: "text-blue-600 bg-blue-500/10",       verb: "changed task status",    group: "task" },
  TASK_ASSIGNED:              { icon: Users,         color: "text-purple-600 bg-purple-500/10",   verb: "assigned task",          group: "task" },
  TASK_DELETED:               { icon: ListChecks,    color: "text-red-600 bg-red-500/10",         verb: "deleted task",           group: "task" },
  MATERIAL_REQUEST_CREATED:   { icon: Package,       color: "text-cyan-600 bg-cyan-500/10",       verb: "requested material",     group: "inventory" },
  MATERIAL_REQUEST_APPROVED:  { icon: Package,       color: "text-green-600 bg-green-500/10",     verb: "approved material request", group: "inventory" },
  MATERIAL_REQUEST_REJECTED:  { icon: Package,       color: "text-red-600 bg-red-500/10",         verb: "rejected material request", group: "inventory" },
  ALLOCATION_CREATED:         { icon: Package,       color: "text-cyan-600 bg-cyan-500/10",       verb: "allocated inventory",    group: "inventory" },
  INVENTORY_UPDATED:          { icon: Package,       color: "text-amber-600 bg-amber-500/10",     verb: "updated inventory",      group: "inventory" },
  APPROVAL_SUBMITTED:         { icon: ClipboardCheck,color: "text-orange-600 bg-orange-500/10",   verb: "submitted for approval", group: "approval" },
  APPROVAL_APPROVED:          { icon: ClipboardCheck,color: "text-green-600 bg-green-500/10",     verb: "approved",               group: "approval" },
  APPROVAL_REJECTED:          { icon: ClipboardCheck,color: "text-red-600 bg-red-500/10",         verb: "rejected",               group: "approval" },
  INVOICE_SUBMITTED:          { icon: FileText,      color: "text-purple-600 bg-purple-500/10",   verb: "submitted invoice",      group: "invoice" },
  INVOICE_APPROVED:           { icon: FileText,      color: "text-green-600 bg-green-500/10",     verb: "approved invoice",       group: "invoice" },
  INVOICE_REJECTED:           { icon: FileText,      color: "text-red-600 bg-red-500/10",         verb: "rejected invoice",       group: "invoice" },
  INVOICE_PAID:               { icon: FileText,      color: "text-emerald-600 bg-emerald-500/10", verb: "marked invoice paid",    group: "invoice" },
  EXPENSE_CREATED:            { icon: DollarSign,    color: "text-rose-600 bg-rose-500/10",       verb: "logged expense",         group: "expense" },
  EXPENSE_APPROVED:           { icon: DollarSign,    color: "text-green-600 bg-green-500/10",     verb: "approved expense",       group: "expense" },
  MEMBER_ADDED:               { icon: UserPlus,      color: "text-emerald-600 bg-emerald-500/10", verb: "added member",           group: "member" },
  MEMBER_REMOVED:             { icon: Users,         color: "text-red-600 bg-red-500/10",         verb: "removed member",         group: "member" },
  CONTRACTOR_ASSIGNED:        { icon: HardHat,       color: "text-cyan-600 bg-cyan-500/10",       verb: "assigned contractor",    group: "contractor" },
  CONTRACTOR_REMOVED:         { icon: HardHat,       color: "text-red-600 bg-red-500/10",         verb: "removed contractor",     group: "contractor" },
  DOCUMENT_UPLOADED:          { icon: Upload,        color: "text-blue-600 bg-blue-500/10",       verb: "uploaded document",      group: "document" },
  DOCUMENT_DELETED:           { icon: Upload,        color: "text-red-600 bg-red-500/10",         verb: "deleted document",       group: "document" },
  USER_LOGIN:                 { icon: LogIn,         color: "text-slate-600 bg-slate-500/10",     verb: "logged in",              group: "user" },
  USER_LOGOUT:                { icon: LogIn,         color: "text-slate-600 bg-slate-500/10",     verb: "logged out",             group: "user" },
  USER_CREATED:               { icon: UserPlus,      color: "text-emerald-600 bg-emerald-500/10", verb: "created user",           group: "user" },
  USER_ROLE_CHANGED:          { icon: Users,         color: "text-purple-600 bg-purple-500/10",   verb: "changed user role",      group: "user" },
  USER_IMPERSONATED:          { icon: ShieldCheck,   color: "text-purple-600 bg-purple-500/10",   verb: "impersonated user",      group: "user" },
  USER_IMPERSONATION_STOPPED: { icon: ShieldCheck,   color: "text-purple-600 bg-purple-500/10",   verb: "stopped impersonation",  group: "user" },
  ORGANIZATION_DELETED:       { icon: ShieldCheck,   color: "text-red-600 bg-red-500/10",         verb: "deleted organization",   group: "system" },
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

function fullTimestamp(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// Live events are kept here so they don't break server pagination.
// They get merged with page 1 data for display.
type LiveLog = ActivityLogItem;

export default function ActivityPage() {
  const [q, setQ] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [liveLogs, setLiveLogs] = useState<LiveLog[]>([]);

  const { data, isLoading, isFetching } = useGetActivityLogsQuery({
    q,
    group: groupFilter,
    actorId: actorFilter,
    page,
    limit: PAGE_SIZE,
  });

  // ── Live updates ─────────────────────────────────────────────
  useSocketEvent<ActivityLogItem>("activity:new", (log) => {
    // Only prepend when we're on page 1 with no filters — otherwise
    // it would break pagination/filtered views. Refetch instead.
    if (page === 1 && !q && groupFilter === "all" && actorFilter === "all") {
      setLiveLogs((prev) => [log, ...prev].slice(0, PAGE_SIZE * 3));
    }
  });

  // Merge live items with server page 1, de-duped by id
  const items = useMemo(() => {
    const serverItems = data?.data ?? [];
    if (page !== 1) return serverItems;
    const serverIds = new Set(serverItems.map((i) => i.id));
    const fresh = liveLogs.filter((l) => !serverIds.has(l.id));
    return [...fresh, ...serverItems];
  }, [data?.data, liveLogs, page]);

  const actors = data?.actors ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = data?.pagination.totalPages ?? 1;

  // Accept `string | null` because the Select component can emit null
  const handleFilterChange =
    (setter: (v: string) => void) =>
    (v: string | null) => {
      setter(v ?? "all");
      setPage(1);
    };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 text-blue-600" /> Activity Log
          </h1>
          <p className="text-sm text-muted-foreground">
            Audit trail of important actions across your organization
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 border-green-500/40 text-green-600">
          <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" /> Live
        </Badge>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by actor, resource..."
            className="pl-9"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
          />
        </div>
        <Select value={groupFilter} onValueChange={handleFilterChange(setGroupFilter)}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            <SelectItem value="project">Projects</SelectItem>
            <SelectItem value="task">Tasks</SelectItem>
            <SelectItem value="inventory">Inventory</SelectItem>
            <SelectItem value="approval">Approvals</SelectItem>
            <SelectItem value="invoice">Invoices</SelectItem>
            <SelectItem value="expense">Expenses</SelectItem>
            <SelectItem value="member">Members</SelectItem>
            <SelectItem value="contractor">Contractors</SelectItem>
            <SelectItem value="document">Documents</SelectItem>
            <SelectItem value="user">Users</SelectItem>
          </SelectContent>
        </Select>
        <Select value={actorFilter} onValueChange={handleFilterChange(setActorFilter)}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actors</SelectItem>
            {actors.map((a) => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Timeline ({total}){isFetching && <span className="ml-2 text-xs text-muted-foreground">updating…</span>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3 py-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center mb-3">
                <Activity className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium">No activity found</p>
              <p className="text-xs text-muted-foreground mt-1">Adjust filters or search terms.</p>
            </div>
          ) : (
            <ol className="relative border-l border-border ml-2 space-y-5 pl-5">
              {items.map((log) => {
                const meta = actionMeta[log.action] ?? {
                  icon: Activity, color: "text-slate-600 bg-slate-500/10",
                  verb: log.action.toLowerCase(), group: "other",
                };
                const Icon = meta.icon;
                return (
                  <li key={log.id} className="relative">
                    <span className={cn(
                      "absolute -left-[33px] top-1 h-7 w-7 rounded-full border-2 border-background flex items-center justify-center",
                      meta.color
                    )}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>

                    <div className="flex items-start gap-3">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-white text-[10px] font-semibold">
                          {log.actorAvatar}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="text-sm flex items-center gap-2 flex-wrap">
                          <span className="font-semibold">{log.actorName}</span>
                          <span className="text-muted-foreground">{meta.verb}</span>
                          <span className="font-medium text-foreground">{log.resourceLabel}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {meta.group}
                          </Badge>
                          <span title={fullTimestamp(log.createdAt)}>{timeAgo(log.createdAt)}</span>
                          <span>·</span>
                          <span className="font-mono">{log.resourceId.slice(0, 8)}</span>
                        </div>

                        {log.metadata && Object.keys(log.metadata).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {Object.entries(log.metadata).map(([k, v]) => (
                              <span
                                key={k}
                                className="text-[11px] bg-muted px-2 py-0.5 rounded-md text-muted-foreground"
                              >
                                <span className="font-medium text-foreground">{k}:</span>{" "}
                                {typeof v === "object" ? JSON.stringify(v) : String(v)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {/* Pagination */}
          {total > PAGE_SIZE && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <p className="text-xs text-muted-foreground">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline" size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <span className="text-xs text-muted-foreground px-2">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline" size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}