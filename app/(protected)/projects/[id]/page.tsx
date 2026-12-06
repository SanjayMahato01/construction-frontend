"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import {
  projects, phases as seedPhases, milestones as seedMilestones,
  Phase, Milestone,
} from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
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
  Plus, Milestone as MilestoneIcon, Layers, Circle, Send, AlertTriangle,
  MoreVertical, Pencil, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const phaseStatusMeta = {
  completed:   { label: "Completed",   color: "bg-green-500/10 text-green-600 border-green-500/30", icon: CheckCircle2 },
  in_progress: { label: "In progress", color: "bg-blue-500/10 text-blue-600 border-blue-500/30",   icon: Clock },
  pending:     { label: "Pending",     color: "bg-slate-500/10 text-slate-600 border-slate-500/30", icon: Circle },
} as const;

const milestoneStatusMeta = {
  approved:    { label: "Approved",    color: "bg-green-500/10 text-green-600 border-green-500/30", icon: CheckCircle2 },
  submitted:   { label: "Submitted",   color: "bg-amber-500/10 text-amber-600 border-amber-500/30", icon: Send },
  in_progress: { label: "In progress", color: "bg-blue-500/10 text-blue-600 border-blue-500/30",     icon: Clock },
  pending:     { label: "Pending",     color: "bg-slate-500/10 text-slate-600 border-slate-500/30",  icon: Circle },
  rejected:    { label: "Rejected",    color: "bg-red-500/10 text-red-600 border-red-500/30",        icon: XCircle },
} as const;

type PhaseFormState = { id?: string; name: string; status: Phase["status"] };
type MilestoneFormState = {
  id?: string; title: string; description: string;
  phaseId: string; dueDate: string;
};

