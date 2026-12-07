"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useImpersonateMutation, useLogoutMutation } from "@/store/api/authApi";
import {
    useListOrganizationsQuery,
    useCreateOrganizationMutation,
    useUpdateOrganizationMutation,
    useDeleteOrganizationMutation,
    type ListOrganizationsParams,
} from "@/store/api/organizationApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Building2,
    Users,
    FolderKanban,
    ArrowRight,
    LogOut,
    Plus,
    Search,
    Pencil,
    Trash2,
    Loader2,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { OrganizationModal } from "./OrganizationModal";
import { DeleteOrganizationDialog } from "./DeleteOrganizationDialog";
import { toast } from "sonner";
import { ImpersonateUserDialog } from "./mpersonateUserDialog";

export default function OrganizationPage() {
    const router = useRouter();
    const { user } = useAuth();
    const [logout, { isLoading: loggingOut }] = useLogoutMutation();
    const [impersonateUser, { isLoading: impersonating }] = useImpersonateMutation();
    const [enterOrg, setEnterOrg] = useState<{ id: string; name: string } | null>(null);
    // ─── State ────────────────────────────────────────────────────────
    const [params, setParams] = useState<ListOrganizationsParams>({
        search: "",
        page: 1,
        limit: 9,
        sortBy: "createdAt",
        sortOrder: "desc",
    });

    // Debounced search (simple 300ms)
    const [searchInput, setSearchInput] = useState("");
    useEffect(() => {
        const t = setTimeout(() => {
            setParams((p) => ({ ...p, search: searchInput, page: 1 }));
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    // Modal state
    const [createOpen, setCreateOpen] = useState(false);
    const [editOrg, setEditOrg] = useState<{ id: string; name: string } | null>(null);
    const [deleteOrg, setDeleteOrg] = useState<{ id: string; name: string } | null>(null);

    // ─── Data ─────────────────────────────────────────────────────────
    const { data, isLoading, isFetching, error } = useListOrganizationsQuery(params);
    const [createOrganization, { isLoading: creating }] = useCreateOrganizationMutation();
    const [updateOrganization, { isLoading: updating }] = useUpdateOrganizationMutation();
    const [deleteOrganization, { isLoading: deleting }] = useDeleteOrganizationMutation();

    // ─── Guard ────────────────────────────────────────────────────────
    useEffect(() => {
        if (user && user.role !== "SUPER_ADMIN") router.replace("/dashboard");
        if (!user) router.replace("/login");
    }, [user, router]);

    if (!user || user.role !== "SUPER_ADMIN") return null;

    const handleLogout = async () => {
        try {
            await logout().unwrap();
        } catch {
            /* slice cleared onQueryStarted */
        } finally {
            router.replace("/login");
        }
    };
    const handleSelect = (org: { id: string; name: string }) => {
        setEnterOrg(org);
    };
    const handleCreate = async (form: {
        name: string;
        adminName?: string;
        adminEmail?: string;
        adminPassword?: string;
    }) => {
        const toastId = toast.loading("Creating organization…");
        try {
            const result = await createOrganization(form).unwrap();
            toast.success("Organization created", {
                id: toastId,
                description: `"${result.organization.name}" is ready to use.`,
            });
            setCreateOpen(false);
        } catch (err: any) {
            toast.error("Failed to create organization", {
                id: toastId,
                description: err?.data?.error ?? "Something went wrong. Please try again.",
            });
            throw err; // let the modal show its inline error too
        }
    };

    const handleUpdate = async (form: { name: string }) => {
        if (!editOrg) return;
        const toastId = toast.loading("Saving changes…");
        try {
            const result = await updateOrganization({
                organizationId: editOrg.id,
                name: form.name,
            }).unwrap();
            toast.success("Organization updated", {
                id: toastId,
                description: `Renamed to "${result.organization.name}".`,
            });
            setEditOrg(null);
        } catch (err: any) {
            toast.error("Failed to update organization", {
                id: toastId,
                description: err?.data?.error ?? "Something went wrong.",
            });
            throw err;
        }
    };

    const handleDelete = async () => {
        if (!deleteOrg) return;
        const toastId = toast.loading(`Deleting "${deleteOrg.name}"…`);
        try {
            await deleteOrganization(deleteOrg.id).unwrap();
            toast.success("Organization deleted", {
                id: toastId,
                description: `"${deleteOrg.name}" and all its data were removed.`,
            });
            setDeleteOrg(null);
        } catch (err: any) {
            toast.error("Failed to delete organization", {
                id: toastId,
                description: err?.data?.error ?? "Something went wrong.",
            });
            throw err; // let DeleteOrganizationDialog display it inline too
        }
    };
    const handleImpersonate = async (userId: string) => {
        if (!enterOrg) return;
        const toastId = toast.loading(`Entering ${enterOrg.name}…`);
        try {
            await impersonateUser(userId).unwrap();
            toast.success("Impersonation started", {
                id: toastId,
                description: `You are now acting as this user.`,
            });
            setEnterOrg(null);
            router.push("/dashboard");
        } catch (err: any) {
            toast.error("Failed to impersonate", {
                id: toastId,
                description: err?.data?.error ?? "Something went wrong.",
            });
            throw err;
        }
    };
    // ─── Render ───────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
            <header className="border-b bg-background/70 backdrop-blur sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center">
                            <Building2 className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h1 className="font-bold">BuildFlow</h1>
                            <p className="text-xs text-muted-foreground">Super Admin Console</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <Button variant="ghost" size="sm" onClick={handleLogout} disabled={loggingOut}>
                            <LogOut className="h-4 w-4 mr-2" />
                            {loggingOut ? "Logging out..." : "Logout"}
                        </Button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-10">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
                    <div>
                        <Badge variant="outline" className="mb-3 border-purple-500/40 text-purple-600">
                            Super Admin
                        </Badge>
                        <h2 className="text-3xl font-bold tracking-tight">Organizations</h2>
                        <p className="text-muted-foreground mt-1">
                            Manage all tenants in the platform. All data is isolated per organization.
                        </p>
                    </div>
                    <Button onClick={() => setCreateOpen(true)} className="shrink-0">
                        <Plus className="h-4 w-4 mr-2" /> New Organization
                    </Button>
                </div>

                {/* Search bar */}
                <div className="relative mb-6 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search organizations by name…"
                        className="pl-9"
                    />
                </div>

                {/* Body */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-20 text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading organizations…
                    </div>
                ) : error ? (
                    <div className="rounded-xl border border-dashed p-12 text-center text-destructive">
                        Failed to load organizations.
                    </div>
                ) : !data || data.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
                        {params.search
                            ? `No organizations matching "${params.search}".`
                            : "No organizations yet. Create the first one to get started."}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {data.data.map((org) => (
                            <Card
                                key={org.id}
                                className="group hover:shadow-lg hover:border-blue-500/50 transition-all"
                            >
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between">
                                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center text-white font-bold text-lg">
                                            {org.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex gap-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => setEditOrg({ id: org.id, name: org.name })}
                                                title="Edit"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => setDeleteOrg({ id: org.id, name: org.name })}
                                                title="Delete"
                                            >
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>
                                    </div>
                                    <CardTitle className="text-lg pt-3">{org.name}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex items-center gap-4 text-sm">
                                        <span className="flex items-center gap-1.5">
                                            <FolderKanban className="h-4 w-4 text-blue-600" /> {org.projectCount} projects
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Users className="h-4 w-4 text-orange-500" /> {org.userCount} users
                                        </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Created {new Date(org.createdAt).toLocaleDateString()}
                                    </p>
                                    <Button
                                        className="w-full mt-2 group-hover:bg-blue-600"
                                        variant="outline"
                                        onClick={() => handleSelect({ id: org.id, name: org.name })}
                                    >
                                        Enter Organization <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {data && data.pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between mt-8">
                        <p className="text-sm text-muted-foreground">
                            {isFetching && <Loader2 className="h-3 w-3 animate-spin inline mr-2" />}
                            Page {data.pagination.page} of {data.pagination.totalPages} ·{" "}
                            {data.pagination.total} total
                        </p>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!data.pagination.hasPrev}
                                onClick={() => setParams((p) => ({ ...p, page: (p.page ?? 1) - 1 }))}
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" /> Prev
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!data.pagination.hasNext}
                                onClick={() => setParams((p) => ({ ...p, page: (p.page ?? 1) + 1 }))}
                            >
                                Next <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </div>
                    </div>
                )}
            </main>

            {/* Modals */}
            <OrganizationModal
                open={createOpen}
                mode="create"
                loading={creating}
                onClose={() => setCreateOpen(false)}
                onSubmit={handleCreate}
            />

            <OrganizationModal
                open={!!editOrg}
                mode="edit"
                initialName={editOrg?.name ?? ""}
                loading={updating}
                onClose={() => setEditOrg(null)}
                onSubmit={handleUpdate}
            />

            <DeleteOrganizationDialog
                open={!!deleteOrg}
                name={deleteOrg?.name ?? ""}
                loading={deleting}
                onClose={() => setDeleteOrg(null)}
                onConfirm={handleDelete}
            />
            <ImpersonateUserDialog
                open={!!enterOrg}
                organizationId={enterOrg?.id ?? null}
                organizationName={enterOrg?.name}
                impersonating={impersonating}
                onClose={() => setEnterOrg(null)}
                onConfirm={handleImpersonate}
            />
        </div>
    );
}