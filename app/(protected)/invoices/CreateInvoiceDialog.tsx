"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  useCreateInvoiceMutation,
  useListInvoiceContractorsQuery,
} from "@/store/api/invoiceApi";
import { useListProjectsQuery } from "@/store/api/projectApi"; // adjust if your project API is elsewhere
import type { TaskStatus } from "@/store/api/taskApi"; // not needed — just ensures no accidental import clashes

export function CreateInvoiceDialog({
  open,
  onOpenChange,
  isContractor,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  isContractor: boolean;
}) {
  const [projectId, setProjectId] = useState("");
  const [contractorId, setContractorId] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [documentId, setDocumentId] = useState("");

  const [createInvoice, { isLoading }] = useCreateInvoiceMutation();

  // Projects list
  const { data: projectsRes, isLoading: projectsLoading } = useListProjectsQuery(
    undefined,
    { skip: !open }
  );

  // Contractors (only meaningful for admin/PM)
  const { data: contractorsRes, isLoading: contractorsLoading } =
    useListInvoiceContractorsQuery(
      { projectId: projectId || undefined },
      { skip: !open || isContractor }
    );

  const projects = projectsRes?.data ?? [];
  const contractors = contractorsRes?.data ?? [];

  const canSubmit = useMemo(() => {
    const n = Number(amount);
    if (!projectId || !Number.isFinite(n) || n <= 0) return false;
    if (!isContractor && !contractorId) return false;
    return true;
  }, [projectId, amount, contractorId, isContractor]);

  // Reset on open
  useEffect(() => {
    if (open) {
      setProjectId("");
      setContractorId("");
      setAmount("");
      setDocumentId("");
    }
  }, [open]);

  const submit = async () => {
    if (!canSubmit) {
      toast.error("Fill in all required fields");
      return;
    }
    try {
      await createInvoice({
        projectId,
        amount: Number(amount),
        documentId: documentId.trim() || null,
        ...(isContractor ? {} : { contractorId }),
      }).unwrap();
      toast.success("Invoice submitted", {
        description: "Approvers have been notified.",
      });
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to create invoice");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-lg p-0 gap-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 border-b">
          <DialogTitle>New Invoice</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {isContractor
              ? "Submit an invoice for one of your assigned projects."
              : "Submit an invoice on behalf of a contractor."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          <div className="grid gap-4">
            {/* Project */}
            <div className="grid gap-2">
              <Label htmlFor="inv-project">Project *</Label>
              <select
                id="inv-project"
                className="h-9 rounded-md border bg-background px-2 text-sm"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                disabled={projectsLoading}
              >
                <option value="">Select a project…</option>
                {projects.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Contractor (admin/PM only) */}
            {!isContractor && (
              <div className="grid gap-2">
                <Label htmlFor="inv-contractor">Contractor *</Label>
                <select
                  id="inv-contractor"
                  className="h-9 rounded-md border bg-background px-2 text-sm"
                  value={contractorId}
                  onChange={(e) => setContractorId(e.target.value)}
                  disabled={contractorsLoading || !projectId}
                >
                  <option value="">
                    {projectId ? "Select a contractor…" : "Pick a project first"}
                  </option>
                  {contractors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.company ? ` — ${c.company}` : ""}
                    </option>
                  ))}
                </select>
                {!contractorsLoading && projectId && contractors.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    No active contractors assigned to this project.
                  </p>
                )}
              </div>
            )}

            {/* Amount */}
            <div className="grid gap-2">
              <Label htmlFor="inv-amount">Amount (₹) *</Label>
              <Input
                id="inv-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 50000"
              />
            </div>

            {/* Document (optional) */}
            <div className="grid gap-2">
              <Label htmlFor="inv-document">Document ID (optional)</Label>
              <Input
                id="inv-document"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                placeholder="Paste a document id after uploading"
              />
              <p className="text-xs text-muted-foreground">
                Upload the file first, then paste its ID here.
              </p>
            </div>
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
            disabled={isLoading || !canSubmit}
            className="flex-1 sm:flex-none"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}