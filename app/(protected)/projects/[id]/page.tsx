"use client";

import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft, MapPin, Calendar, DollarSign, CheckCircle2, XCircle, Clock,
  Plus, Milestone as MilestoneIcon, Layers, Circle, AlertTriangle,
  MoreVertical, Pencil, Trash2, Loader2, Users, Briefcase,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useGetProjectQuery,
  useListMilestonesQuery,
  useCreatePhaseMutation,
  useUpdatePhaseMutation,
  useDeletePhaseMutation,
  useCreateMilestoneMutation,
  useUpdateMilestoneMutation,
  useDeleteMilestoneMutation,
  useListProjectMembersQuery,
  useAddProjectMemberMutation,
  useRemoveProjectMemberMutation,
  useListProjectAssignmentsQuery,
  useCreateProjectAssignmentMutation,
  useDeleteProjectAssignmentMutation,
  type Phase as ApiPhase,
  type Milestone as ApiMilestone,
} from "@/store/api/projectApi";
import { useListUsersQuery } from "@/store/api/userApi";
import { useListContractorsQuery } from "@/store/api/contractorApi";
import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";

const phaseStatusMeta = {
  completed: { label: "Completed", color: "bg-green-500/10 text-green-600 border-green-500/30", icon: CheckCircle2 },
  in_progress: { label: "In progress", color: "bg-blue-500/10 text-blue-600 border-blue-500/30", icon: Clock },
  pending: { label: "Pending", color: "bg-slate-500/10 text-slate-600 border-slate-500/30", icon: Circle },
} as const;

const milestoneStatusMeta: Record<string, { label: string; color: string; icon: any }> = {
  approved: { label: "Approved", color: "bg-green-500/10 text-green-600 border-green-500/30", icon: CheckCircle2 },
  submitted: { label: "Submitted", color: "bg-amber-500/10 text-amber-600 border-amber-500/30", icon: CheckCircle2 },
  in_progress: { label: "In progress", color: "bg-blue-500/10 text-blue-600 border-blue-500/30", icon: Clock },
  pending: { label: "Pending", color: "bg-slate-500/10 text-slate-600 border-slate-500/30", icon: Circle },
  rejected: { label: "Rejected", color: "bg-red-500/10 text-red-600 border-red-500/30", icon: XCircle },
};

const agreementStatusMeta: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending Approval", color: "bg-amber-500/10 text-amber-600 border-amber-500/30" },
  approved: { label: "Accepted", color: "bg-green-500/10 text-green-600 border-green-500/30" },
  rejected: { label: "Rejected", color: "bg-red-500/10 text-red-600 border-red-500/30" },
};

