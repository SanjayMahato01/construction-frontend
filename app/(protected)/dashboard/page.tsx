"use client";

import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { useGetDashboardQuery } from "@/store/api/dashboardApi";
import { useSocketEvent } from "@/lib/socket/useSocketEvent";
import { SOCKET_EVENTS } from "@/lib/socket/events";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  FolderKanban, HardHat, ListTodo, AlertTriangle, Package, DollarSign, TrendingUp, Activity,
  Bell, CheckCheck, ClipboardCheck, FileText,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
} from "recharts";
import { type Role } from "@/lib/permissions";

const notificationIcon: Record<string, any> = {
  TASK_ASSIGNED: ListTodo,
  TASK_STATUS_CHANGED: ListTodo,
  TASK_COMMENT_ADDED: Bell,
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
  PROJECT_MEMBER_ADDED: Activity,
  DOCUMENT_UPLOADED: FileText,
  MENTION: Bell,
};

// Roles that must NOT see the Recent Notifications card
const HIDE_NOTIFICATIONS_ROLES = new Set<Role>(["CONTRACTOR", "SITE_ENGINEER"]);

function timeAgo(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function DashboardPage() {
  // Read user from the auth slice
  const user = useAppSelector(selectCurrentUser);
  const currentRole = user?.role as string;

  // ✅ `keepUnusedDataFor` lives on the endpoint (dashboardApi.ts), not here.
  const { data, isLoading, isError, refetch } = useGetDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  useSocketEvent(SOCKET_EVENTS.DASHBOARD_UPDATED,           () => refetch());
  useSocketEvent(SOCKET_EVENTS.TASK_CREATED,                () => refetch());
  useSocketEvent(SOCKET_EVENTS.TASK_UPDATED,                () => refetch());
  useSocketEvent(SOCKET_EVENTS.TASK_ASSIGNED,               () => refetch());
  useSocketEvent(SOCKET_EVENTS.PROJECT_CREATED,             () => refetch());
  useSocketEvent(SOCKET_EVENTS.PROJECT_UPDATED,             () => refetch());
  useSocketEvent(SOCKET_EVENTS.MILESTONE_UPDATED,           () => refetch());
  useSocketEvent(SOCKET_EVENTS.INVOICE_CREATED,             () => refetch());
  useSocketEvent(SOCKET_EVENTS.INVOICE_UPDATED,             () => refetch());
  useSocketEvent(SOCKET_EVENTS.MATERIAL_REQUEST_CREATED,    () => refetch());
  useSocketEvent(SOCKET_EVENTS.MATERIAL_REQUEST_UPDATED,    () => refetch());
  useSocketEvent(SOCKET_EVENTS.INVENTORY_CREATED,           () => refetch());
  useSocketEvent(SOCKET_EVENTS.INVENTORY_UPDATED,           () => refetch());
  useSocketEvent(SOCKET_EVENTS.INVENTORY_DELETED,           () => refetch());

  if (isLoading || !data) {
    return (
      <div className="space-y-6 max-w-[1600px] mx-auto">
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center">
        <p className="text-sm text-muted-foreground">Failed to load dashboard.</p>
        <Button onClick={() => refetch()} className="mt-3" size="sm">Retry</Button>
      </div>
    );
  }

  const { stats, charts, projects, recentNotifications, role, scope } = data;

  // Prefer the server-returned role; fall back to the slice for safety
  const effectiveRole = (role as Role) ?? currentRole;

  // Hide notifications for CONTRACTOR / SITE_ENGINEER
  const showNotifications = effectiveRole
    ? !HIDE_NOTIFICATIONS_ROLES.has(effectiveRole)
    : true;

  const statCards = [
    { label: "Total Projects", value: stats.totalProjects, icon: FolderKanban, color: "text-blue-600", bg: "bg-blue-500/10" },
    { label: "Active Sites", value: stats.activeSites, icon: Activity, color: "text-green-600", bg: "bg-green-500/10" },
    { label: "Contractors", value: stats.contractors, icon: HardHat, color: "text-orange-600", bg: "bg-orange-500/10" },
    { label: "Pending Tasks", value: stats.pendingTasks, icon: ListTodo, color: "text-purple-600", bg: "bg-purple-500/10" },
    { label: "Delayed Milestones", value: stats.delayedMilestones, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-500/10" },
    { label: "Material Requests", value: stats.materialRequests, icon: Package, color: "text-cyan-600", bg: "bg-cyan-500/10" },
    { label: "Estimated Budget", value: `₹${(stats.estimatedBudget / 10000000).toFixed(1)}Cr`, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-500/10" },
    { label: "Actual Expenses", value: `₹${(stats.actualExpenses / 10000000).toFixed(1)}Cr`, icon: TrendingUp, color: "text-rose-600", bg: "bg-rose-500/10" },
  ];

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-muted-foreground">
            {scope === "organization"
              ? "Real-time snapshot of your organization"
              : `Your assigned work · ${(effectiveRole ?? "").replace("_", " ").toLowerCase()}`}
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 border-green-500/40 text-green-600">
          <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" /> Live
        </Badge>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className={`h-10 w-10 rounded-lg ${s.bg} flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 ${s.color}`} />
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-bold">{s.value}</div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Budget vs Actual Expenses</CardTitle>
            <CardDescription>In ₹ lakhs per project</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={charts.budgetChartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <RTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="estimated" name="Estimated" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual" fill="#f97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Task Distribution</CardTitle>
            <CardDescription>Across visible projects</CardDescription>
          </CardHeader>
          <CardContent>
            {charts.taskStatusData.length === 0 ? (
              <p className="text-xs text-muted-foreground py-12 text-center">No tasks yet.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={charts.taskStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3}>
                      {charts.taskStatusData.map((e) => <Cell key={e.name} fill={e.color} />)}
                    </Pie>
                    <RTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {charts.taskStatusData.map((t) => (
                    <div key={t.name} className="flex items-center gap-2 text-xs">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
                      <span className="text-muted-foreground capitalize">{t.name}</span>
                      <span className="ml-auto font-medium">{t.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className={`grid grid-cols-1 gap-4 ${showNotifications ? "lg:grid-cols-3" : ""}`}>
        <Card className={showNotifications ? "lg:col-span-2" : ""}>
          <CardHeader>
            <CardTitle className="text-base">Project Progress</CardTitle>
            <CardDescription>Completion percentage per project</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {projects.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No projects assigned.</p>
            ) : (
              projects.map((p) => (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-muted-foreground">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} className="h-2" />
                </div>
              ))
            )}
            <div className="pt-2 border-t">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Overall Progress</span>
                <Badge variant="secondary">{stats.overallProgress}%</Badge>
              </div>
              <Progress value={stats.overallProgress} className="h-2.5 mt-2" />
            </div>
          </CardContent>
        </Card>

        {showNotifications && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                Recent Notifications
                {stats.unreadNotifications > 0 && (
                  <Badge className="bg-orange-500 hover:bg-orange-500 text-white text-[10px]">
                    {stats.unreadNotifications}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>Latest activity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {recentNotifications.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">No notifications.</p>
              ) : (
                recentNotifications.map((n) => {
                  const Icon = notificationIcon[n.type] ?? Bell;
                  return (
                    <div
                      key={n.id}
                      className={`flex items-start gap-2 p-2 rounded-lg ${!n.read ? "bg-blue-500/5" : ""}`}
                    >
                      <div className="h-7 w-7 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs leading-tight truncate ${!n.read ? "font-semibold" : ""}`}>
                          {n.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{timeAgo(n.createdAt)}</p>
                      </div>
                      {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />}
                    </div>
                  );
                })
              )}
              <Button variant="outline" className="w-full mt-2" size="sm" >
                <a href="/notifications">View all</a>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="bg-gradient-to-r from-blue-600 to-orange-500 text-white border-0">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm text-blue-100">Overall Budget Utilization</div>
            <div className="text-3xl font-bold mt-1">{stats.utilization}%</div>
            <div className="text-xs text-blue-100 mt-1">
              ₹{stats.actualExpenses.toLocaleString()} of ₹{stats.estimatedBudget.toLocaleString()}
            </div>
          </div>
          <div className="w-full sm:w-64">
            <Progress value={stats.utilization} className="h-3 bg-white/20" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}