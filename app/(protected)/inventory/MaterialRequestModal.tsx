"use client";

import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import {
  useCreateMaterialRequestMutation,
  useListInventoryQuery,
} from "@/store/api/inventoryApi";
import { useListProjectsQuery } from "@/store/api/projectApi";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called after a successful submit so the parent can refetch. */
  onCreated?: () => void;
}

export function MaterialRequestModal({ open, onClose, onCreated }: Props) {
  // Fetch enough items to cover the org; without an explicit limit the
  // server default (50) silently hides items beyond that.
  const { data: invData } = useListInventoryQuery(
    { page: 1, limit: 100 },
    { skip: !open },
  );

  const { data: projData } = useListProjectsQuery(
    { limit: 100 } as any,
    { skip: !open },
  );

  const [createRequest, { isLoading }] = useCreateMaterialRequestMutation();

  const items = invData?.data ?? [];
  const projects = (projData as any)?.data ?? [];

  const [itemId, setItemId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [quantity, setQuantity] = useState<number | "">("");
  const [error, setError] = useState<string | null>(null);

  // Reset on open.
  useEffect(() => {
    if (open) {
      setItemId("");
      setProjectId("");
      setQuantity("");
      setError(null);
    }
  }, [open]);

  // Clear on close so stale values don't flash on next open.
  useEffect(() => {
    if (!open) {
      setItemId("");
      setProjectId("");
      setQuantity("");
      setError(null);
    }
  }, [open]);

  const selectedItem = items.find((i) => i.id === itemId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!itemId) return setError("Select an item.");
    if (!projectId) return setError("Select a project.");
    if (!quantity || Number(quantity) <= 0) {
      return setError("Quantity must be positive.");
    }

    // Client-side guard: don't let the user submit more than is available.
    // The server still re-checks under a transaction, but this avoids a
    // pointless round-trip and a confusing INSUFFICIENT_STOCK error.
    if (selectedItem && Number(quantity) > selectedItem.available) {
      return setError(
        `Only ${selectedItem.available.toLocaleString()} ${selectedItem.unit} available.`
      );
    }

    const toastId = toast.loading("Submitting request…");
    try {
      await createRequest({
        itemId,
        projectId,
        requestedQuantity: Number(quantity),
      }).unwrap();
      toast.success("Request submitted", {
        id: toastId,
        description: "Approvers have been notified.",
      });

      // Notify parent BEFORE closing so the refetch fires deterministically,
      // even if the socket is disconnected.
      onCreated?.();
      onClose();
    } catch (err: any) {
      const msg = err?.data?.error ?? "Something went wrong.";
      toast.error("Failed to submit", { id: toastId, description: msg });
      setError(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>New Material Request</DialogTitle>
            <DialogDescription>
              Request materials for a project. Approvers will be notified.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>Item *</Label>
              <Select value={itemId} onValueChange={(v) => setItemId(v ?? "")}>
                <SelectTrigger>
                  <SelectValue placeholder="Select item" />
                </SelectTrigger>
                <SelectContent>
                  {items.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      No items available.
                    </div>
                  ) : (
                    items.map((i) => (
                      <SelectItem key={i.id} value={i.id}>
                        {i.name} ({i.available.toLocaleString()} {i.unit} available)
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Project *</Label>
              <Select value={projectId} onValueChange={(v) => setProjectId(v ?? "")}>
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      No projects available.
                    </div>
                  ) : (
                    projects.map((p: any) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>
                Quantity *
                {selectedItem && (
                  <span className="text-xs text-muted-foreground ml-2">
                    ({selectedItem.unit})
                  </span>
                )}
              </Label>
              <Input
                type="number"
                min={1}
                max={selectedItem?.available}
                value={quantity}
                onChange={(e) =>
                  setQuantity(e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="e.g. 50"
              />
              {selectedItem && (
                <p className="text-xs text-muted-foreground">
                  Available: {selectedItem.available.toLocaleString()}{" "}
                  {selectedItem.unit}
                </p>
              )}
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Submit Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}