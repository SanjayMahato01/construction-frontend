 "use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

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
import { Checkbox } from "@/components/ui/checkbox";

import {
  useCreateTaskMutation,
  type TaskStatus,
  type TaskPriority,
} from "@/store/api/taskApi";
import { useListUsersQuery } from "@/store/api/userApi";

const STATUSES: { id: TaskStatus; label: string }[] = [
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
];

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

export function CreateTaskDialog({
  open,
  onOpenChange,
  projectId,
  defaultStatus = "todo",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  defaultStatus?: TaskStatus;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState<string>("");
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const [createTask, { isLoading }] = useCreateTaskMutation();

  const { data: usersRes, isLoading: usersLoading } = useListUsersQuery(
    { limit: 100, status: "active" },
    { skip: !open }
  );
  const users = usersRes?.data ?? [];

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [users, search]);

  useEffect(() => {
    if (open) {
      setStatus(defaultStatus);
      setTitle("");
      setDescription("");
      setPriority("medium");
      setDueDate("");
      setAssigneeIds([]);
      setSearch("");
    }
  }, [open, defaultStatus]);

  const toggleAssignee = (id: string) => {
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const submit = async () => {
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error("Title is required");
      return;
    }
    try {
      await createTask({
        projectId,
        data: {
          title: trimmed,
          description: description.trim() || undefined,
          status,
          priority,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          assigneeIds,
        },
      }).unwrap();
      toast.success("Task created", {
        description: assigneeIds.length
          ? `${assigneeIds.length} assignee(s) notified.`
          : undefined,
      });
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to create task");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          // Responsive: full-screen-ish on mobile, capped on desktop
          "w-[calc(100vw-1rem)] max-w-2xl p-0 gap-0",
          "max-h-[90vh] sm:max-h-[85vh]",
          "flex flex-col overflow-hidden",
        ].join(" ")}
      >
        {/* Sticky header */}
        <DialogHeader className="px-4 pt-4 sm:px-6 sm:pt-6 pb-2 sm:pb-3 border-b">
          <DialogTitle>Create Task</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Fill in the details and assign to one or more users.
          </DialogDescription>
        </DialogHeader>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="task-title">Title *</Label>
              <Input
                id="task-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Pour concrete for slab A"
                autoFocus
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="task-desc">Description</Label>
              <Textarea
                id="task-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional details…"
                rows={3}
              />
            </div>

            {/* Stacked on mobile, 3-col on sm+ */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="task-status">Status</Label>
                <select
                  id="task-status"
                  className="h-9 rounded-md border bg-background px-2 text-sm"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                >
                  {STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="task-priority">Priority</Label>
                <select
                  id="task-priority"
                  className="h-9 rounded-md border bg-background px-2 text-sm"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="task-due">Due date</Label>
                <Input
                  id="task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            {/* Assignees */}
            <div className="grid gap-2">
              <Label>Assignees</Label>
              <Input
                placeholder="Search by name or email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="max-h-48 overflow-auto rounded-md border p-2">
                {usersLoading ? (
                  <div className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading users…
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <p className="p-2 text-sm text-muted-foreground">
                    No users found.
                  </p>
                ) : (
                  filteredUsers.map((u) => (
                    <label
                      key={u.id}
                      className="flex cursor-pointer items-center gap-2 rounded p-2 hover:bg-muted/50"
                    >
                      <Checkbox
                        checked={assigneeIds.includes(u.id)}
                        onCheckedChange={() => toggleAssignee(u.id)}
                      />
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block truncate">{u.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {u.email}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {u.role}
                      </span>
                    </label>
                  ))
                )}
              </div>
              {assigneeIds.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {assigneeIds.length} selected
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Sticky footer */}
        <DialogFooter className="border-t px-4 py-3 sm:px-6 sm:py-4 gap-2 flex-row sm:flex-row">
          <Button
            variant="outline"
            className="flex-1 sm:flex-none"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={isLoading}
            className="flex-1 sm:flex-none"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}