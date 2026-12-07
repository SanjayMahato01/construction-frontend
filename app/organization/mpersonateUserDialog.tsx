"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, UserCog } from "lucide-react";
import { useListOrganizationUsersQuery } from "@/store/api/organizationApi";

interface Props {
  open: boolean;
  organizationId: string | null;
  organizationName?: string;
  impersonating: boolean;
  onClose: () => void;
  onConfirm: (userId: string) => Promise<void>;
}

export function ImpersonateUserDialog({
  open,
  organizationId,
  organizationName,
  impersonating,
  onClose,
  onConfirm,
}: Props) {
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const { data, isLoading } = useListOrganizationUsersQuery(
    { organizationId: organizationId ?? "", limit: 50, search },
    { skip: !open || !organizationId }
  );

  const handleConfirm = async () => {
    if (!selectedUserId) return;
    await onConfirm(selectedUserId);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" /> Enter as user
          </DialogTitle>
          <DialogDescription>
            Pick a user from <strong>{organizationName}</strong> to impersonate.
            You'll see the app exactly as they do.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="pl-9"
          />
        </div>

        <div className="max-h-72 overflow-y-auto rounded-md border divide-y">
          {isLoading ? (
            <div className="flex items-center justify-center p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading users…
            </div>
          ) : !data || data.data.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No users found in this organization.
            </div>
          ) : (
            data.data.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedUserId(u.id)}
                className={`w-full flex items-center justify-between gap-3 p-3 text-left hover:bg-muted transition-colors ${
                  selectedUserId === u.id ? "bg-muted" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{u.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {u.email}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {u.role}
                </Badge>
              </button>
            ))
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={impersonating}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedUserId || impersonating}
          >
            {impersonating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Enter as this user
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}