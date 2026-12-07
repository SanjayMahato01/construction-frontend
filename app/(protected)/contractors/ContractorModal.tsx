"use client";

import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import {
  useCreateContractorMutation,
  useUpdateContractorMutation,
  type ContractorRecord,
} from "@/store/api/contractorApi";
import { toast } from "sonner";

type Mode = "create" | "edit";

interface Props {
  open: boolean;
  mode: Mode;
  initial?: ContractorRecord | null;
  onClose: () => void;
  onSaved?: () => void;
}

export function ContractorModal({ open, mode, initial, onClose, onSaved }: Props) {
  const [createContractor, { isLoading: creating }] = useCreateContractorMutation();
  const [updateContractor, { isLoading: updating }] = useUpdateContractorMutation();
  const isLoading = creating || updating;

  // Profile fields
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");

  // Login fields (create mode only)
  const [withLogin, setWithLogin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState<string | null>(null);

  // Reset on open
  useEffect(() => {
    if (open) {
      setName(initial?.name ?? "");
      setCompany(initial?.company ?? "");
      setContact(initial?.contact ?? "");
      setStatus((initial?.status as any) ?? "active");
      setWithLogin(false);
      setEmail("");
      setPassword("");
      setError(null);
    }
  }, [open, initial]);

  // Clear on close so stale values don't flash on next open
  useEffect(() => {
    if (!open) {
      setName(""); setCompany(""); setContact(""); setStatus("active");
      setWithLogin(false); setEmail(""); setPassword(""); setError(null);
    }
  }, [open]);

  const validate = (): string | null => {
    if (!name.trim()) return "Name is required.";
    if (mode === "create" && withLogin) {
      if (!email.trim()) return "Email is required when creating a login.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return "Enter a valid email address.";
      }
      if (!password || password.length < 8) {
        return "Password must be at least 8 characters.";
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const v = validate();
    if (v) return setError(v);

    const toastId = toast.loading(mode === "create" ? "Creating contractor…" : "Saving…");
    try {
      if (mode === "create") {
        await createContractor({
          name: name.trim(),
          company: company.trim() || undefined,
          contact: contact.trim() || undefined,
          status,
          ...(withLogin
            ? { login: { email: email.trim().toLowerCase(), password } }
            : {}),
        }).unwrap();
        toast.success(
          withLogin ? "Contractor + login created" : "Contractor created",
          { id: toastId }
        );
      } else if (initial) {
        await updateContractor({
          contractorId: initial.id,
          name: name.trim(),
          company: company.trim() || undefined,
          contact: contact.trim() || undefined,
          status,
        }).unwrap();
        toast.success("Contractor updated", { id: toastId });
      }
      onSaved?.();
      onClose();
    } catch (err: any) {
      const code = err?.data?.error ?? "UNKNOWN";
      const messages: Record<string, string> = {
        NAME_REQUIRED: "Name is required.",
        EMAIL_REQUIRED: "Email is required.",
        EMAIL_IN_USE: "That email is already registered.",
        PASSWORD_TOO_SHORT: "Password must be at least 8 characters.",
        FORBIDDEN: "You don't have permission to do this.",
        FORBIDDEN_ROLE: "You can't create a contractor login.",
        INVALID_CONTRACTOR_USER: "The selected user isn't a valid contractor.",
        USER_ALREADY_LINKED: "This user is already linked to another contractor.",
        CONTRACTOR_NOT_FOUND: "Contractor not found.",
        PROVIDE_LOGIN_OR_USERID: "Provide either a login or a user, not both.",
      };
      const msg = messages[code] ?? "Something went wrong.";
      toast.error("Failed", { id: toastId, description: msg });
      setError(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "New Contractor" : "Edit Contractor"}
            </DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Add a contractor to your organization. Optionally give them a login."
                : "Update contractor profile details."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* ── Profile ─────────────────────────────────── */}
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rajesh Constructions"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Company</Label>
              <Input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Rajesh & Co."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Contact</Label>
              <Input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as "active" | "inactive")}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              {mode === "edit" && (
                <p className="text-xs text-muted-foreground">
                  Setting this to inactive also disables their login.
                </p>
              )}
            </div>

            {/* ── Login (create only) ─────────────────────── */}
            {mode === "create" && (
              <div className="rounded-lg border p-3 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={withLogin}
                    onCheckedChange={(v) => setWithLogin(v === true)}
                  />
                  <span className="text-sm font-medium">
                    Create a login for this contractor
                  </span>
                </label>

                {withLogin ? (
                  <>
                    <div className="space-y-1.5">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        autoComplete="off"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="contractor@example.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Password *</Label>
                      <Input
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                      />
                      <p className="text-xs text-muted-foreground">
                        Share these credentials with the contractor. They can
                        change the password after first login.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No login will be created. You can link one later by editing.
                  </p>
                )}
              </div>
            )}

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
              {mode === "create" ? "Create" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}