export default function ProjectDetailPage() {
  const params = useParams();
  const projectId = params.id as string;

  const project = projects.find((p) => p.id === projectId);

  const [phases, setPhases] = useState<Phase[]>(seedPhases.filter((p) => p.projectId === projectId));
  const [milestones, setMilestones] = useState<Milestone[]>(seedMilestones.filter((m) => m.projectId === projectId));

  const [phaseDialogOpen, setPhaseDialogOpen] = useState(false);
  const [phaseForm, setPhaseForm] = useState<PhaseFormState>({ name: "", status: "pending" });

  const [msDialogOpen, setMsDialogOpen] = useState(false);
  const [msForm, setMsForm] = useState<MilestoneFormState>({ title: "", description: "", phaseId: "", dueDate: "" });

  const [deleting, setDeleting] = useState<
    | { kind: "phase"; item: Phase }
    | { kind: "milestone"; item: Milestone }
    | null
  >(null);

  const [reviewing, setReviewing] = useState<Milestone | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");

  if (!project) {
    return (
      <div className="max-w-md mx-auto mt-24 text-center">
        <AlertTriangle className="h-12 w-12 mx-auto text-amber-500 mb-3" />
        <h2 className="text-xl font-semibold">Project not found</h2>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/projects">Back to Projects</Link>
        </Button>
      </div>
    );
  }

  const budgetUsed = Math.round((project.spent / project.budget) * 100);
  const approvedCount = milestones.filter((m) => m.status === "approved").length;
  const totalMilestones = milestones.length;

  // ================= PHASE ACTIONS =================

  const openCreatePhase = () => {
    setPhaseForm({ name: "", status: "pending" });
    setPhaseDialogOpen(true);
  };

  const openEditPhase = (p: Phase) => {
    setPhaseForm({ id: p.id, name: p.name, status: p.status });
    setPhaseDialogOpen(true);
  };

  const savePhase = () => {
    if (!phaseForm.name.trim()) { toast.error("Phase name is required"); return; }
    const now = new Date().toISOString().slice(0, 10);

    if (phaseForm.id) {
      setPhases((prev) =>
        prev.map((p) =>
          p.id === phaseForm.id
            ? { ...p, name: phaseForm.name.trim(), status: phaseForm.status, updatedAt: now }
            : p
        )
      );
      toast.success("Phase updated");
    } else {
      const newPhase: Phase = {
        id: `ph${Date.now()}`,
        organizationId: project.organizationId,
        projectId: project.id,
        name: phaseForm.name.trim(),
        sequence: phases.length + 1,
        status: phaseForm.status,
        createdAt: now,
      };
      setPhases((prev) => [...prev, newPhase]);
      toast.success("Phase created");
    }
    setPhaseDialogOpen(false);
  };

  const requestDeletePhase = (p: Phase) => {
    const linked = milestones.filter((m) => m.phaseId === p.id);
    if (linked.length > 0) {
      toast.error(
        `Cannot delete "${p.name}" — it has ${linked.length} milestone(s). Delete or move them first.`
      );
      return;
    }
    setDeleting({ kind: "phase", item: p });
  };

  const confirmDeletePhase = () => {
    if (deleting?.kind !== "phase") return;
    setPhases((prev) => {
      const remaining = prev.filter((p) => p.id !== deleting.item.id);
      return remaining.map((p, i) => ({ ...p, sequence: i + 1 }));
    });
    toast.success(`Phase "${deleting.item.name}" deleted`);
    setDeleting(null);
  };

  // ================= MILESTONE ACTIONS =================

  const openCreateMilestone = (presetPhaseId?: string) => {
    setMsForm({
      title: "",
      description: "",
      phaseId: presetPhaseId ?? phases[0]?.id ?? "",
      dueDate: "",
    });
    setMsDialogOpen(true);
  };

  const openEditMilestone = (m: Milestone) => {
    setMsForm({
      id: m.id,
      title: m.title,
      description: m.description ?? "",
      phaseId: m.phaseId ?? "",
      dueDate: m.dueDate,
    });
    setMsDialogOpen(true);
  };

  const saveMilestone = () => {
    if (!msForm.title.trim() || !msForm.phaseId || !msForm.dueDate) {
      toast.error("Title, phase and due date are required");
      return;
    }
    const now = new Date().toISOString().slice(0, 10);

    if (msForm.id) {
      setMilestones((prev) =>
        prev.map((m) =>
          m.id === msForm.id
            ? {
                ...m,
                title: msForm.title.trim(),
                description: msForm.description.trim() || undefined,
                phaseId: msForm.phaseId,
                dueDate: msForm.dueDate,
                updatedAt: now,
              }
            : m
        )
      );
      toast.success("Milestone updated");
    } else {
      const newMs: Milestone = {
        id: `m${Date.now()}`,
        organizationId: project.organizationId,
        projectId: project.id,
        phaseId: msForm.phaseId,
        title: msForm.title.trim(),
        description: msForm.description.trim() || undefined,
        dueDate: msForm.dueDate,
        status: "pending",
        createdAt: now,
      };
      setMilestones((prev) => [...prev, newMs]);
      toast.success("Milestone created");
    }
    setMsDialogOpen(false);
  };

  const requestDeleteMilestone = (m: Milestone) => {
    setDeleting({ kind: "milestone", item: m });
  };

  const confirmDeleteMilestone = () => {
    if (deleting?.kind !== "milestone") return;
    setMilestones((prev) => prev.filter((m) => m.id !== deleting.item.id));
    toast.success(`Milestone "${deleting.item.title}" deleted`);
    setDeleting(null);
  };

  const submitMilestone = (id: string) => {
    setMilestones((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, status: "submitted", submittedBy: "Demo User", submittedAt: new Date().toISOString().slice(0, 10) }
          : m
      )
    );
    toast.success("Milestone submitted for approval");
  };

  const reviewMilestone = () => {
    if (!reviewing) return;
    const target = reviewAction === "approve" ? "approved" : "rejected";
    setMilestones((prev) =>
      prev.map((m) =>
        m.id === reviewing.id
          ? {
              ...m,
              status: target,
              approvedBy: "Demo Manager",
              approvedAt: new Date().toISOString().slice(0, 10),
              reviewerComment: reviewComment || undefined,
            }
          : m
      )
    );
    toast.success(`Milestone ${target}`);
    setReviewing(null);
    setReviewComment("");
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/projects"><ArrowLeft className="h-4 w-4 mr-2" /> Back to Projects</Link>
      </Button>

      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <Badge variant="outline" className={
            project.status === "active" ? "border-green-500/40 text-green-600" : "border-red-500/40 text-red-600"
          }>{project.status}</Badge>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {project.location}</span>
          <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {project.startDate} → {project.endDate}</span>
          <span className="flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5" /> ₹{(project.budget / 10000000).toFixed(2)}Cr</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Progress",    value: `${project.progress}%`,                icon: Layers,        color: "text-blue-600",    bg: "bg-blue-500/10" },
          { label: "Budget used", value: `${budgetUsed}%`,                      icon: DollarSign,    color: budgetUsed > 90 ? "text-red-600" : "text-emerald-600", bg: budgetUsed > 90 ? "bg-red-500/10" : "bg-emerald-500/10" },
          { label: "Milestones",  value: `${approvedCount}/${totalMilestones}`, icon: MilestoneIcon, color: "text-orange-600",  bg: "bg-orange-500/10" },
          { label: "Phases",      value: phases.length,                         icon: Layers,        color: "text-purple-600",  bg: "bg-purple-500/10" },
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
          <TabsTrigger value="phases">Phases & Milestones</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Project Description</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {project.name} is a {project.status} construction project located in {project.location}.
              </p>
              <div className="space-y-1">
                <div className="flex justify-between text-xs"><span className="text-muted-foreground">Overall progress</span><span className="font-medium">{project.progress}%</span></div>
                <Progress value={project.progress} className="h-2" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs"><span className="text-muted-foreground">Budget utilized</span><span className="font-medium">{budgetUsed}%</span></div>
                <Progress value={budgetUsed} className="h-2 [&>div]:bg-orange-500" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="phases" className="mt-4 space-y-4">
          {/* Action bar — always visible for demo */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={openCreatePhase}>
              <Plus className="h-4 w-4 mr-1.5" /> Add Phase
            </Button>
            <Button size="sm" onClick={() => openCreateMilestone()}>
              <Plus className="h-4 w-4 mr-1.5" /> Add Milestone
            </Button>
          </div>

          {/* Phases */}
          <div className="space-y-3">
            {phases.length === 0 && (
              <Card>
                <CardContent className="p-8 text-center">
                  <Layers className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <p className="text-sm font-medium">No phases yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Click “Add Phase” to create the first one.</p>
                </CardContent>
              </Card>
            )}

            {phases.map((phase) => {
              const ps = phaseStatusMeta[phase.status];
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
                          <PhaseIcon className="h-3 w-3 mr-1" />{ps.label}
                        </Badge>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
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
                              onClick={() => requestDeletePhase(phase)}
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete phase
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-2">
                    {phaseMilestones.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-3">
                        No milestones yet. Use “Add milestone here” above.
                      </p>
                    )}

                    {phaseMilestones.map((ms) => {
                      const msMeta = milestoneStatusMeta[ms.status];
                      const MsIcon = msMeta.icon;

                      return (
                        <div
                          key={ms.id}
                          className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-lg border bg-muted/20 group"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <MsIcon className={cn("h-4 w-4 shrink-0", msMeta.color.split(" ")[1])} />
                            <div className="min-w-0">
                              <div className="text-sm font-medium truncate">{ms.title}</div>
                              {ms.description && (
                                <div className="text-[11px] text-muted-foreground truncate">{ms.description}</div>
                              )}
                              <div className="text-[11px] text-muted-foreground">
                                Due {ms.dueDate}
                                {ms.submittedBy && ` · submitted by ${ms.submittedBy}`}
                                {ms.approvedBy && ` · approved by ${ms.approvedBy}`}
                              </div>
                              {ms.reviewerComment && (
                                <div className="text-[11px] text-muted-foreground italic mt-0.5">“{ms.reviewerComment}”</div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant="outline" className={`text-[10px] ${msMeta.color}`}>
                              <MsIcon className="h-3 w-3 mr-1" />{msMeta.label}
                            </Badge>

                            {(ms.status === "pending" || ms.status === "in_progress") && (
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => submitMilestone(ms.id)}>
                                <Send className="h-3 w-3 mr-1" />Submit
                              </Button>
                            )}

                            {ms.status === "submitted" && (
                              <Button
                                size="sm"
                                className="h-7 text-xs bg-gradient-to-r from-blue-600 to-blue-500"
                                onClick={() => { setReviewing(ms); setReviewAction("approve"); }}
                              >
                                Review
                              </Button>
                            )}

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-60 group-hover:opacity-100">
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openEditMilestone(ms)}>
                                  <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-red-600 focus:text-red-600"
                                  onClick={() => requestDeleteMilestone(ms)}
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* PHASE DIALOG */}
      <Dialog open={phaseDialogOpen} onOpenChange={setPhaseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{phaseForm.id ? "Edit Phase" : "New Phase"}</DialogTitle>
            <DialogDescription>
              {phaseForm.id ? "Update the phase details below." : "Add a new phase to this project."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Phase name</Label>
              <Input
                value={phaseForm.name}
                onChange={(e) => setPhaseForm({ ...phaseForm, name: e.target.value })}
                placeholder="e.g. Structural Frame"
              />
            </div>
            <div>
              <Label>Status</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={phaseForm.status}
                onChange={(e) => setPhaseForm({ ...phaseForm, status: e.target.value as Phase["status"] })}
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPhaseDialogOpen(false)}>Cancel</Button>
            <Button onClick={savePhase}>{phaseForm.id ? "Save changes" : "Create phase"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MILESTONE DIALOG */}
      <Dialog open={msDialogOpen} onOpenChange={setMsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{msForm.id ? "Edit Milestone" : "New Milestone"}</DialogTitle>
            <DialogDescription>
              {msForm.id ? "Update milestone details." : "Add a milestone tied to a phase."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Title</Label>
              <Input
                value={msForm.title}
                onChange={(e) => setMsForm({ ...msForm, title: e.target.value })}
                placeholder="e.g. Foundation slab poured"
              />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea
                value={msForm.description}
                onChange={(e) => setMsForm({ ...msForm, description: e.target.value })}
                placeholder="Add any details..."
                rows={2}
              />
            </div>
            <div>
              <Label>Phase</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={msForm.phaseId}
                onChange={(e) => setMsForm({ ...msForm, phaseId: e.target.value })}
              >
                <option value="">Select phase</option>
                {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <Label>Due date</Label>
              <Input
                type="date"
                value={msForm.dueDate}
                onChange={(e) => setMsForm({ ...msForm, dueDate: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMsDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveMilestone}>{msForm.id ? "Save changes" : "Create milestone"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRM */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting?.kind === "phase" ? "phase" : "milestone"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.kind === "phase" &&
                `This will permanently delete the phase "${deleting.item.name}".`}
              {deleting?.kind === "milestone" &&
                `This will permanently delete the milestone "${deleting.item.title}". This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (deleting?.kind === "phase") confirmDeletePhase();
                else if (deleting?.kind === "milestone") confirmDeleteMilestone();
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* REVIEW DIALOG */}
      <Dialog open={!!reviewing} onOpenChange={(o) => !o && setReviewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Milestone</DialogTitle>
            <DialogDescription>{reviewing?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Decision</Label>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                <button type="button" onClick={() => setReviewAction("approve")}
                  className={cn("p-2 rounded-lg border-2 text-sm font-medium flex items-center justify-center gap-1.5",
                    reviewAction === "approve" ? "border-green-500 bg-green-500/10 text-green-600" : "border-border")}>
                  <CheckCircle2 className="h-4 w-4" /> Approve
                </button>
                <button type="button" onClick={() => setReviewAction("reject")}
                  className={cn("p-2 rounded-lg border-2 text-sm font-medium flex items-center justify-center gap-1.5",
                    reviewAction === "reject" ? "border-red-500 bg-red-500/10 text-red-600" : "border-border")}>
                  <XCircle className="h-4 w-4" /> Reject
                </button>
              </div>
            </div>
            <div>
              <Label>Comment (optional)</Label>
              <Textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(null)}>Cancel</Button>
            <Button onClick={reviewMilestone}
              className={reviewAction === "approve" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}>
              {reviewAction === "approve" ? "Approve Milestone" : "Reject Milestone"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}