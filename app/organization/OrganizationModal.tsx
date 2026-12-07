"use client";

import { useEffect, useState } from "react";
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
import { Loader2 } from "lucide-react";

interface CreateForm {
  name: string;
  adminName?: string;
  adminEmail?: string;
  adminPassword?: string;
}

interface Props {
  open: boolean;
  mode: "create" | "edit";
  initialName?: string;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (form: CreateForm) => Promise<void>;
}

export function OrganizationModal({
  open,
  mode,
  initialName = "",
  loading,
  onClose,
  onSubmit,
}: Props) {
  const [form, setForm] = useState<CreateForm>({ name: initialName });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({ name: initialName });
      setError(null);
    }
  }, [open, initialName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim()) {
      setError("Organization name is required.");
      return;
    }
    if (mode === "create" && form.adminEmail && !form.adminPassword) {
      setError("Admin password is required when admin email is provided.");
      return;
    }

    try {
      await onSubmit({
        name: form.name.trim(),
        ...(mode === "create" && form.adminEmail
          ? {
              adminName: form.adminName?.trim() || undefined,
              adminEmail: form.adminEmail.trim(),
              adminPassword: form.adminPassword,
            }
          : {}),
      });
    } catch (err: any) {
      setError(err?.data?.error ?? "Something went wrong. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "Create Organization" : "Edit Organization"}
            </DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Add a new tenant. Optionally bootstrap its first admin user."
                : "Update the organization's display name."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="org-name">Organization name *</Label>
              <Input
                id="org-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Acme Construction"
                autoFocus
              />
            </div>

            {mode === "create" && (
              <>
                <div className="pt-2 border-t">
                  <p className="text-sm font-medium mb-3">
                    First admin user{" "}
                    <span className="text-muted-foreground font-normal">(optional)</span>
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="admin-name">Admin name</Label>
                  <Input
                    id="admin-name"
                    value={form.adminName ?? ""}
                    onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                    placeholder="Jane Doe"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="admin-email">Admin email</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    value={form.adminEmail ?? ""}
                    onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                    placeholder="admin@acme.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="admin-password">Admin password</Label>
                  <Input
                    id="admin-password"
                    type="password"
                    value={form.adminPassword ?? ""}
                    onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                    placeholder="Min 8 characters"
                  />
                </div>
              </>
            )}

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {mode === "create" ? "Create" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}