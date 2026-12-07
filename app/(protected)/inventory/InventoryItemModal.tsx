"use client";

import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import {
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
} from "@/store/api/inventoryApi";
import { toast } from "sonner";

type Mode = "create" | "edit";

interface Props {
  open: boolean;
  mode: Mode;
  initial?: {
    id: string;
    name: string;
    unit: string;
    total: number;
  } | null;
  onClose: () => void;
  /** Called after a successful create/update so the parent can refetch. */
  onSaved?: () => void;
}

export function InventoryItemModal({ open, mode, initial, onClose, onSaved }: Props) {
  const [createItem, { isLoading: creating }] = useCreateInventoryItemMutation();
  const [updateItem, { isLoading: updating }] = useUpdateInventoryItemMutation();
  const isLoading = creating || updating;

  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [totalQuantity, setTotalQuantity] = useState<number | "">("");
  const [error, setError] = useState<string | null>(null);

  // Reset form whenever the dialog opens (or the initial values change).
  useEffect(() => {
    if (open) {
      setName(initial?.name ?? "");
      setUnit(initial?.unit ?? "");
      setTotalQuantity(initial?.total ?? "");
      setError(null);
    }
  }, [open, initial]);

  // Also clear on close so stale values don't flash on next open.
  useEffect(() => {
    if (!open) {
      setName("");
      setUnit("");
      setTotalQuantity("");
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) return setError("Name is required.");
    if (!unit.trim()) return setError("Unit is required.");
    if (!totalQuantity || Number(totalQuantity) <= 0) {
      return setError("Quantity must be positive.");
    }

    const toastId = toast.loading(
      mode === "create" ? "Creating item…" : "Saving changes…"
    );
    try {
      if (mode === "create") {
        await createItem({
          name: name.trim(),
          unit: unit.trim(),
          totalQuantity: Number(totalQuantity),
        }).unwrap();
        toast.success("Item created", { id: toastId });
      } else if (initial) {
        await updateItem({
          itemId: initial.id,
          name: name.trim(),
          unit: unit.trim(),
          totalQuantity: Number(totalQuantity),
        }).unwrap();
        toast.success("Item updated", { id: toastId });
      }

      // Notify parent BEFORE closing so the refetch fires deterministically,
      // even if the socket is disconnected.
      onSaved?.();
      onClose();
    } catch (err: any) {
      const msg = err?.data?.error ?? "Something went wrong.";
      toast.error("Failed", { id: toastId, description: msg });
      setError(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "New Inventory Item" : "Edit Inventory Item"}
            </DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Add a new material to your organization's inventory."
                : "Update item details. Quantities are managed by approvals."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Cement OPC 53"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Unit *</Label>
              <Input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="bag, ton, cubic_meter…"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Total quantity *</Label>
              <Input
                type="number"
                min={1}
                value={totalQuantity}
                onChange={(e) =>
                  setTotalQuantity(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
                placeholder="e.g. 8000"
                disabled={mode === "edit"} // stock changes only via approvals
              />
              {mode === "edit" && (
                <p className="text-xs text-muted-foreground">
                  To adjust stock, use material request approvals.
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
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {mode === "create" ? "Create" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}