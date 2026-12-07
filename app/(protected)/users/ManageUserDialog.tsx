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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Mail, ShieldCheck, HardHat, Wrench, Briefcase } from "lucide-react";
import {
  useGetUserQuery,
  useUpdateUserMutation,
  type Role,
} from "@/store/api/userApi";
import { toast } from "sonner";

const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  ORG_ADMIN: "Org Admin",
  PROJECT_MANAGER: "Project Manager",
  SITE_ENGINEER: "Site Engineer",
  CONTRACTOR: "Contractor",
};

interface Props {
  open: boolean;
  userId: string | null;
  /** Roles the caller is allowed to assign */
  assignableRoles: Role[];
  /** Prevent changing own role/status */
  isSelf: boolean;
  onClose: () => void;
}

export function ManageUserDialog({
  open,
  userId,
  assignableRoles,
  isSelf,
  onClose,
}: Props) {
  const { data, isLoading } = useGetUserQuery(userId ?? "", {
    skip: !open || !userId,
  });
  const [updateUser, { isLoading: saving }] = useUpdateUserMutation();

  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("SITE_ENGINEER");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [error, setError] = useState<string | null>(null);

  // Sync form when data loads
  useEffect(() => {
    if (data?.user) {
      setName(data.user.name);
      setRole(data.user.role);
      setStatus((data.user.status as "active" | "inactive") ?? "active");
      setError(null);
    }
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setError(null);

    const toastId = toast.loading("Saving changes…");
    try {
      const result = await updateUser({
        userId,
        name: name.trim() || undefined,
        role,
        status,
      }).unwrap();
      toast.success("User updated", {
        id: toastId,
        description: `${result.user.name} is now ${ROLE_LABELS[result.user.role]}.`,
      });
      onClose();
    } catch (err: any) {
      toast.error("Failed to update user", {
        id: toastId,
        description: err?.data?.error ?? "Something went wrong.",
      });
      setError(err?.data?.error ?? "Something went wrong.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSave}>
          <DialogHeader>
            <DialogTitle>Manage User</DialogTitle>
            <DialogDescription>
              Update profile, role, and status for this user.
            </DialogDescription>
          </DialogHeader>

          {isLoading || !data ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
            </div>
          ) : (
            <div className="space-y-4 py-4">
              {/* Read-only email */}
              <div className="space-y-1.5">
                <Label>Email</Label>
                <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="truncate">{data.user.email}</span>
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <Label htmlFor="manage-name">Full name</Label>
                <Input
                  id="manage-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              {/* Role */}
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select
                  value={role}
                  onValueChange={(v) => setRole((v ?? role) as Role)}
                  disabled={isSelf}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Always show the current role even if not assignable */}
                    {!assignableRoles.includes(role) && (
                      <SelectItem value={role}>
                        {ROLE_LABELS[role]}
                      </SelectItem>
                    )}
                    {assignableRoles.map((r) => (
                      <SelectItem key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isSelf && (
                  <p className="text-xs text-muted-foreground">
                    You can't change your own role.
                  </p>
                )}
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    setStatus((v as "active" | "inactive") ?? "active")
                  }
                  disabled={isSelf}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                {isSelf && (
                  <p className="text-xs text-muted-foreground">
                    You can't deactivate yourself.
                  </p>
                )}
              </div>

              {error && (
                <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                  {error}
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || isLoading || !data}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}