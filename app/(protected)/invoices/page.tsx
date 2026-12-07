"use client";

import { useMemo, useState } from "react";
import {
  FileText,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Wallet,
  Plus,
  Download,
  TrendingUp,
  Loader2,
  Pencil,
  Eye, // 👈 new
} from "lucide-react";
import { toast } from "sonner";
import { useDispatch } from "react-redux";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import type { Role } from "@/lib/permissions";
import {
  useListInvoicesQuery,
  useUpdateInvoiceStatusMutation,
  invoiceApi,
  type InvoiceRecord,
  type InvoiceStatus,
} from "@/store/api/invoiceApi";

import { CreateInvoiceDialog } from "./CreateInvoiceDialog";
import { EditInvoiceDialog } from "./EditInvoiceDialog";
import { ViewInvoiceDialog } from "./ViewInvoiceDialog"; // 👈 new
import { SOCKET_EVENTS } from "@/lib/socket/events";
import { useSocketEvent } from "@/lib/socket/useSocketEvent";

const Role = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ORG_ADMIN: "ORG_ADMIN",
  PROJECT_MANAGER: "PROJECT_MANAGER",
  SITE_ENGINEER: "SITE_ENGINEER",
  CONTRACTOR: "CONTRACTOR",
} as const satisfies Record<string, Role>;

// ─── Status metadata ───────────────────────────────────────────────
const statusMeta: Record<
  InvoiceStatus,
  { label: string; color: string; icon: any }
> = {
  pending: {
    label: "Pending",
    color: "bg-amber-500/10 text-amber-600 border-amber-500/30",
    icon: Clock,
  },
  approved: {
    label: "Approved",
    color: "bg-green-500/10 text-green-600 border-green-500/30",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    color: "bg-red-500/10 text-red-600 border-red-500/30",
    icon: XCircle,
  },
  paid: {
    label: "Paid",
    color: "bg-blue-500/10 text-blue-600 border-blue-500/30",
    icon: Wallet,
  },
};

const STATUS_OPTIONS: { value: InvoiceStatus | "all"; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "paid", label: "Paid" },
];

