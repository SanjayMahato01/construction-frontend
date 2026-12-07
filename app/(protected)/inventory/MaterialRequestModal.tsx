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
import { useListProjectsQuery } from "@/store/api/projectApi";  // adjust if your projects API differs
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function MaterialRequestModal({ open, onClose }: Props) {
  const { data: invData } = useListInventoryQuery();
  const { data: projData } = useListProjectsQuery({ limit: 100 } as any, {
    skip: !open,
  });
  const [createRequest, { isLoading }] = useCreateMaterialRequestMutation();

  const items = invData?.data ?? [];
  const projects = (projData as any)?.data ?? [];

  const [itemId, setItemId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [quantity, setQuantity] = useState<number | "">("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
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
    if (!quantity || Number(quantity) <= 0) return setError("Quantity must be positive.");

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
              <Select
                value={itemId}
                onValueChange={(v) => setItemId(v ?? "")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select item" />
                </SelectTrigger>
                <SelectContent>
                  {items.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} ({i.available.toLocaleString()} {i.unit} available)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Project *</Label>
              <Select
                value={projectId}
                onValueChange={(v) => setProjectId(v ?? "")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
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
                value={quantity}
                onChange={(e) =>
                  setQuantity(e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="e.g. 50"
              />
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
              Submit Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}