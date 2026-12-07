"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  UserPlus,
  Search,
  ShieldCheck,
  HardHat,
  Wrench,
  Briefcase,
  Mail,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import {
  useListUsersQuery,
  useCreateUserMutation,
  type ListUsersParams,
  type Role,
} from "@/store/api/userApi";
import { UserModal } from "./UserModal";
import { ManageUserDialog } from "./ManageUserDialog";
import { isRouteAllowed } from "@/lib/permissions";
import { toast } from "sonner";

// ─── Role display metadata ───────────────────────────────────────────
const roleMeta: Record<Role, { label: string; icon: any; color: string }> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    icon: ShieldCheck,
    color: "bg-purple-500/10 text-purple-600 border-purple-500/30",
  },
  ORG_ADMIN: {
    label: "Org Admin",
    icon: ShieldCheck,
    color: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  },
  PROJECT_MANAGER: {
    label: "Project Manager",
    icon: Briefcase,
    color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
  },
  SITE_ENGINEER: {
    label: "Site Engineer",
    icon: HardHat,
    color: "bg-orange-500/10 text-orange-600 border-orange-500/30",
  },
  CONTRACTOR: {
    label: "Contractor",
    icon: Wrench,
    color: "bg-cyan-500/10 text-cyan-600 border-cyan-500/30",
  },
};

// ─── Component ──────────────────────────────────────────────────────
export default function UsersPage() {
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);

  // ── Route guard: block roles that shouldn't be here ────────────────
  useEffect(() => {
    if (user && !isRouteAllowed("/users", user.role)) {
      router.replace("/dashboard");
    }
  }, [user, router]);

  // ── Query params state ─────────────────────────────────────────────
  const [params, setParams] = useState<ListUsersParams>({
    search: "",
    status: "all",   // show all users by default
    page: 1,
    limit: 20,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // Debounced search
  const [searchInput, setSearchInput] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      setParams((p) => ({ ...p, search: searchInput, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Role filter
  const [roleFilter, setRoleFilter] = useState<string>("all");
  useEffect(() => {
    setParams((p) => ({
      ...p,
      role: roleFilter === "all" ? undefined : (roleFilter as Role),
      page: 1,
    }));
  }, [roleFilter]);

  // Status filter
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  useEffect(() => {
    setParams((p) => ({
      ...p,
      status: statusFilter === "all" ? undefined : statusFilter,
      page: 1,
    }));
  }, [statusFilter]);

  // ── Data ───────────────────────────────────────────────────────────
  const { data, isLoading, isFetching, error } = useListUsersQuery(params, {
    refetchOnMountOrArgChange: 30,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const [createUser, { isLoading: creating }] = useCreateUserMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [manageUserId, setManageUserId] = useState<string | null>(null);

  // ── Data-driven role policy ────────────────────────────────────────
  const creatableRoles = data?.meta.creatableRoles ?? [];
  const visibleRoles = data?.meta.visibleRoles ?? [];

  const canCreate = creatableRoles.length > 0;
  const canSeeOrgAdminCard = visibleRoles.includes("ORG_ADMIN");

  // ── Counts per role (current page only) ────────────────────────────
  const counts = {
    OA: data?.data.filter((u) => u.role === "ORG_ADMIN").length ?? 0,
    PM: data?.data.filter((u) => u.role === "PROJECT_MANAGER").length ?? 0,
    SE: data?.data.filter((u) => u.role === "SITE_ENGINEER").length ?? 0,
    CT: data?.data.filter((u) => u.role === "CONTRACTOR").length ?? 0,
  };

  // ── Create handler ─────────────────────────────────────────────────
  const handleCreate = async (form: {
    name: string;
    email: string;
    password: string;
    role: Role;
  }) => {
    const toastId = toast.loading("Creating user…");
    try {
      const result = await createUser(form).unwrap();
      toast.success("User created", {
        id: toastId,
        description: `${result.user.name} can now sign in as ${roleMeta[form.role].label}.`,
      });
      setCreateOpen(false);
    } catch (err: any) {
      toast.error("Failed to create user", {
        id: toastId,
        description: err?.data?.error ?? "Something went wrong.",
      });
      throw err;
    }
  };

  // ── Render guards ──────────────────────────────────────────────────
  if (!user) return null;
  if (!isRouteAllowed("/users", user.role)) return null;

  // ── Render ─────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Team &amp; Users</h1>
          <p className="text-sm text-muted-foreground">
            Create and manage users in your organization
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => setCreateOpen(true)}>
            <UserPlus className="h-4 w-4 mr-2" /> Add User
          </Button>
        )}
      </div>

      {/* Summary cards */}
      <div
        className={`grid grid-cols-2 gap-3 ${
          canSeeOrgAdminCard ? "lg:grid-cols-4" : "lg:grid-cols-3"
        }`}
      >
        {canSeeOrgAdminCard && (
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">{counts.OA}</div>
              <div className="text-xs text-muted-foreground">Org Admins</div>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-emerald-600">{counts.PM}</div>
            <div className="text-xs text-muted-foreground">Project Managers</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-orange-600">{counts.SE}</div>
            <div className="text-xs text-muted-foreground">Site Engineers</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-cyan-600">{counts.CT}</div>
            <div className="text-xs text-muted-foreground">Contractors</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            className="pl-9"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Select
          value={roleFilter}
          onValueChange={(value) => setRoleFilter(value ?? "all")}
        >
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {visibleRoles
              .filter((r) => r !== "SUPER_ADMIN")
              .map((r) => (
                <SelectItem key={r} value={r}>
                  {roleMeta[r].label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(value) =>
            setStatusFilter((value as "all" | "active" | "inactive") ?? "all")
          }
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* User list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            All Users {data && `(${data.pagination.total})`}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading users…
            </div>
          ) : error ? (
            <p className="text-sm text-destructive text-center py-8">
              Failed to load users.
            </p>
          ) : !data || data.data.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No users found. Adjust filters or add a new user.
            </p>
          ) : (
            data.data.map((u) => {
              const meta = roleMeta[u.role];
              const Icon = meta.icon;
              const initials = u.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              const isInactive = u.status === "inactive";

              return (
                <div
                  key={u.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors ${
                    isInactive ? "opacity-60" : ""
                  }`}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-white text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{u.name}</span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${meta.color}`}
                      >
                        <Icon className="h-3 w-3 mr-1" />
                        {meta.label}
                      </Badge>
                      {isInactive && (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-gray-500/10 text-gray-600 border-gray-500/30"
                        >
                          Inactive
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Mail className="h-3 w-3" /> {u.email}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setManageUserId(u.id)}
                  >
                    Manage
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {isFetching && (
              <Loader2 className="h-3 w-3 animate-spin inline mr-2" />
            )}
            Page {data.pagination.page} of {data.pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!data.pagination.hasPrev}
              onClick={() =>
                setParams((p) => ({ ...p, page: (p.page ?? 1) - 1 }))
              }
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!data.pagination.hasNext}
              onClick={() =>
                setParams((p) => ({ ...p, page: (p.page ?? 1) + 1 }))
              }
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Create modal */}
      <UserModal
        open={createOpen}
        loading={creating}
        creatableRoles={creatableRoles}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
      />

      {/* Manage dialog */}
      <ManageUserDialog
        open={!!manageUserId}
        userId={manageUserId}
        assignableRoles={creatableRoles}
        isSelf={manageUserId === user.id}
        onClose={() => setManageUserId(null)}
      />
    </div>
  );
}