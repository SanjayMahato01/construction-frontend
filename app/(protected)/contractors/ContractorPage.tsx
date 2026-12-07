"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Phone, Building, Plus, Pencil, Loader2, Search, FileText, FolderKanban,
} from "lucide-react";
import {
  useListContractorsQuery,
  type ContractorRecord,
} from "@/store/api/contractorApi";
import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { ContractorModal } from "./ContractorModal";

const PAGE_SIZE = 12;

export default function ContractorsPage() {
  const user = useAppSelector(selectCurrentUser);

  // String comparison — works whether Role is an enum, const object, or union.
  const isContractor = user?.role === "CONTRACTOR";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "all">("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useListContractorsQuery({
    search: search || undefined,
    status,
    page,
    limit: PAGE_SIZE,
  });

  const contractors = data?.data ?? [];
  const pagination = data?.pagination;
  const canManage = data?.meta.canManage ?? false;

  const [modal, setModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    initial?: ContractorRecord | null;
  }>({ open: false, mode: "create" });

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {isContractor ? "My Profile" : "Contractors"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isContractor
              ? "Your contractor profile, assignments and invoices"
              : "Manage contractor profiles, assignments and invoices"}
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setModal({ open: true, mode: "create" })}>
            <Plus className="h-4 w-4 mr-2" /> Add Contractor
          </Button>
        )}
      </div>

      {!isContractor && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, company, contact…"
              className="pl-8"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as "active" | "inactive" | "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading contractors…
        </div>
      ) : contractors.length === 0 ? (
        <p className="text-center py-16 text-muted-foreground">
          {isContractor
            ? "No contractor profile linked to your account. Contact your administrator."
            : "No contractors found."}
        </p>
      ) : (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${
            isFetching ? "opacity-60" : ""
          }`}
        >
          {contractors.map((c) => (
            <Card key={c.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-white font-semibold">
                      {c.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold truncate">{c.name}</h3>
                      <Badge
                        variant="outline"
                        className={
                          c.status === "active"
                            ? "border-green-500/40 text-green-600"
                            : "border-slate-400 text-slate-500"
                        }
                      >
                        {c.status}
                      </Badge>
                    </div>
                    {c.company && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                        <Building className="h-3 w-3" /> {c.company}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  {c.contact && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" /> {c.contact}
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <FolderKanban className="h-3.5 w-3.5" /> Active projects
                    </span>
                    <span className="font-medium">{c.activeProjects}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" /> Pending invoices
                    </span>
                    <span className="font-medium">{c.pendingInvoices}</span>
                  </div>
                </div>

                {canManage && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-4"
                    onClick={() =>
                      setModal({ open: true, mode: "edit", initial: c })
                    }
                  >
                    <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isContractor && pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!pagination.hasPrev}
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!pagination.hasNext}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <ContractorModal
        open={modal.open}
        mode={modal.mode}
        initial={modal.initial}
        onClose={() => setModal({ open: false, mode: "create" })}
        onSaved={() => {
          void refetch();
        }}
      />
    </div>
  );
}