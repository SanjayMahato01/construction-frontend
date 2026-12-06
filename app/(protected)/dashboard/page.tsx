"use client";
import { useAuth } from "@/lib/auth-context";
import { dashboardStats, budgetChartData, progressChartData, taskStatusData, projects, approvals } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  FolderKanban, HardHat, ListTodo, AlertTriangle, Package, DollarSign, TrendingUp, Activity,
  ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, LineChart, Line,
} from "recharts";

const stats = [
  { label: "Total Projects", value: dashboardStats.totalProjects, icon: FolderKanban, color: "text-blue-600", bg: "bg-blue-500/10", trend: "+2 this month", up: true },
  { label: "Active Sites", value: dashboardStats.activeSites, icon: Activity, color: "text-green-600", bg: "bg-green-500/10", trend: "+1 this week", up: true },
  { label: "Contractors", value: dashboardStats.contractors, icon: HardHat, color: "text-orange-600", bg: "bg-orange-500/10", trend: "3 active", up: true },
  { label: "Pending Tasks", value: dashboardStats.pendingTasks, icon: ListTodo, color: "text-purple-600", bg: "bg-purple-500/10", trend: "-5 since Mon", up: false },
  { label: "Delayed Milestones", value: dashboardStats.delayedMilestones, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-500/10", trend: "Needs attention", up: false },
  { label: "Material Requests", value: dashboardStats.materialRequests, icon: Package, color: "text-cyan-600", bg: "bg-cyan-500/10", trend: "4 pending", up: true },
  { label: "Estimated Budget", value: `₹${(dashboardStats.estimatedBudget / 10000000).toFixed(1)}Cr`, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-500/10", trend: "Across 10 projects", up: true },
  { label: "Actual Expenses", value: `₹${(dashboardStats.actualExpenses / 10000000).toFixed(1)}Cr`, icon: TrendingUp, color: "text-rose-600", bg: "bg-rose-500/10", trend: "66% utilized", up: true },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const utilization = Math.round((dashboardStats.actualExpenses / dashboardStats.estimatedBudget) * 100);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-muted-foreground">Real-time snapshot of your construction operations</p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 border-green-500/40 text-green-600">
          <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" /> Live
        </Badge>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className={`h-10 w-10 rounded-lg ${s.bg} flex items-center justify-center`}>
                    <Icon className={`h-5 w-5 ${s.color}`} />
                  </div>
                  <span className={`text-xs flex items-center gap-1 ${s.up ? "text-green-600" : "text-red-600"}`}>
                    {s.up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-bold">{s.value}</div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">{s.trend}</div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Budget vs Actual */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Budget vs Actual Expenses</CardTitle>
            <CardDescription>In ₹ lakhs per project</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={budgetChartData} barGap={4}>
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

        {/* Task status pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Task Distribution</CardTitle>
            <CardDescription>Across all active projects</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={taskStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3}>
                  {taskStatusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <RTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {taskStatusData.map((t) => (
                <div key={t.name} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
                  <span className="text-muted-foreground">{t.name}</span>
                  <span className="ml-auto font-medium">{t.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Project progress + recent approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Project Progress</CardTitle>
            <CardDescription>Completion percentage per project</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {projects.map((p) => (
              <div key={p.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-muted-foreground">{p.progress}%</span>
                </div>
                <Progress value={p.progress} className="h-2" />
              </div>
            ))}
            <div className="pt-2 border-t">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Overall Progress</span>
                <Badge variant="secondary">{dashboardStats.overallProgress}%</Badge>
              </div>
              <Progress value={dashboardStats.overallProgress} className="h-2.5 mt-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Approvals</CardTitle>
            <CardDescription>Pending review</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {approvals.filter((a) => a.status === "pending").slice(0, 4).map((a) => (
              <div key={a.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50">
                <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{a.resource}</div>
                  <div className="text-xs text-muted-foreground">{a.type} · {a.stage}</div>
                </div>
              </div>
            ))}
            <Button variant="outline" className="w-full mt-2" size="sm">View all approvals</Button>
          </CardContent>
        </Card>
      </div>

      {/* Budget utilization banner */}
      <Card className="bg-gradient-to-r from-blue-600 to-orange-500 text-white border-0">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm text-blue-100">Overall Budget Utilization</div>
            <div className="text-3xl font-bold mt-1">{utilization}%</div>
            <div className="text-xs text-blue-100 mt-1">₹{dashboardStats.actualExpenses.toLocaleString()} of ₹{dashboardStats.estimatedBudget.toLocaleString()}</div>
          </div>
          <div className="w-full sm:w-64">
            <Progress value={utilization} className="h-3 bg-white/20" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}