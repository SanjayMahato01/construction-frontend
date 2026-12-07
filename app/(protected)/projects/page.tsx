"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { MapPin, Calendar, DollarSign, Search, Plus, Loader2, AlertCircle, Pencil } from "lucide-react";
import {
  useListProjectsQuery,
  useListMyAgreementsQuery,
  useAcceptAgreementMutation,
  useRejectAgreementMutation,
  type Project
} from "@/store/api/projectApi";
import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { ProjectModal } from "./ProjectModal";
import { toast } from "sonner";

const statusColor: Record<string, string> = {
  active: "bg-green-500/10 text-green-600 border-green-500/30",
  on_hold: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/30",
};

const PAGE_SIZE = 12;

export default function ProjectsPage() {
  const user = useAppSelector(selectCurrentUser);
  const canManage =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "ORG_ADMIN" ||
    user?.role === "PROJECT_MANAGER";

  // Allow contractors, engineers, and PMs to see and accept project offers
  const isAssignedWorker =
    user?.role === "CONTRACTOR" ||
    user?.role === "SITE_ENGINEER" ||
    user?.role === "PROJECT_MANAGER";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "on_hold" | "completed" | "all">("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useListProjectsQuery({
    search: search || undefined,
    status: status === "all" ? undefined : status,
    page,
    limit: PAGE_SIZE,
  });

  // Only fetch agreements if they are a worker/contractor
  const { data: agreementsData, refetch: refetchAgreements } = useListMyAgreementsQuery(
    undefined,
    { skip: !isAssignedWorker }
  );

  const [acceptAgreement, { isLoading: accepting }] = useAcceptAgreementMutation();
  const [rejectAgreement, { isLoading: rejecting }] = useRejectAgreementMutation();

  const pendingOffers = agreementsData?.data?.filter((a) => a.agreementStatus === "pending") ?? [];

  const projects = data?.data ?? [];
  const pagination = data?.pagination;

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] =
    useState<Project | null>(null);

  const handleCreate = () => {
    setSelectedProject(null);
    setModalOpen(true);
  };

  const handleEdit = (project: Project) => {
    setSelectedProject(project);
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedProject(null);
  };

  const handleAccept = async (id: string) => {
    try {
      await acceptAgreement(id).unwrap();
      toast.success("Offer accepted! Project added to your list.");
      void refetchAgreements();
      void refetch();
    } catch (e: any) {
      toast.error(e?.data?.error ?? "Failed to accept");
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt("Reason for rejecting (optional):");
    if (reason === null) return; // cancelled
    try {
      await rejectAgreement({ assignmentId: id, reason }).unwrap();
      toast.success("Offer rejected.");
      void refetchAgreements();
      void refetch();
    } catch (e: any) {
      toast.error(e?.data?.error ?? "Failed to reject");
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {isAssignedWorker ? "My Projects" : "Projects"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAssignedWorker
              ? "Projects you are assigned to"
              : "Manage construction projects across your organization"}
          </p>
        </div>
        {canManage && (
          <Button className="w-fit" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> New Project
          </Button>
        )}
      </div>

      {/* Pending Offers Banner */}
      {isAssignedWorker && pendingOffers.length > 0 && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4 space-y-3">
          <p className="text-sm font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            You have {pendingOffers.length} pending project offer{pendingOffers.length > 1 ? "s" : ""}
          </p>
          {pendingOffers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t pt-2"
            >
              <div>
                <p className="font-medium text-sm">{offer.projectName}</p>
                <p className="text-xs text-muted-foreground">
                  {offer.projectLocation ?? "—"} ·{" "}
                  {offer.agreedCost != null
                    ? `₹${offer.agreedCost.toLocaleString()}`
                    : "No cost specified"}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={accepting || rejecting}
                  onClick={() => handleAccept(offer.id)}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={accepting || rejecting}
                  onClick={() => handleReject(offer.id)}
                >
                  Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!isAssignedWorker && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search projects..."
              className="pl-9"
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
              setStatus(v as typeof status);
              setPage(1);
            }}
          >
            <SelectTrigger className="sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="on_hold">On hold</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading projects…
        </div>
      ) : projects.length === 0 ? (
        <p className="text-center py-16 text-muted-foreground">
          {isAssignedWorker
            ? "You are not assigned to any projects yet."
            : "No projects found."}
        </p>
      ) : (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${isFetching ? "opacity-60" : ""
            }`}
        >
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              canManage={canManage}
              onEdit={handleEdit}
            />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!pagination.hasPrev}
              onClick={() => setPage((x) => x - 1)}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!pagination.hasNext}
              onClick={() => setPage((x) => x + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        onClose={handleModalClose}
        project={selectedProject}
        onCreated={() => {
          void refetch();
        }}
      />
    </div>
  );
}


function ProjectCard({
  project,
  canManage,
  onEdit,
}: {
  project: Project;
  canManage: boolean;
  onEdit: (project: Project) => void;
}) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">
            {project.name}
          </CardTitle>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={statusColor[project.status] ?? ""}
            >
              {project.status.replace("_", " ")}
            </Badge>

            {canManage && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => onEdit(project)}
                title="Edit project"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {project.location && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {project.location}
          </div>
        )}

        {(project.startDate || project.expectedEndDate) && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            {project.startDate?.slice(0, 10) ?? "—"} →{" "}
            {project.expectedEndDate?.slice(0, 10) ?? "—"}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t">
          <span className="text-sm font-semibold flex items-center gap-1">
            <DollarSign className="h-4 w-4 text-emerald-600" />
            {project.budget
              ? `₹${(project.budget / 10_000_000).toFixed(2)}Cr`
              : "—"}
          </span>

          <Link
            href={`/projects/${project.id}`}
            className="text-sm text-primary hover:underline"
          >
            View
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
