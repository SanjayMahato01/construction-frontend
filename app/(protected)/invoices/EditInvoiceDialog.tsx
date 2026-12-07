"use client";

import { useEffect, useState } from "react";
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
  useUpdateInvoiceMutation,
  type InvoiceRecord,
} from "@/store/api/invoiceApi";

export function EditInvoiceDialog({
  open,
  onOpenChange,
  invoice,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  invoice: InvoiceRecord | null;
}) {
  const [amount, setAmount] = useState<string>("");
  const [documentId, setDocumentId] = useState("");

  const [updateInvoice, { isLoading }] = useUpdateInvoiceMutation();

  useEffect(() => {
    if (open && invoice) {
      setAmount(String(invoice.amount));
      setDocumentId(invoice.documentId ?? "");
    }
  }, [open, invoice]);

  const submit = async () => {
    if (!invoice) return;
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }
    try {
      await updateInvoice({
        invoiceId: invoice.id,
        data: {
          amount: n,
          documentId: documentId.trim() || null,
        },
      }).unwrap();
      toast.success("Invoice updated");
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to update invoice");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-md p-0 gap-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 border-b">
          <DialogTitle>Edit Invoice</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Update the amount or attach a different document.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-inv-amount">Amount (₹) *</Label>
              <Input
                id="edit-inv-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-inv-document">Document ID</Label>
              <Input
                id="edit-inv-document"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                placeholder="Paste a document id after uploading"
              />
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
            disabled={isLoading}
            className="flex-1 sm:flex-none"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}