// ─── Permission helpers ────────────────────────────────────────────
function canApprove(role: Role) {
  return (
    role === Role.SUPER_ADMIN ||
    role === Role.ORG_ADMIN ||
    role === Role.PROJECT_MANAGER
  );
}
function canCreate(role: Role) {
  return (
    role === Role.SUPER_ADMIN ||
    role === Role.ORG_ADMIN ||
    role === Role.PROJECT_MANAGER ||
    role === Role.CONTRACTOR
  );
}
function isContractorRole(role: Role) {
  return role === Role.CONTRACTOR;
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function formatInr(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

// ─── Page ──────────────────────────────────────────────────────────
export default function InvoicesPage() {
  const user = useAppSelector(selectCurrentUser);
  const dispatch = useDispatch();

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [editInvoice, setEditInvoice] = useState<InvoiceRecord | null>(null);
  const [viewInvoice, setViewInvoice] = useState<InvoiceRecord | null>(null); // 👈 new

  // ✅ Live socket invalidation
  const invalidate = () => {
    dispatch(
      invoiceApi.util.invalidateTags([{ type: "Invoice", id: "LIST-*" }])
    );
  };
  useSocketEvent(SOCKET_EVENTS.INVOICE_CREATED, invalidate);
  useSocketEvent(SOCKET_EVENTS.INVOICE_UPDATED, invalidate);
  useSocketEvent(SOCKET_EVENTS.NOTIFICATION_NEW, invalidate);

  const { data, isLoading, isFetching, isError, refetch } = useListInvoicesQuery(
    {
      userId: user?.id ?? "",
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      ...(projectFilter !== "all" ? { projectId: projectFilter } : {}),
      ...(q.trim() ? { search: q.trim() } : {}),
    },
    {
      skip: !user,
      refetchOnMountOrArgChange: true,
    }
  );

  const invoices: InvoiceRecord[] = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data as unknown as InvoiceRecord[];
    return (data as { data?: InvoiceRecord[] }).data ?? [];
  }, [data]);

  const [updateStatus, { isLoading: updating }] =
    useUpdateInvoiceStatusMutation();

  const projects = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const i of invoices) {
      if (!map.has(i.projectId))
        map.set(i.projectId, { id: i.projectId, name: i.projectName });
    }
    return Array.from(map.values());
  }, [invoices]);

  const totals = useMemo(
    () => ({
      pending: invoices
        .filter((i) => i.status === "pending")
        .reduce((s, i) => s + i.amount, 0),
      approved: invoices
        .filter((i) => i.status === "approved")
        .reduce((s, i) => s + i.amount, 0),
      paid: invoices
        .filter((i) => i.status === "paid")
        .reduce((s, i) => s + i.amount, 0),
      rejected: invoices
        .filter((i) => i.status === "rejected")
        .reduce((s, i) => s + i.amount, 0),
    }),
    [invoices]
  );

  const handleStatusChange = async (
    inv: InvoiceRecord,
    status: InvoiceStatus
  ) => {
    if (inv.status === status) return;
    try {
      await updateStatus({ invoiceId: inv.id, status }).unwrap();
      toast.success(`Invoice ${status}`);
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to update invoice");
    }
  };

  // ── Guards ──────────────────────────────────────────────────────
  if (!user)
    return <div className="p-6 text-sm text-muted-foreground">Loading session…</div>;
  if (isLoading)
    return (
      <div className="p-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading invoices…
      </div>
    );
  if (isError)
    return (
      <div className="space-y-3 p-6">
        <p className="text-sm text-red-600">Failed to load invoices.</p>
        <Button size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );

  const showApprove = canApprove(user.role);
  const showCreate = canCreate(user.role);
  const showEdit = showApprove;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            {isContractorRole(user.role)
              ? "Submit and track your invoices"
              : "Review contractor invoices and track payments"}
          </p>
          {isFetching && (
            <p className="text-[11px] text-muted-foreground">Refreshing…</p>
          )}
        </div>
        {showCreate && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> New Invoice
          </Button>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Pending", value: totals.pending, color: "text-amber-600", bg: "bg-amber-500/10", icon: Clock },
          { label: "Approved", value: totals.approved, color: "text-green-600", bg: "bg-green-500/10", icon: CheckCircle2 },
          { label: "Paid", value: totals.paid, color: "text-blue-600", bg: "bg-blue-500/10", icon: Wallet },
          { label: "Rejected", value: totals.rejected, color: "text-red-600", bg: "bg-red-500/10", icon: XCircle },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center`}>
                    <Icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className={`text-2xl font-bold mt-2 ${s.color}`}>
                  ₹{(s.value / 100000).toFixed(1)}L
                </div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search contractor, project…"
            className="pl-9 h-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(v) =>
            setStatusFilter((v ?? "all") as InvoiceStatus | "all")
          }
        >
          <SelectTrigger className="h-9 w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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
      </div>

      {/* Invoice list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invoices ({invoices.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {invoices.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No invoices found.
            </p>
          )}

          {invoices.map((inv) => {
            const meta = statusMeta[inv.status];
            const StatusIcon = meta.icon;
            return (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border hover:bg-muted/30"
              >
                <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5 text-purple-600" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">
                      INV-{inv.id.slice(-6).toUpperCase()}
                    </span>
                    <Badge variant="outline" className={meta.color}>
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {meta.label}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {inv.contractorName}
                    {inv.contractorCompany ? ` · ${inv.contractorCompany}` : ""}
                    {" · "}
                    {inv.projectName}
                    {" · submitted "}
                    {formatDate(inv.createdAt)}
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="text-right">
                    <div className="font-bold text-sm">
                      {formatInr(inv.amount)}
                    </div>
                  </div>

                  <div className="flex gap-1 flex-wrap">
                    {/* 👁️ View */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="View details"
                      onClick={() => setViewInvoice(inv)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>

                    {/* ⬇️ Download (working) — asChild with anchor, no nesting */}
                    {inv.documentId && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Download document"
                        
                      >
                        <a
                          href={`/api/documents/${inv.documentId}?download=1`}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                    )}

                    {/* ✏️ Edit (managers) */}
                    {showEdit && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Edit"
                        onClick={() => setEditInvoice(inv)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}

                    {/* ✅ Approve/Reject */}
                    {showApprove && inv.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600 border-green-500/40 h-8"
                          disabled={updating}
                          onClick={() => handleStatusChange(inv, "approved")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-500/40 h-8"
                          disabled={updating}
                          onClick={() => handleStatusChange(inv, "rejected")}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1" />
                          Reject
                        </Button>
                      </>
                    )}

                    {/* 💰 Mark paid */}
                    {showApprove && inv.status === "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-blue-600 border-blue-500/40 h-8"
                        disabled={updating}
                        onClick={() => handleStatusChange(inv, "paid")}
                      >
                        <Wallet className="h-3.5 w-3.5 mr-1" />
                        Mark paid
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Dialogs */}
      {showCreate && (
        <CreateInvoiceDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          isContractor={isContractorRole(user.role)}
        />
      )}
      {showEdit && (
        <EditInvoiceDialog
          open={!!editInvoice}
          onOpenChange={(open) => !open && setEditInvoice(null)}
          invoice={editInvoice}
        />
      )}
      {/* 👁️ View dialog — available to everyone */}
      <ViewInvoiceDialog
        open={!!viewInvoice}
        onOpenChange={(open) => !open && setViewInvoice(null)}
        invoice={viewInvoice}
      />
    </div>
  );
}