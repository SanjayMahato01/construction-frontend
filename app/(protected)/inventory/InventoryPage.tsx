"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Package, AlertTriangle, CheckCircle2, XCircle, Clock, Loader2, Plus, Pencil,
  Search, ChevronLeft, ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import {
  useListInventoryQuery,
  useListMaterialRequestsQuery,
  useReviewMaterialRequestMutation,
  inventoryApi,
} from "@/store/api/inventoryApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { useSocketEvent } from "@/lib/socket/useSocketEvent";
import { SOCKET_EVENTS } from "@/lib/socket/events";
import { MaterialRequestModal } from "./MaterialRequestModal";
import { InventoryItemModal } from "./InventoryItemModal";

const reqStatus: Record<string, { color: string; icon: any }> = {
  pending: { color: "bg-amber-500/10 text-amber-600 border-amber-500/30", icon: Clock },
  approved: { color: "bg-green-500/10 text-green-600 border-green-500/30", icon: CheckCircle2 },
  rejected: { color: "bg-red-500/10 text-red-600 border-red-500/30", icon: XCircle },
};

const PAGE_SIZE = 12;

export default function InventoryPage() {
  const user = useAppSelector(selectCurrentUser);
  const dispatch = useAppDispatch();

  // ── Stock tab state ────────────────────────────────────────
  const [invSearch, setInvSearch] = useState("");
  const [invPage, setInvPage] = useState(1);
  const {
    data: inventoryRes,
    isLoading: invLoading,
    isFetching: invFetching,
  } = useListInventoryQuery({
    search: invSearch || undefined,
    page: invPage,
    limit: PAGE_SIZE,
  });

  // ── Requests tab state ─────────────────────────────────────
  const [reqStatusFilter, setReqStatusFilter] = useState<string>("all");
  const [reqSearch, setReqSearch] = useState("");
  const [reqPage, setReqPage] = useState(1);
  const {
    data: reqRes,
    isLoading: reqLoading,
    isFetching: reqFetching,
  } = useListMaterialRequestsQuery({
    status: reqStatusFilter === "all" ? undefined : (reqStatusFilter as any),
    search: reqSearch || undefined,
    page: reqPage,
    limit: PAGE_SIZE,
  });

  const [reviewRequest, { isLoading: reviewing }] = useReviewMaterialRequestMutation();

  // Modals
  const [requestOpen, setRequestOpen] = useState(false);
  const [itemModal, setItemModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    initial?: { id: string; name: string; unit: string; total: number };
  }>({ open: false, mode: "create" });

  const items = inventoryRes?.data ?? [];
  const requests = reqRes?.data ?? [];
  const invPagination = inventoryRes?.pagination;
  const reqPagination = reqRes?.pagination;
  const pendingCount = requests.filter((r) => r.status === "pending").length;

  const canReview =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "ORG_ADMIN" ||
    user?.role === "PROJECT_MANAGER";

  // ── Socket: real-time updates across tabs ──────────────────────────
  useSocketEvent(SOCKET_EVENTS.MATERIAL_REQUEST_CREATED, (payload: any) => {
    toast.info(`New material request: ${payload.itemName}`);
    dispatch(
      inventoryApi.util.invalidateTags([{ type: "MaterialRequest", id: "LIST" }])
    );
  });

  useSocketEvent(SOCKET_EVENTS.MATERIAL_REQUEST_UPDATED, (payload: any) => {
    toast.success(`Request ${payload.status}`);
    dispatch(
      inventoryApi.util.invalidateTags([
        { type: "MaterialRequest", id: "LIST" },
        { type: "Inventory", id: "LIST" },
      ])
    );
  });

  useSocketEvent(SOCKET_EVENTS.INVENTORY_CREATED, () => {
    dispatch(inventoryApi.util.invalidateTags([{ type: "Inventory", id: "LIST" }]));
  });

  useSocketEvent(SOCKET_EVENTS.INVENTORY_UPDATED, () => {
    dispatch(inventoryApi.util.invalidateTags([{ type: "Inventory", id: "LIST" }]));
  });

  // ── Actions ────────────────────────────────────────────────────────
  const handleReview = async (id: string, action: "approve" | "reject") => {
    const toastId = toast.loading(
      `${action === "approve" ? "Approving" : "Rejecting"}…`
    );
    try {
      await reviewRequest({ requestId: id, action }).unwrap();
      toast.success(`Request ${action === "approve" ? "approved" : "rejected"}`, {
        id: toastId,
      });
    } catch (err: any) {
      const code = err?.data?.error ?? "UNKNOWN";
      const messages: Record<string, string> = {
        INSUFFICIENT_STOCK: "Not enough stock available to approve this request.",
        ALREADY_REVIEWED: "This request was already reviewed.",
        FORBIDDEN: "You don't have permission to review requests.",
        REQUEST_NOT_FOUND: "Request not found.",
      };
      toast.error(messages[code] ?? "Action failed", {
        id: toastId,
        description: code !== "UNKNOWN" ? code : undefined,
      });
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Inventory &amp; Materials</h1>
          <p className="text-sm text-muted-foreground">
            Track stock levels and approve material requests
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setRequestOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> New Request
          </Button>
          {canReview && (
            <Button onClick={() => setItemModal({ open: true, mode: "create" })}>
              <Plus className="h-4 w-4 mr-2" /> New Item
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Stock Levels</TabsTrigger>
          <TabsTrigger value="requests">
            Material Requests{" "}
            <Badge variant="secondary" className="ml-1.5 h-5">
              {pendingCount}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* ── Stock ──────────────────────────────────────────── */}
        <TabsContent value="stock" className="mt-4 space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search items…"
              className="pl-8"
              value={invSearch}
              onChange={(e) => {
                setInvSearch(e.target.value);
                setInvPage(1);
              }}
            />
          </div>

          {invLoading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading inventory…
            </div>
          ) : items.length === 0 ? (
            <p className="text-center py-16 text-muted-foreground">
              No inventory items found.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {items.map((item) => (
                  <Card key={item.id} className={invFetching ? "opacity-60" : ""}>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-9 w-9 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                            <Package className="h-5 w-5 text-cyan-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-sm">{item.name}</h3>
                            <p className="text-xs text-muted-foreground">
                              {item.total.toLocaleString()} {item.unit} total
                            </p>
                          </div>
                        </div>
                        {canReview && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              setItemModal({
                                open: true,
                                mode: "edit",
                                initial: {
                                  id: item.id,
                                  name: item.name,
                                  unit: item.unit,
                                  total: item.total,
                                },
                              })
                            }
                            title="Edit item"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Available</span>
                          <span className="font-medium text-green-600">
                            {item.available.toLocaleString()} {item.unit}
                          </span>
                        </div>
                        <Progress
                          value={
                            item.total > 0
                              ? (item.available / item.total) * 100
                              : 0
                          }
                          className="h-1.5 [&>div]:bg-green-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded bg-amber-500/10 p-2">
                          <div className="text-muted-foreground">Reserved</div>
                          <div className="font-semibold text-amber-600">
                            {item.reserved.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded bg-slate-500/10 p-2">
                          <div className="text-muted-foreground">Consumed</div>
                          <div className="font-semibold">
                            {item.consumed.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      {item.lowStock && (
                        <div className="flex items-center gap-1 text-xs text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5" /> Low stock — reorder soon
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {invPagination && invPagination.totalPages > 1 && (
                <Pagination
                  page={invPagination.page}
                  totalPages={invPagination.totalPages}
                  hasPrev={invPagination.hasPrev}
                  hasNext={invPagination.hasNext}
                  onChange={setInvPage}
                />
              )}
            </>
          )}
        </TabsContent>

        {/* ── Requests ───────────────────────────────────────── */}
        <TabsContent value="requests" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                <CardTitle className="text-base">Material Requests</CardTitle>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by item, project, requester…"
                      className="pl-8 sm:w-64"
                      value={reqSearch}
                      onChange={(e) => {
                        setReqSearch(e.target.value);
                        setReqPage(1);
                      }}
                    />
                  </div>
                  <Select
                    value={reqStatusFilter}
                    onValueChange={(v) => {
                      setReqStatusFilter( v as any);
                      setReqPage(1);
                    }}
                  >
                    <SelectTrigger className="sm:w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {reqLoading ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
                </div>
              ) : requests.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No material requests match your filters.
                </p>
              ) : (
                <div className={reqFetching ? "opacity-60 space-y-2" : "space-y-2"}>
                  {requests.map((r) => {
                    const st = reqStatus[r.status] ?? reqStatus.pending;
                    const Icon = st.icon;
                    return (
                      <div
                        key={r.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border hover:bg-muted/30"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{r.itemName}</span>
                            <Badge variant="outline" className={st.color}>
                              <Icon className="h-3 w-3 mr-1" />
                              {r.status}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {r.quantity} {r.unit} · {r.projectName} · by{" "}
                            {r.requestedByName} ·{" "}
                            {new Date(r.createdAt).toLocaleDateString()}
                          </div>
                        </div>

                        {r.status === "pending" && canReview && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 border-green-500/40"
                              disabled={reviewing}
                              onClick={() => handleReview(r.id, "approve")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-500/40"
                              disabled={reviewing}
                              onClick={() => handleReview(r.id, "reject")}
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {reqPagination && reqPagination.totalPages > 1 && (
                <Pagination
                  page={reqPagination.page}
                  totalPages={reqPagination.totalPages}
                  hasPrev={reqPagination.hasPrev}
                  hasNext={reqPagination.hasNext}
                  onChange={setReqPage}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <MaterialRequestModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
      />

      <InventoryItemModal
        open={itemModal.open}
        mode={itemModal.mode}
        initial={itemModal.initial}
        onClose={() => setItemModal({ open: false, mode: "create" })}
      />
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  hasPrev,
  hasNext,
  onChange,
}: {
  page: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  onChange: (p: number) => void;
}) {
  return (
    <div className="flex items-center justify-between pt-4">
      <span className="text-xs text-muted-foreground">
        Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={!hasPrev}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!hasNext}
          onClick={() => onChange(page + 1)}
        >
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}