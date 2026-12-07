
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import {
  useCreateProjectMutation,
  useUpdateProjectMutation,
  type Project,
  type ProjectStatus,
} from "@/store/api/projectApi";
import { useListUsersQuery } from "@/store/api/userApi";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  project?: Project | null;
}

export function ProjectModal({
  open,
  onClose,
  onCreated,
  project,
}: Props) {
  const isEditing = !!project;

  const [createProject, { isLoading: isCreating }] =
    useCreateProjectMutation();

  const [updateProject, { isLoading: isUpdating }] =
    useUpdateProjectMutation();

  const isLoading = isCreating || isUpdating;

  const { data: usersRes } = useListUsersQuery(
    { role: "PROJECT_MANAGER", limit: 100 },
    { skip: !open }
  );

  const managers = usersRes?.data ?? [];

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState<number | "">("");
  const [startDate, setStartDate] = useState("");
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("active");
  const [managerId, setManagerId] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Populate fields when editing, reset when creating
  useEffect(() => {
    if (!open) return;

    if (project) {
      setName(project.name ?? "");
      setLocation(project.location ?? "");
      setDescription(project.description ?? "");
      setBudget(project.budget ?? "");
      setStartDate(project.startDate?.slice(0, 10) ?? "");
      setExpectedEndDate(project.expectedEndDate?.slice(0, 10) ?? "");
      setStatus(project.status ?? "active");
      setManagerId(project.manager?.id ?? "");
    } else {
      setName("");
      setLocation("");
      setDescription("");
      setBudget("");
      setStartDate("");
      setExpectedEndDate("");
      setStatus("active");
      setManagerId("");
    }

    setError(null);
  }, [open, project]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }

    const payload = {
      name: name.trim(),
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      budget: budget === "" ? undefined : Number(budget),
      startDate: startDate || undefined,
      expectedEndDate: expectedEndDate || undefined,
      status,
      managerId: managerId || undefined,
    };

    const toastId = toast.loading(
      isEditing ? "Updating project..." : "Creating project..."
    );

    try {
      if (isEditing && project) {
        await updateProject({
          projectId: project.id,
          ...payload,
        }).unwrap();

        toast.success("Project updated successfully.", {
          id: toastId,
        });
      } else {
        await createProject(payload).unwrap();

        toast.success("Project created successfully.", {
          id: toastId,
        });
      }

      onCreated?.();
      onClose();
    } catch (err: any) {
      const msg = err?.data?.error ?? "Something went wrong.";

      toast.error(isEditing ? "Update failed" : "Creation failed", {
        id: toastId,
        description: msg,
      });

      setError(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {isEditing ? "Edit Project" : "New Project"}
            </DialogTitle>

            <DialogDescription>
              {isEditing
                ? "Update your project information."
                : "Create a project for your organization."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-4">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Riverside Tower"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Mumbai"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Budget (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  value={budget}
                  onChange={(e) =>
                    setBudget(
                      e.target.value === ""
                        ? ""
                        : Number(e.target.value)
                    )
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    setStatus(v as ProjectStatus)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="on_hold">On hold</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Expected end</Label>
                <Input
                  type="date"
                  value={expectedEndDate}
                  onChange={(e) =>
                    setExpectedEndDate(e.target.value)
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Project manager</Label>

              <Select
                value={managerId}
                onValueChange={setManagerId as any}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>

                <SelectContent>
                  {managers.map((manager) => (
                    <SelectItem
                      key={manager.id}
                      value={manager.id}
                    >
                      {manager.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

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
              {isLoading && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}

              {isEditing ? "Update Project" : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
