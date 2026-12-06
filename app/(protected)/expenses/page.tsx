"use client";
import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { expenses as seedExpenses, Expense, projects } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import {
  DollarSign, Search, Package, HardHat, Truck, Wrench, Users,
  FileCheck, Plus, TrendingUp, AlertTriangle, Receipt,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from "recharts";

const categoryMeta: Record<Expense["category"], { label: string; icon: any; color: string; chartColor: string }> = {
  material:   { label: "Material",   icon: Package,   color: "bg-cyan-500/10 text-cyan-600",       chartColor: "#06b6d4" },
  contractor: { label: "Contractor", icon: HardHat,   color: "bg-orange-500/10 text-orange-600",   chartColor: "#f97316" },
  equipment:  { label: "Equipment",  icon: Wrench,    color: "bg-purple-500/10 text-purple-600",   chartColor: "#a855f7" },
  labor:      { label: "Labor",      icon: Users,     color: "bg-blue-500/10 text-blue-600",       chartColor: "#3b82f6" },
  transport:  { label: "Transport",  icon: Truck,     color: "bg-amber-500/10 text-amber-600",     chartColor: "#f59e0b" },
  permit:     { label: "Permit",     icon: FileCheck, color: "bg-emerald-500/10 text-emerald-600", chartColor: "#10b981" },
  misc:       { label: "Misc",       icon: Receipt,   color: "bg-slate-500/10 text-slate-600",     chartColor: "#64748b" },
};

export default function ExpensesPage() {
  const { user } = useAuth();
  const [expenses] = useState<Expense[]>(seedExpenses);
  const [q, setQ] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      const matchQ =
        e.note?.toLowerCase().includes(q.toLowerCase()) ||
        e.projectName.toLowerCase().includes(q.toLowerCase()) ||
        e.createdByName.toLowerCase().includes(q.toLowerCase());
      const matchProject = projectFilter === "all" || e.projectId === projectFilter;
      const matchCategory = categoryFilter === "all" || e.category === categoryFilter;
      return matchQ && matchProject && matchCategory;
    });
  }, [expenses, q, projectFilter, categoryFilter]);

  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);

  // Group by project for the chart
  const byProject = useMemo(() => {
    const map = new Map<string, { name: string; spent: number; budget: number }>();
    projects.forEach((p) => map.set(p.id, { name: p.name.split(" ")[0], spent: 0, budget: p.budget }));
    expenses.forEach((e) => {
      const entry = map.get(e.projectId);
      if (entry) entry.spent += e.amount;
    });
    return Array.from(map.values()).filter((v) => v.spent > 0 || v.budget > 0);
  }, [expenses]);

  // Group by category for pie
  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => map.set(e.category, (map.get(e.category) || 0) + e.amount));
    return Array.from(map.entries()).map(([cat, value]) => ({
      name: categoryMeta[cat as Expense["category"]].label,
      value,
      color: categoryMeta[cat as Expense["category"]].chartColor,
    }));
  }, [expenses]);

  // Budget alerts — projects over 90% utilization
  const budgetAlerts = projects
    .map((p) => ({
      ...p,
      utilization: Math.round((expenses.filter((e) => e.projectId === p.id).reduce((s, e) => s + e.amount, 0) / p.budget) * 100),
    }))
    .filter((p) => p.utilization > 0)
    .sort((a, b) => b.utilization - a.utilization);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            Track project spend, budget utilization and cost breakdown
          </p>
        </div>
        <Button><Plus className="h-4 w-4 mr-2" /> Log Expense</Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Spent",       value: totalSpent,                                       color: "text-rose-600",    bg: "bg-rose-500/10" },
          { label: "Material Cost",     value: expenses.filter(e=>e.category==="material").reduce((s,e)=>s+e.amount,0),     color: "text-cyan-600",    bg: "bg-cyan-500/10" },
          { label: "Contractor Cost",   value: expenses.filter(e=>e.category==="contractor").reduce((s,e)=>s+e.amount,0),   color: "text-orange-600",  bg: "bg-orange-500/10" },
          { label: "Other",             value: expenses.filter(e=>!["material","contractor"].includes(e.category)).reduce((s,e)=>s+e.amount,0), color: "text-blue-600",    bg: "bg-blue-500/10" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                <DollarSign className={`h-4 w-4 ${s.color}`} />
              </div>
              <div className={`text-2xl font-bold ${s.color}`}>
                ₹{(s.value / 100000).toFixed(1)}L
              </div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="budget">Budget Alerts</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle className="text-base">Spent vs Budget by Project</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={byProject}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `${(v/100000).toFixed(0)}L`} />
                    <RTooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                     
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="budget" name="Budget" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="spent"  name="Spent"  fill="#f97316" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">By Category</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3}>
                      {byCategory.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <RTooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                    
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1 mt-2">
                  {byCategory.map((c) => (
                    <div key={c.name} className="flex items-center gap-2 text-xs">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                      <span className="text-muted-foreground flex-1">{c.name}</span>
                      <span className="font-medium">₹{(c.value / 100000).toFixed(1)}L</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TRANSACTIONS */}
        <TabsContent value="transactions" className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search notes, project, person..." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={projectFilter} >
              <SelectTrigger className="w-full sm:w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={categoryFilter}>
              <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {Object.entries(categoryMeta).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Transactions ({filtered.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No expenses found.</p>}
              {filtered.map((e) => {
                const meta = categoryMeta[e.category];
                const Icon = meta.icon;
                return (
                  <div key={e.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30">
                    <div className={`h-10 w-10 rounded-lg ${meta.color} flex items-center justify-center shrink-0`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{e.note || meta.label}</span>
                        <Badge variant="outline" className="text-[10px]">{meta.label}</Badge>
                        {e.sourceType === "invoice" && <Badge variant="secondary" className="text-[10px]">From invoice</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {e.projectName} · by {e.createdByName} · {e.date}
                      </div>
                    </div>
                    <div className="font-bold text-sm">₹{e.amount.toLocaleString("en-IN")}</div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* BUDGET ALERTS */}
        <TabsContent value="budget" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Budget Utilization</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {budgetAlerts.map((p) => (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{p.name}</span>
                    <div className="flex items-center gap-2">
                      {p.utilization >= 90 && (
                        <Badge variant="outline" className="border-red-500/40 text-red-600 text-[10px]">
                          <AlertTriangle className="h-3 w-3 mr-1" />Over budget risk
                        </Badge>
                      )}
                      <span className={p.utilization >= 90 ? "text-red-600 font-semibold" : "text-muted-foreground"}>
                        {p.utilization}%
                      </span>
                    </div>
                  </div>
                  <Progress
                    value={Math.min(p.utilization, 100)}
                    className={`h-2 ${p.utilization >= 90 ? "[&>div]:bg-red-500" : p.utilization >= 70 ? "[&>div]:bg-amber-500" : ""}`}
                  />
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Budget ₹{(p.budget / 10000000).toFixed(2)}Cr</span>
                    <span>Utilized ₹{((p.budget * p.utilization / 100) / 10000000).toFixed(2)}Cr</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}