"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import {
  DollarSign,
  Search,
  Package,
  HardHat,
  Truck,
  Wrench,
  Users,
  FileCheck,
  Plus,
  AlertTriangle,
  Receipt,
  Loader2,
  Pencil,
  Trash2,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import {
  useListExpensesQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useDeleteExpenseMutation,
  expenseApi,
  type ExpenseRecord,
  type ExpenseCategory,
} from "@/store/api/expenseApi";
import { useListProjectsQuery } from "@/store/api/projectApi"; // adjust path
import { SOCKET_EVENTS } from "@/lib/socket/events";
import { useSocketEvent } from "@/lib/socket/useSocketEvent";

// ─── Types ─────────────────────────────────────────────────────────
interface ProjectOption {
  id: string;
  name: string;
  budget?: number;
}

// ─── Category metadata ─────────────────────────────────────────────
const categoryMeta: Record<
  ExpenseCategory,
  { label: string; icon: any; color: string; chartColor: string }
> = {
  material: {
    label: "Material",
    icon: Package,
    color: "bg-cyan-500/10 text-cyan-600",
    chartColor: "#06b6d4",
  },
  contractor: {
    label: "Contractor",
    icon: HardHat,
    color: "bg-orange-500/10 text-orange-600",
    chartColor: "#f97316",
  },
  equipment: {
    label: "Equipment",
    icon: Wrench,
    color: "bg-purple-500/10 text-purple-600",
    chartColor: "#a855f7",
  },
  labor: {
    label: "Labor",
    icon: Users,
    color: "bg-blue-500/10 text-blue-600",
    chartColor: "#3b82f6",
  },
  transport: {
    label: "Transport",
    icon: Truck,
    color: "bg-amber-500/10 text-amber-600",
    chartColor: "#f59e0b",
  },
  permit: {
    label: "Permit",
    icon: FileCheck,
    color: "bg-emerald-500/10 text-emerald-600",
    chartColor: "#10b981",
  },
  misc: {
    label: "Misc",
    icon: Receipt,
    color: "bg-slate-500/10 text-slate-600",
    chartColor: "#64748b",
  },
  invoice: {
    label: "Invoice",
    icon: FileText,
    color: "bg-rose-500/10 text-rose-600",
    chartColor: "#f43f5e",
  },
};

const CATEGORY_KEYS = Object.keys(categoryMeta) as ExpenseCategory[];

// ─── Shared chart styling ──────────────────────────────────────────
const chartTooltipStyle: React.CSSProperties = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
  padding: "8px 12px",
  boxShadow: "0 4px 12px hsl(var(--foreground) / 0.08)",
};

// ✅ recharts-safe formatter: value can be undefined, cast via Number()
const formatInrLakh = (
  value: unknown,
  name: unknown
): [string, string] => {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return [`₹${(safe / 100000).toFixed(2)}L`, String(name ?? "")];
};

