"use client";

import {
  FileText,
  Calendar,
  Building2,
  User,
  Wallet,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  ExternalLink,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { InvoiceRecord, InvoiceStatus } from "@/store/api/invoiceApi";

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

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function formatInr(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export function ViewInvoiceDialog({
  open,
  onOpenChange,
  invoice,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  invoice: InvoiceRecord | null;
}) {
  if (!invoice) return null;
  const meta = statusMeta[invoice.status];
  const StatusIcon = meta.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-lg p-0 gap-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 border-b">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5 text-purple-600" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="truncate">
                INV-{invoice.id.slice(-6).toUpperCase()}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                Invoice details
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {/* Status + amount */}
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                Amount
              </p>
              <p className="text-2xl font-bold">{formatInr(invoice.amount)}</p>
            </div>
            <Badge variant="outline" className={meta.color}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {meta.label}
            </Badge>
          </div>

          {/* Meta rows */}
          <div className="grid gap-3">
            <div className="flex items-start gap-3">
              <User className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Contractor
                </p>
                <p className="text-sm font-medium truncate">
                  {invoice.contractorName}
                </p>
                {invoice.contractorCompany && (
                  <p className="text-xs text-muted-foreground truncate">
                    {invoice.contractorCompany}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Building2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Project
                </p>
                <p className="text-sm font-medium truncate">
                  {invoice.projectName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {invoice.projectId}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Submitted
                </p>
                <p className="text-sm font-medium truncate">
                  {formatDate(invoice.createdAt)}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  Updated {formatDate(invoice.updatedAt)}
                </p>
              </div>
            </div>

            {/* Document */}
            <div className="flex items-start gap-3">
              <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Document
                </p>
                {invoice.documentId ? (
                  <a
                    href={`/api/documents/${invoice.documentId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline break-all"
                  >
                    View attachment
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No document attached
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="border-t px-4 py-3 sm:px-6 sm:py-4 gap-2 flex-row">
          <Button
            variant="outline"
            className="flex-1 sm:flex-none"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {invoice.documentId && (
            <Button  className="flex-1 sm:flex-none">
              <a
                href={`/api/documents/${invoice.documentId}?download=1`}
                download
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </a>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}