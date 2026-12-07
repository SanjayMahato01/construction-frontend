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
  useUpdateTaskMutation,
  type TaskRecord,
  type TaskPriority,
} from "@/store/api/taskApi";
import { useListUsersQuery } from "@/store/api/userApi";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

export function EditTaskDialog({
  open,
  onOpenChange,
  projectId,
  task,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  task: TaskRecord | null;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState<string>("");
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const [updateTask, { isLoading }] = useUpdateTaskMutation();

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
    if (open && task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setPriority(task.priority);
      setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : "");
      setAssigneeIds(task.assigneeIds ?? []);
      setSearch("");
    }
  }, [open, task]);

  const toggleAssignee = (id: string) => {
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const submit = async () => {
    if (!task) return;
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error("Title is required");
      return;
    }
    try {
      await updateTask({
        taskId: task.id,
        projectId,
        data: {
          title: trimmed,
          description: description.trim() || null,
          priority,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          assigneeIds,
        },
      }).unwrap();
      toast.success("Task updated");
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to update task");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          "w-[calc(100vw-1rem)] max-w-2xl p-0 gap-0",
          "max-h-[90vh] sm:max-h-[85vh]",
          "flex flex-col overflow-hidden",
        ].join(" ")}
      >
        <DialogHeader className="px-4 pt-4 sm:px-6 sm:pt-6 pb-2 sm:pb-3 border-b">
          <DialogTitle>Edit Task</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Update the task details or reassign to different users.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-title">Title *</Label>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-priority">Priority</Label>
                <select
                  id="edit-priority"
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
                <Label htmlFor="edit-due">Due date</Label>
                <Input
                  id="edit-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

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
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}