export default function ProjectDetailPage() {
  const params = useParams();
  const projectId = params.id as string;
  const user = useAppSelector(selectCurrentUser);
  const canManage =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "ORG_ADMIN" ||
    user?.role === "PROJECT_MANAGER";
  const isContractor = user?.role === "CONTRACTOR";
  const isSubmitting = useRef(false);
  // ── Data ───────────────────────────────────────────────────────
  const { data, isLoading, error } = useGetProjectQuery(projectId);
  const { data: milestonesRes } = useListMilestonesQuery(projectId);
  const { data: membersRes } = useListProjectMembersQuery(projectId);
  const { data: assignmentsRes } = useListProjectAssignmentsQuery(projectId);

  const [createPhase, { isLoading: isCreatingPhase }] = useCreatePhaseMutation();
  const [updatePhase, { isLoading: isUpdatingPhase }] = useUpdatePhaseMutation();

  const isSavingPhase = isCreatingPhase || isUpdatingPhase;
  const [deletePhase, { isLoading: isDeletingPhase }] = useDeletePhaseMutation();
  const [deleteMilestone, { isLoading: isDeletingMilestone }] = useDeleteMilestoneMutation();
  const [removeMember, { isLoading: isRemovingMember }] = useRemoveProjectMemberMutation();
  const [deleteAssignment, { isLoading: isDeletingAssignment }] = useDeleteProjectAssignmentMutation();

  const isDeleting =
    isDeletingPhase ||
    isDeletingMilestone ||
    isRemovingMember ||
    isDeletingAssignment;
  const [createMilestone] = useCreateMilestoneMutation();
  const [updateMilestone] = useUpdateMilestoneMutation();

  const [addMember] = useAddProjectMemberMutation();

  const [createAssignment] = useCreateProjectAssignmentMutation();


  // ── Local UI state ─────────────────────────────────────────────
  const [phaseDialog, setPhaseDialog] = useState<{ open: boolean; phase?: ApiPhase }>({ open: false });
  const [phaseForm, setPhaseForm] = useState({ name: "", status: "pending" });

  const [msDialog, setMsDialog] = useState<{ open: boolean; milestone?: ApiMilestone; presetPhaseId?: string }>({ open: false });
  const [msForm, setMsForm] = useState({ title: "", phaseId: "", dueDate: "" });

  const [deleting, setDeleting] = useState<
    | { kind: "phase"; id: string; label: string }
    | { kind: "milestone"; id: string; label: string }
    | { kind: "member"; id: string; label: string }
    | { kind: "assignment"; id: string; label: string }
    | null
  >(null);

  const [memberDialog, setMemberDialog] = useState(false);
  const [memberForm, setMemberForm] = useState({ userId: "", projectRole: "SITE_ENGINEER" });

  const [assignmentDialog, setAssignmentDialog] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({ contractorId: "", agreedCost: "" as number | "" });

  const { data: usersRes } = useListUsersQuery(
    { limit: 100 },
    { skip: !memberDialog },
  );
  const { data: contractorsRes } = useListContractorsQuery(
    { status: "active", limit: 100 },
    { skip: !assignmentDialog },
  );

  // ── Loading / error ────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex justify-center py-24 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading project…
      </div>
    );
  }
  if (error || !data?.project) {
    return (
      <div className="max-w-md mx-auto mt-24 text-center">
        <AlertTriangle className="h-12 w-12 mx-auto text-amber-500 mb-3" />
        <h2 className="text-xl font-semibold">Project not found</h2>
        <Button variant="outline" className="mt-4" >
          <Link href="/projects">Back to Projects</Link>
        </Button>
      </div>
    );
  }

  const project = data.project;
  const phases = project.phases ?? [];
  const milestones = milestonesRes?.data ?? [];
  const members = membersRes?.data ?? [];
  const assignments = assignmentsRes?.data ?? [];

  const approvedCount = milestones.filter((m) => m.status === "approved").length;

  // ── Handlers: phase ────────────────────────────────────────────
  const openCreatePhase = () => {
    setPhaseForm({ name: "", status: "pending" });
    setPhaseDialog({ open: true });
  };
  const openEditPhase = (p: ApiPhase) => {
    setPhaseForm({ name: p.name, status: p.status });
    setPhaseDialog({ open: true, phase: p });
  };
  const savePhase = async () => {
    if (isSubmitting.current || isSavingPhase) return;

    if (!phaseForm.name.trim()) {
      toast.error("Phase name is required");
      return;
    }

    isSubmitting.current = true;

    try {
      if (phaseDialog.phase) {
        await updatePhase({
          projectId,
          phaseId: phaseDialog.phase.id,
          name: phaseForm.name.trim(),
          status: phaseForm.status,
        }).unwrap();

        toast.success("Phase updated");
      } else {
        await createPhase({
          projectId,
          name: phaseForm.name.trim(),
          status: phaseForm.status,
        }).unwrap();

        toast.success("Phase created");
      }

      setPhaseDialog({ open: false });
    } catch (e: any) {
      toast.error(e?.data?.error ?? "Failed to save phase");
    } finally {
      isSubmitting.current = false;
    }
  };
  // ── Handlers: milestone ───────────────────────────────────────
  const openCreateMilestone = (presetPhaseId?: string) => {
    setMsForm({ title: "", phaseId: presetPhaseId ?? phases[0]?.id ?? "", dueDate: "" });
    setMsDialog({ open: true, presetPhaseId });
  };
  const openEditMilestone = (m: ApiMilestone) => {
    setMsForm({ title: m.title, phaseId: m.phaseId ?? "", dueDate: m.dueDate?.slice(0, 10) ?? "" });
    setMsDialog({ open: true, milestone: m });
  };
  const saveMilestone = async () => {
    if (!msForm.title.trim()) return toast.error("Title is required");
    try {
      if (msDialog.milestone) {
        await updateMilestone({
          projectId,
          milestoneId: msDialog.milestone.id,
          title: msForm.title.trim(),
          phaseId: msForm.phaseId || null,
          dueDate: msForm.dueDate || null,
        }).unwrap();
        toast.success("Milestone updated");
      } else {
        await createMilestone({
          projectId,
          title: msForm.title.trim(),
          phaseId: msForm.phaseId || undefined,
          dueDate: msForm.dueDate || undefined,
        }).unwrap();
        toast.success("Milestone created");
      }
      setMsDialog({ open: false });
    } catch (e: any) {
      toast.error(e?.data?.error ?? "Failed");
    }
  };

  // ── Handlers: delete ──────────────────────────────────────────
  const confirmDelete = async () => {
    if (!deleting || isSubmitting.current || isDeleting) return;

    isSubmitting.current = true;

    try {
      if (deleting.kind === "phase") {
        await deletePhase({ projectId, phaseId: deleting.id }).unwrap();
      } else if (deleting.kind === "milestone") {
        await deleteMilestone({ projectId, milestoneId: deleting.id }).unwrap();
      } else if (deleting.kind === "member") {
        await removeMember({ projectId, memberId: deleting.id }).unwrap();
      } else if (deleting.kind === "assignment") {
        await deleteAssignment({ projectId, assignmentId: deleting.id }).unwrap();
      }

      toast.success("Deleted");
      setDeleting(null);
    } catch (e: any) {
      toast.error(e?.data?.error ?? "Failed to delete");
    } finally {
      isSubmitting.current = false;
    }
  };

  // ── Handlers: member/assignment ───────────────────────────────
  const saveMember = async () => {
    if (!memberForm.userId) return toast.error("Select a user");
    try {
      await addMember({ projectId, userId: memberForm.userId, projectRole: memberForm.projectRole }).unwrap();
      toast.success("Member added");
      setMemberDialog(false);
      setMemberForm({ userId: "", projectRole: "SITE_ENGINEER" });
    } catch (e: any) {
      const code = e?.data?.error;
      const map: Record<string, string> = {
        ALREADY_MEMBER: "Already a member.",
        USER_NOT_FOUND: "User not found.",
        USE_CONTRACTOR_ASSIGNMENT: "Contractors are assigned via the Assignments tab, not Members.",
      };
      toast.error(map[code] ?? code ?? "Failed");
    }
  };
  const saveAssignment = async () => {
    if (!assignmentForm.contractorId) return toast.error("Select a contractor");
    try {
      await createAssignment({
        projectId,
        contractorId: assignmentForm.contractorId,
        agreedCost: assignmentForm.agreedCost === "" ? undefined : Number(assignmentForm.agreedCost),
      }).unwrap();
      toast.success("Contractor assigned");
      setAssignmentDialog(false);
      setAssignmentForm({ contractorId: "", agreedCost: "" });
    } catch (e: any) {
      const code = e?.data?.error;
      const map: Record<string, string> = {
        ALREADY_ASSIGNED: "Contractor already assigned.",
        CONTRACTOR_INACTIVE: "That contractor is inactive.",
        CONTRACTOR_NOT_FOUND: "Contractor not found.",
      };
      toast.error(map[code] ?? code ?? "Failed");
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <Button variant="ghost" size="sm" >
        <Link href="/projects"><ArrowLeft className="h-4 w-4 mr-2" /></Link>
      </Button>

      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <Badge variant="outline" className={statusColor(project.status)}>
            {project.status.replace("_", " ")}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          {project.location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> {project.location}
            </span>
          )}
          {(project.startDate || project.expectedEndDate) && (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {project.startDate?.slice(0, 10) ?? "—"} → {project.expectedEndDate?.slice(0, 10) ?? "—"}
            </span>
          )}
          {project.budget && !isContractor && (
            <span className="flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5" /> ₹{(project.budget / 10_000_000).toFixed(2)}Cr
            </span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Milestones", value: `${approvedCount}/${milestones.length}`, icon: MilestoneIcon, color: "text-orange-600", bg: "bg-orange-500/10" },
          { label: "Phases", value: phases.length, icon: Layers, color: "text-purple-600", bg: "bg-purple-500/10" },
          { label: "Members", value: members.length, icon: Users, color: "text-blue-600", bg: "bg-blue-500/10" },
          { label: "Contractors", value: assignments.length, icon: Briefcase, color: "text-emerald-600", bg: "bg-emerald-500/10" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                  <Icon className={`h-4 w-4 ${s.color}`} />
                </div>
                <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="phases">
        <TabsList>
          <TabsTrigger value="phases">Phases &amp; Milestones</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">About this project</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>{project.description ?? "No description."}</p>
              <div>
                <span className="text-foreground font-medium">Manager: </span>
                {project.manager?.name ?? "Unassigned"}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Phases & Milestones ─────────────────────────────── */}
        <TabsContent value="phases" className="mt-4 space-y-4">
          {canManage && (
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={openCreatePhase}>
                <Plus className="h-4 w-4 mr-1.5" /> Add Phase
              </Button>
              <Button size="sm" onClick={() => openCreateMilestone()}>
                <Plus className="h-4 w-4 mr-1.5" /> Add Milestone
              </Button>
            </div>
          )}

          {phases.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <Layers className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-sm font-medium">No phases yet</p>
              </CardContent>
            </Card>
          )}

          {phases.map((phase) => {
            const ps = phaseStatusMeta[(phase.status as keyof typeof phaseStatusMeta) ?? "pending"] ?? phaseStatusMeta.pending;
            const PhaseIcon = ps.icon;
            const phaseMilestones = milestones.filter((m) => m.phaseId === phase.id);
            const phaseApproved = phaseMilestones.filter((m) => m.status === "approved").length;

            return (
              <Card key={phase.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center text-white text-sm font-bold">
                        {phase.sequence}
                      </div>
                      <div>
                        <CardTitle className="text-base">{phase.name}</CardTitle>
                        <CardDescription className="text-xs">
                          {phaseMilestones.length} milestones · {phaseApproved} approved
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={ps.color}>
                        <PhaseIcon className="h-3 w-3 mr-1" />
                        {ps.label}
                      </Badge>
                      {canManage && (
                        <DropdownMenu>
                          <DropdownMenuTrigger >
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditPhase(phase)}>
                              <Pencil className="h-3.5 w-3.5 mr-2" /> Edit phase
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openCreateMilestone(phase.id)}>
                              <Plus className="h-3.5 w-3.5 mr-2" /> Add milestone here
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600 focus:text-red-600"
                              onClick={() =>
                                setDeleting({ kind: "phase", id: phase.id, label: phase.name })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete phase
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {phaseMilestones.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-3">No milestones yet.</p>
                  )}
                  {phaseMilestones.map((ms) => {
                    const meta = milestoneStatusMeta[ms.status] ?? milestoneStatusMeta.pending;
                    const MsIcon = meta.icon;

                    // Determine if the current user can approve/reject (Admin) vs submit (Contractor)
                    const canApprove = canManage;
                    const canSubmit = isContractor && ['pending', 'in_progress', 'rejected'].includes(ms.status);

                    return (
                      <div
                        key={ms.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-lg border bg-muted/20 group"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <MsIcon className={cn("h-4 w-4 shrink-0", meta.color.split(" ")[1])} />
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">{ms.title}</div>
                            <div className="text-[11px] text-muted-foreground">
                              Due {ms.dueDate ? ms.dueDate.slice(0, 10) : "—"}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className={`text-[10px] ${meta.color}`}>
                            <MsIcon className="h-3 w-3 mr-1" />
                            {meta.label}
                          </Badge>

                          {/* ADMIN ACTIONS */}
                          {canApprove && (
                            <DropdownMenu>
                              <DropdownMenuTrigger>
                                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-60 group-hover:opacity-100">
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {ms.status === 'submitted' && (
                                  <>
                                    <DropdownMenuItem
                                      className="text-green-600 focus:text-green-600"
                                      onClick={async () => {
                                        try {
                                          await updateMilestone({ projectId, milestoneId: ms.id, status: 'approved' }).unwrap();
                                          toast.success("Milestone Approved");
                                        } catch (e: any) { toast.error("Failed to approve"); }
                                      }}
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5 mr-2" /> Approve
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="text-red-600 focus:text-red-600"
                                      onClick={async () => {
                                        try {
                                          await updateMilestone({ projectId, milestoneId: ms.id, status: 'rejected' }).unwrap();
                                          toast.success("Milestone Rejected");
                                        } catch (e: any) { toast.error("Failed to reject"); }
                                      }}
                                    >
                                      <XCircle className="h-3.5 w-3.5 mr-2" /> Reject
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                  </>
                                )}
                                <DropdownMenuItem onClick={() => openEditMilestone(ms)}>
                                  <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-red-600 focus:text-red-600"
                                  onClick={() => setDeleting({ kind: "milestone", id: ms.id, label: ms.title })}
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}

                          {/* CONTRACTOR ACTIONS */}
                          {canSubmit && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={async () => {
                                try {
                                  await updateMilestone({ projectId, milestoneId: ms.id, status: 'submitted' }).unwrap();
                                  toast.success("Submitted for approval!");
                                } catch (e: any) { toast.error("Failed to submit"); }
                              }}
                            >
                              Submit
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        {/* ── Members ─────────────────────────────────────────── */}
        <TabsContent value="members" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Project Members</CardTitle>
                {canManage && (
                  <Button size="sm" onClick={() => setMemberDialog(true)}>
                    <Plus className="h-4 w-4 mr-1.5" /> Add Member
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {members.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">No members yet.</p>
              )}
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{m.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {m.email} · {m.role.replace("_", " ")}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">{m.projectRole}</Badge>
                    {canManage && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-red-600"
                        onClick={() => setDeleting({ kind: "member", id: m.id, label: m.name })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Assignments ─────────────────────────────────────── */}
        <TabsContent value="assignments" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Contractor Assignments</CardTitle>
                {canManage && (
                  <Button size="sm" onClick={() => setAssignmentDialog(true)}>
                    <Plus className="h-4 w-4 mr-1.5" /> Assign Contractor
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {assignments.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">No contractors assigned yet.</p>
              )}
              {assignments.map((a) => {
                const agMeta = agreementStatusMeta[a.agreementStatus] ?? agreementStatusMeta.pending;
                return (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg border"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate flex items-center gap-2">
                        {a.contractorName}
                        <Badge variant="outline" className={`text-[10px] ${agMeta.color}`}>
                          {agMeta.label}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {a.contractorCompany && <span>{a.contractorCompany} · </span>}
                        Agreed cost: {a.agreedCost != null ? `₹${a.agreedCost.toLocaleString()}` : "—"} · Progress {a.progress}%
                      </div>
                    </div>
                    {canManage && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-red-600"
                        onClick={() =>
                          setDeleting({ kind: "assignment", id: a.id, label: a.contractorName })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Phase dialog ──────────────────────────────────────── */}
      <Dialog open={phaseDialog.open} onOpenChange={(v) => !v && setPhaseDialog({ open: false })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{phaseDialog.phase ? "Edit Phase" : "New Phase"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={phaseForm.name} onChange={(e) => setPhaseForm({ ...phaseForm, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={phaseForm.status}
                onChange={(e) => setPhaseForm({ ...phaseForm, status: e.target.value })}
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPhaseDialog({ open: false })}>Cancel</Button>
            <Button onClick={savePhase} disabled={isSavingPhase}>
              {isSavingPhase ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Milestone dialog ──────────────────────────────────── */}
      <Dialog open={msDialog.open} onOpenChange={(v) => !v && setMsDialog({ open: false })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{msDialog.milestone ? "Edit Milestone" : "New Milestone"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={msForm.title} onChange={(e) => setMsForm({ ...msForm, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Phase</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={msForm.phaseId}
                onChange={(e) => setMsForm({ ...msForm, phaseId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {phases.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Due date</Label>
              <Input type="date" value={msForm.dueDate} onChange={(e) => setMsForm({ ...msForm, dueDate: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMsDialog({ open: false })}>Cancel</Button>
            <Button onClick={saveMilestone}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Add member dialog ─────────────────────────────────── */}
      <Dialog open={memberDialog} onOpenChange={setMemberDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Member</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>User</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={memberForm.userId}
                onChange={(e) => setMemberForm({ ...memberForm, userId: e.target.value })}
              >
                <option value="">Select user</option>
                {(usersRes?.data ?? [])
                  .filter((u) => u.role !== "CONTRACTOR")
                  .map((u) => (
                    <option key={u.id} value={u.id}>{u.name} — {u.role.replace("_", " ")}</option>
                  ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Project role</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={memberForm.projectRole}
                onChange={(e) => setMemberForm({ ...memberForm, projectRole: e.target.value })}
              >
                <option value="PROJECT_MANAGER">Project manager</option>
                <option value="SITE_ENGINEER">Site engineer</option>
                <option value="SUPERVISOR">Supervisor</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMemberDialog(false)}>Cancel</Button>
            <Button onClick={saveMember}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Assign contractor dialog ──────────────────────────── */}
      <Dialog open={assignmentDialog} onOpenChange={setAssignmentDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Contractor</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Contractor</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={assignmentForm.contractorId}
                onChange={(e) => setAssignmentForm({ ...assignmentForm, contractorId: e.target.value })}
              >
                <option value="">Select contractor</option>
                {(contractorsRes?.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.company ? ` — ${c.company}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Agreed cost (₹)</Label>
              <Input
                type="number"
                min={0}
                value={assignmentForm.agreedCost}
                onChange={(e) =>
                  setAssignmentForm({
                    ...assignmentForm,
                    agreedCost: e.target.value === "" ? "" : Number(e.target.value),
                  })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignmentDialog(false)}>Cancel</Button>
            <Button onClick={saveAssignment}>Assign</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete confirm ────────────────────────────────────── */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete “{deleting?.label}”.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function statusColor(status: string) {
  switch (status) {
    case "active": return "border-green-500/40 text-green-600";
    case "on_hold": return "border-amber-500/40 text-amber-600";
    case "completed": return "border-blue-500/40 text-blue-600";
    default: return "";
  }
}