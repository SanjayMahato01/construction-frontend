"use client";
import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { invoices as seedInvoices, Invoice } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  FileText, Search, CheckCircle2, XCircle, Clock, Wallet, Plus,
  ExternalLink, Download, TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

const statusMeta: Record<
  Invoice["status"],
  { label: string; color: string; icon: any }
> = {
  pending:  { label: "Pending",  color: "bg-amber-500/10 text-amber-600 border-amber-500/30",   icon: Clock },
  approved: { label: "Approved", color: "bg-green-500/10 text-green-600 border-green-500/30",   icon: CheckCircle2 },
  rejected: { label: "Rejected", color: "bg-red-500/10 text-red-600 border-red-500/30",         icon: XCircle },
  paid:     { label: "Paid",     color: "bg-blue-500/10 text-blue-600 border-blue-500/30",      icon: Wallet },
};

export default function InvoicesPage() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>(seedInvoices);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");

  const isContractor = user?.role === "CONTRACTOR";
  const isApprover = user?.role === "ORG_ADMIN" || user?.role === "PROJECT_MANAGER";

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      const matchQ =
        inv.invoiceNumber.toLowerCase().includes(q.toLowerCase()) ||
        inv.contractorName.toLowerCase().includes(q.toLowerCase()) ||
        inv.projectName.toLowerCase().includes(q.toLowerCase());
      const matchStatus = statusFilter === "all" || inv.status === statusFilter;
      const matchProject = projectFilter === "all" || inv.projectId === projectFilter;
      return matchQ && matchStatus && matchProject;
    });
  }, [invoices, q, statusFilter, projectFilter]);

  const totals = {
    pending: invoices.filter((i) => i.status === "pending").reduce((s, i) => s + i.amount, 0),
    approved: invoices.filter((i) => i.status === "approved").reduce((s, i) => s + i.amount, 0),
    paid: invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.amount, 0),
    rejected: invoices.filter((i) => i.status === "rejected").reduce((s, i) => s + i.amount, 0),
  };

  const updateStatus = (id: string, status: Invoice["status"]) => {
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    toast.success(`Invoice ${status}`);
  };

  const projects = Array.from(
    new Map(invoices.map((i) => [i.projectId, { id: i.projectId, name: i.projectName }])).values(),
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            {isContractor
              ? "Submit and track your invoices"
              : "Review contractor invoices and track payments"}
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> New Invoice
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Pending",  value: totals.pending,  color: "text-amber-600",  bg: "bg-amber-500/10",  icon: Clock },
          { label: "Approved", value: totals.approved, color: "text-green-600",  bg: "bg-green-500/10",  icon: CheckCircle2 },
          { label: "Paid",     value: totals.paid,     color: "text-blue-600",   bg: "bg-blue-500/10",   icon: Wallet },
          { label: "Rejected", value: totals.rejected, color: "text-red-600",    bg: "bg-red-500/10",    icon: XCircle },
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
            placeholder="Search invoice #, contractor, project..."
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={statusFilter} >
          <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={projectFilter}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p: any) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Invoice list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invoices ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No invoices found.</p>
          )}
          {filtered.map((inv) => {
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
                    <span className="font-semibold text-sm">{inv.invoiceNumber}</span>
                    <Badge variant="outline" className={meta.color}>
                      <StatusIcon className="h-3 w-3 mr-1" />{meta.label}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {inv.contractorName} · {inv.projectName} · submitted {inv.submittedAt}
                  </div>
                  {inv.description && (
                    <div className="text-xs text-muted-foreground mt-0.5">{inv.description}</div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-bold text-sm">₹{inv.amount.toLocaleString("en-IN")}</div>
                    {inv.dueDate && (
                      <div className="text-[11px] text-muted-foreground">Due {inv.dueDate}</div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" title="Download">
                      <Download className="h-4 w-4" />
                    </Button>
                    {isApprover && inv.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600 border-green-500/40 h-8"
                          onClick={() => updateStatus(inv.id, "approved")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-500/40 h-8"
                          onClick={() => updateStatus(inv.id, "rejected")}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1" />Reject
                        </Button>
                      </>
                    )}
                    {isApprover && inv.status === "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-blue-600 border-blue-500/40 h-8"
                        onClick={() => updateStatus(inv.id, "paid")}
                      >
                        <Wallet className="h-3.5 w-3.5 mr-1" />Mark paid
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}