// ─── Page ──────────────────────────────────────────────────────────
export default function ExpensesPage() {
  const user = useAppSelector(selectCurrentUser);
  const dispatch = useDispatch();

  const [q, setQ] = useState("");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">(
    "all"
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRecord | null>(null);

  // ─── Live socket invalidation ────────────────────────────────────
  const invalidate = () => {
    dispatch(
      expenseApi.util.invalidateTags([{ type: "Expense", id: "LIST" }])
    );
  };
  useSocketEvent(SOCKET_EVENTS.DASHBOARD_UPDATED, invalidate);

  // ─── Queries ─────────────────────────────────────────────────────
  const { data, isLoading, isFetching, isError, refetch } =
    useListExpensesQuery(
      {
        userId: user?.id ?? "",
        ...(projectFilter !== "all" ? { projectId: projectFilter } : {}),
        ...(categoryFilter !== "all" ? { category: categoryFilter } : {}),
        ...(q.trim() ? { search: q.trim() } : {}),
      },
      { skip: !user, refetchOnMountOrArgChange: true }
    );

  const { data: projectsRes } = useListProjectsQuery(undefined, {
    skip: !user,
  });

  const expenses: ExpenseRecord[] = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data as unknown as ExpenseRecord[];
    return (data as { data?: ExpenseRecord[] }).data ?? [];
  }, [data]);

  const projects: ProjectOption[] = useMemo(() => {
    const raw = (projectsRes as any)?.data ?? [];
    const arr: any[] = Array.isArray(raw) ? raw : raw?.data ?? [];
    return arr.map((p) => ({
      id: String(p.id),
      name: String(p.name),
      budget: p.budget != null ? Number(p.budget) : undefined,
    }));
  }, [projectsRes]);

  const [deleteExpense] = useDeleteExpenseMutation();

  // ─── Derived metrics ─────────────────────────────────────────────
  const totalSpent = useMemo(
    () => expenses.reduce((s, e) => s + e.amount, 0),
    [expenses]
  );

  const byProject = useMemo(() => {
    const map = new Map<
      string,
      { name: string; spent: number; budget: number }
    >();

    for (const p of projects) {
      map.set(p.id, {
        name: p.name.split(" ")[0],
        spent: 0,
        budget: Number(p.budget) || 0,
      });
    }

    for (const e of expenses) {
      const entry = map.get(e.projectId);
      if (entry) {
        entry.spent += e.amount;
      } else if (e.projectName) {
        map.set(e.projectId, {
          name: e.projectName.split(" ")[0],
          spent: e.amount,
          budget: 0,
        });
      }
    }

    return Array.from(map.values()).filter(
      (v) => v.spent > 0 || v.budget > 0
    );
  }, [expenses, projects]);

  const byCategory = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of expenses) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    }
    return Array.from(map.entries())
      .map(([cat, value]) => ({
        name: categoryMeta[cat].label,
        value,
        color: categoryMeta[cat].chartColor,
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const byCategoryTotal = useMemo(
    () => byCategory.reduce((s, c) => s + c.value, 0),
    [byCategory]
  );

  const budgetAlerts = useMemo(() => {
    return projects
      .map((p) => {
        const spent = expenses
          .filter((e) => e.projectId === p.id)
          .reduce((s, e) => s + e.amount, 0);
        const budget = Number(p.budget) || 0;
        const utilization =
          budget > 0 ? Math.round((spent / budget) * 100) : 0;
        return { id: p.id, name: p.name, budget, spent, utilization };
      })
      .filter((p) => p.spent > 0 || p.budget > 0)
      .sort((a, b) => b.utilization - a.utilization);
  }, [projects, expenses]);

  // ─── Handlers ────────────────────────────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (e: ExpenseRecord) => {
    setEditing(e);
    setDialogOpen(true);
  };

  const handleDelete = async (e: ExpenseRecord) => {
    if (
      !confirm(
        `Delete this ₹${e.amount.toLocaleString("en-IN")} expense? This cannot be undone.`
      )
    )
      return;
    try {
      await deleteExpense({ expenseId: e.id }).unwrap();
      toast.success("Expense deleted");
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to delete expense");
    }
  };

  // ─── Guards ──────────────────────────────────────────────────────
  if (!user)
    return (
      <div className="p-6 text-sm text-muted-foreground">Loading session…</div>
    );
  if (isLoading)
    return (
      <div className="p-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading expenses…
      </div>
    );
  if (isError)
    return (
      <div className="space-y-3 p-6">
        <p className="text-sm text-red-600">Failed to load expenses.</p>
        <Button size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            Track project spend, budget utilization and cost breakdown
          </p>
          {isFetching && (
            <p className="text-[11px] text-muted-foreground">Refreshing…</p>
          )}
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> Log Expense
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Total Spent",
            value: totalSpent,
            color: "text-rose-600",
            bg: "bg-rose-500/10",
          },
          {
            label: "Material Cost",
            value: expenses
              .filter((e) => e.category === "material")
              .reduce((s, e) => s + e.amount, 0),
            color: "text-cyan-600",
            bg: "bg-cyan-500/10",
          },
          {
            label: "Contractor Cost",
            value: expenses
              .filter((e) => e.category === "contractor")
              .reduce((s, e) => s + e.amount, 0),
            color: "text-orange-600",
            bg: "bg-orange-500/10",
          },
          {
            label: "Other",
            value: expenses
              .filter((e) => !["material", "contractor"].includes(e.category))
              .reduce((s, e) => s + e.amount, 0),
            color: "text-blue-600",
            bg: "bg-blue-500/10",
          },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div
                className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center mb-2`}
              >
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
              <CardHeader>
                <CardTitle className="text-base">
                  Spent vs Budget by Project
                </CardTitle>
              </CardHeader>
              <CardContent>
                {byProject.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    No data yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={byProject}
                      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="hsl(var(--border))"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                        stroke="hsl(var(--muted-foreground))"
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        stroke="hsl(var(--muted-foreground))"
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) =>
                          `${(v / 100000).toFixed(0)}L`
                        }
                      />
                      <RTooltip
                        cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                        contentStyle={chartTooltipStyle}
                        labelStyle={{
                          fontWeight: 600,
                          marginBottom: 4,
                          color: "hsl(var(--foreground))",
                        }}
                        itemStyle={{ padding: "2px 0" }}
                        formatter={formatInrLakh}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="budget"
                        name="Budget"
                        fill="#3b82f6"
                        radius={[4, 4, 0, 0]}
                        activeBar={{ fill: "#2563eb" }}
                      />
                      <Bar
                        dataKey="spent"
                        name="Spent"
                        fill="#f97316"
                        radius={[4, 4, 0, 0]}
                        activeBar={{ fill: "#ea580c" }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">By Category</CardTitle>
              </CardHeader>
              <CardContent>
                {byCategory.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No data yet.
                  </p>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={byCategory}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={3}
                          stroke="hsl(var(--card))"
                          strokeWidth={2}
                        >
                          {byCategory.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={entry.color}
                              style={{ transition: "opacity 150ms" }}
                            />
                          ))}
                        </Pie>
                        <RTooltip
                          contentStyle={chartTooltipStyle}
                          itemStyle={{ padding: "2px 0" }}
                          formatter={(
                            value: unknown,
                            name: unknown
                          ): [string, string] => {
                            const n = Number(value);
                            const safe = Number.isFinite(n) ? n : 0;
                            const pct =
                              byCategoryTotal > 0
                                ? ((safe / byCategoryTotal) * 100).toFixed(0)
                                : "0";
                            return [
                              `₹${(safe / 100000).toFixed(2)}L (${pct}%)`,
                              String(name ?? ""),
                            ];
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-1 mt-2">
                      {byCategory.map((c) => (
                        <div
                          key={c.name}
                          className="flex items-center gap-2 text-xs"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ background: c.color }}
                          />
                          <span className="text-muted-foreground flex-1 truncate">
                            {c.name}
                          </span>
                          <span className="font-medium">
                            ₹{(c.value / 100000).toFixed(1)}L
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TRANSACTIONS */}
        <TabsContent value="transactions" className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search notes, project, person…"
                className="pl-9 h-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Select
              value={projectFilter}
              onValueChange={(v) => setProjectFilter(v ?? "all")}
            >
              <SelectTrigger className="h-9 w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={categoryFilter}
              onValueChange={(v) =>
                setCategoryFilter((v ?? "all") as ExpenseCategory | "all")
              }
            >
              <SelectTrigger className="h-9 w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {CATEGORY_KEYS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {categoryMeta[k].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Transactions ({expenses.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {expenses.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No expenses found.
                </p>
              )}
              {expenses.map((e) => {
                const meta = categoryMeta[e.category];
                const Icon = meta.icon;
                return (
                  <div
                    key={e.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border hover:bg-muted/30"
                  >
                    <div
                      className={`h-10 w-10 rounded-lg ${meta.color} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">
                          {meta.label}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {meta.label}
                        </Badge>
                        {e.sourceType === "invoice" && (
                          <Badge variant="secondary" className="text-[10px]">
                            From invoice
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {e.projectName} · by {e.createdByName} · {e.date}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="font-bold text-sm">
                        ₹{e.amount.toLocaleString("en-IN")}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Edit"
                          onClick={() => openEdit(e)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-600"
                          title="Delete"
                          onClick={() => handleDelete(e)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* BUDGET ALERTS */}
        <TabsContent value="budget" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Budget Utilization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {budgetAlerts.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No projects with budgets yet.
                </p>
              )}
              {budgetAlerts.map((p) => (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{p.name}</span>
                    <div className="flex items-center gap-2">
                      {p.utilization >= 90 && (
                        <Badge
                          variant="outline"
                          className="border-red-500/40 text-red-600 text-[10px]"
                        >
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Over budget risk
                        </Badge>
                      )}
                      <span
                        className={
                          p.utilization >= 90
                            ? "text-red-600 font-semibold"
                            : "text-muted-foreground"
                        }
                      >
                        {p.utilization}%
                      </span>
                    </div>
                  </div>
                  <Progress
                    value={Math.min(p.utilization, 100)}
                    className={`h-2 ${
                      p.utilization >= 90
                        ? "[&>div]:bg-red-500"
                        : p.utilization >= 70
                        ? "[&>div]:bg-amber-500"
                        : ""
                    }`}
                  />
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>
                      Budget ₹{(p.budget / 10000000).toFixed(2)}Cr
                    </span>
                    <span>
                      Utilized ₹{(p.spent / 10000000).toFixed(2)}Cr
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create / Edit dialog */}
      <ExpenseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        expense={editing}
        projects={projects}
      />
    </div>
  );
}

// ─── Inline dialog ─────────────────────────────────────────────────
function ExpenseDialog({
  open,
  onOpenChange,
  expense,
  projects,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  expense: ExpenseRecord | null;
  projects: ProjectOption[];
}) {
  const isEdit = !!expense;

  const [projectId, setProjectId] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("material");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");

  const [createExpense, { isLoading: creating }] = useCreateExpenseMutation();
  const [updateExpense, { isLoading: updating }] = useUpdateExpenseMutation();
  const isLoading = creating || updating;

  useEffect(() => {
    if (open) {
      if (expense) {
        setProjectId(expense.projectId);
        setCategory(expense.category);
        setAmount(String(expense.amount));
        setDate(expense.date);
      } else {
        setProjectId(projects[0]?.id ?? "");
        setCategory("material");
        setAmount("");
        setDate(new Date().toISOString().slice(0, 10));
      }
    }
  }, [open, expense, projects]);

  const submit = async () => {
    const n = Number(amount);
    if (!projectId) return toast.error("Select a project");
    if (!Number.isFinite(n) || n <= 0)
      return toast.error("Amount must be greater than 0");

    try {
      if (isEdit && expense) {
        await updateExpense({
          expenseId: expense.id,
          data: { category, amount: n, date: date || undefined },
        }).unwrap();
        toast.success("Expense updated");
      } else {
        await createExpense({
          projectId,
          category,
          amount: n,
          date: date || undefined,
        }).unwrap();
        toast.success("Expense logged");
      }
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to save expense");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-md p-0 gap-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 border-b">
          <DialogTitle>{isEdit ? "Edit Expense" : "Log Expense"}</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {isEdit
              ? "Update this expense record."
              : "Record a project cost. Managers can view and edit all entries."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="exp-project">Project *</Label>
            <select
              id="exp-project"
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={isEdit}
            >
              <option value="">Select a project…</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="exp-category">Category *</Label>
            <select
              id="exp-category"
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            >
              {CATEGORY_KEYS.map((k) => (
                <option key={k} value={k}>
                  {categoryMeta[k].label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="exp-amount">Amount (₹) *</Label>
            <Input
              id="exp-amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 15000"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="exp-date">Date</Label>
            <Input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="border-t px-4 py-3 sm:px-6 sm:py-4 gap-2 flex-row">
          <Button
            variant="outline"
            className="flex-1 sm:flex-none"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={isLoading || !projectId}
            className="flex-1 sm:flex-none"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? "Save" : "Log"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}