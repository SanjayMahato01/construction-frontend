"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragCancelEvent,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  MeasuringStrategy,
  PointerSensor,
  useDroppable,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Calendar, GripVertical, Lock, Plus, Pencil, Filter } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import type { Role } from "@/lib/permissions";
import {
  useListMyTasksQuery,
  useUpdateTaskStatusMutation,
  useGetMyAssignedTaskIdsQuery,
  type TaskRecord,
  type TaskStatus,
} from "@/store/api/taskApi";

import { CreateTaskDialog } from "./create-task-dialog";
import { EditTaskDialog } from "./edit-task-dialog";

const Role = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ORG_ADMIN: "ORG_ADMIN",
  PROJECT_MANAGER: "PROJECT_MANAGER",
  SITE_ENGINEER: "SITE_ENGINEER",
  CONTRACTOR: "CONTRACTOR",
} as const satisfies Record<string, Role>;

const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: "todo", label: "To Do", color: "bg-slate-500" },
  { id: "in_progress", label: "In Progress", color: "bg-blue-500" },
  { id: "review", label: "Review", color: "bg-amber-500" },
  { id: "done", label: "Done", color: "bg-green-500" },
];

const priorityColor: Record<string, string> = {
  high: "bg-red-500/10 text-red-600 border-red-500/30",
  medium: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  low: "bg-slate-500/10 text-slate-600 border-slate-500/30",
};

function canManage(role: Role) {
  return (
    role === Role.SUPER_ADMIN ||
    role === Role.ORG_ADMIN ||
    role === Role.PROJECT_MANAGER
  );
}

function canDragTask(
  role: Role,
  userId: string,
  task: TaskRecord,
  contractorTaskIds: Set<string>
): boolean {
  if (canManage(role)) return true;
  if (role === Role.SITE_ENGINEER) {
    return task.assigneeIds?.includes(userId) ?? false;
  }
  if (role === Role.CONTRACTOR) {
    if (task.assigneeIds?.includes(userId)) return true;
    if (contractorTaskIds.has(task.id)) return true;
    return false;
  }
  return false;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDue(due: string | null) {
  if (!due) return "—";
  try {
    return new Date(due).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

// ─── Presentational card (no hooks) — safe in DragOverlay ───────────
function TaskCardView({
  task,
  showGrip,
  onEdit,
}: {
  task: TaskRecord;
  showGrip: boolean;
  onEdit?: () => void;
}) {
  return (
    <Card
      className={[
        "border-l-4 border-l-blue-500 select-none",
        showGrip
          ? "cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow duration-150"
          : "",
      ].join(" ")}
    >
      <CardContent className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            {showGrip ? (
              <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
            ) : (
              <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
            )}
            <span className="text-sm font-medium leading-tight truncate">
              {task.title}
            </span>
          </div>
          {onEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              aria-label="Edit task"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={`text-[10px] ${priorityColor[task.priority] ?? ""}`}
          >
            {task.priority}
          </Badge>
          <Badge variant="secondary" className="h-5 text-[10px]">
            {COLUMNS.find((c) => c.id === task.status)?.label ?? task.status}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="h-3 w-3" /> {formatDue(task.dueDate)}
          </div>
          <Avatar className="h-6 w-6" title={task.assignee}>
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-[9px] text-white">
              {initials(task.assignee || "?")}
            </AvatarFallback>
          </Avatar>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Draggable card — smooth transform + opacity transition ─────────
function DraggableTaskCard({
  task,
  draggable,
  isDragging,
  onEdit,
}: {
  task: TaskRecord;
  draggable: boolean;
  isDragging?: boolean;
  onEdit?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: task.id,
    disabled: !draggable,
  });

  const style = transform
    ? {
      transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      transition: "none",
    }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        "transition-opacity duration-100",
        isDragging ? "opacity-40" : "opacity-100",
      ].join(" ")}
    >
      {draggable ? (
        <button
          {...listeners}
          {...attributes}
          type="button"
          className="w-full touch-none text-left"
        >
          <TaskCardView task={task} showGrip onEdit={onEdit} />
        </button>
      ) : (
        <TaskCardView task={task} showGrip={false} onEdit={onEdit} />
      )}
    </div>
  );
}

// ─── Column ─────────────────────────────────────────────────────────
function Column({
  id,
  label,
  color,
  tasks,
  activeId,
  isTaskDraggable,
  canCreate,
  onCreate,
  onEdit,
}: {
  id: string;
  label: string;
  color: string;
  tasks: TaskRecord[];
  activeId: string | null;
  isTaskDraggable: (t: TaskRecord) => boolean;
  canCreate: boolean;
  onCreate: () => void;
  onEdit: (t: TaskRecord) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={[
        "rounded-xl border bg-muted/40 p-3 transition-colors duration-150",
        isOver ? "border-blue-500/60 bg-blue-500/5 ring-1 ring-blue-500/20" : "",
      ].join(" ")}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
          <h3 className="text-sm font-semibold">{label}</h3>
          <Badge variant="secondary" className="h-5 text-[10px]">
            {tasks.length}
          </Badge>
        </div>
        {canCreate && (
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onCreate}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      <div className="min-h-[100px] space-y-2">
        {tasks.length === 0 ? (
          <p className="py-6 text-center text-[11px] text-muted-foreground">
            No tasks
          </p>
        ) : (
          tasks.map((t) => (
            <DraggableTaskCard
              key={t.id}
              task={t}
              isDragging={activeId === t.id}
              draggable={isTaskDraggable(t)}
              onEdit={canCreate ? () => onEdit(t) : undefined}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────
export default function TasksBoardPage() {
  const user = useAppSelector(selectCurrentUser);

  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");

  const { data, isLoading, isFetching, isError, refetch } = useListMyTasksQuery(
    {
      userId: user?.id ?? "",
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    },
    { skip: !user, refetchOnMountOrArgChange: true }
  );

  const { data: assignedRes } = useGetMyAssignedTaskIdsQuery(undefined, {
    skip: !user || user.role !== Role.CONTRACTOR,
    refetchOnMountOrArgChange: true,
  });
  const contractorTaskIds = useMemo(
    () => new Set(assignedRes?.data ?? []),
    [assignedRes]
  );

  const [updateStatus] = useUpdateTaskStatusMutation();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState<TaskStatus>("todo");
  const [createProjectId, setCreateProjectId] = useState<string>("");
  const [editTask, setEditTask] = useState<TaskRecord | null>(null);

  // Smoother dragging: small distance threshold + always measure droppables
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    })
  );

  const allTasks: TaskRecord[] = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data as unknown as TaskRecord[];
    return (data as { data?: TaskRecord[] }).data ?? [];
  }, [data]);

  const projects = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of allTasks) {
      if (!map.has(t.projectId)) map.set(t.projectId, t.projectId);
    }
    return Array.from(map.keys());
  }, [allTasks]);

  const visibleTasks = useMemo(() => {
    if (projectFilter === "all") return allTasks;
    return allTasks.filter((t) => t.projectId === projectFilter);
  }, [allTasks, projectFilter]);

  const grouped = useMemo(() => {
    const g: Record<TaskStatus, TaskRecord[]> = {
      todo: [],
      in_progress: [],
      review: [],
      done: [],
    };
    for (const t of visibleTasks) {
      if (g[t.status]) g[t.status].push(t);
    }
    return g;
  }, [visibleTasks]);

  const isManager = !!user && canManage(user.role);
  const isTaskDraggable = (t: TaskRecord) =>
    !!user && canDragTask(user.role, user.id, t, contractorTaskIds);

  const activeTask = visibleTasks.find((t) => t.id === activeId);

  const handleDragStart = (e: DragStartEvent) =>
    setActiveId(e.active.id as string);

  const handleDragCancel = (_e: DragCancelEvent) => setActiveId(null);

  const handleDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    setActiveId(null);
    if (!over) return;
    const taskId = active.id as string;
    const newStatus = over.id as TaskStatus;
    const task = allTasks.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;
    if (!isTaskDraggable(task)) {
      toast.error("You can't move this task");
      return;
    }
    try {
      const res = await updateStatus({
        taskId,
        status: newStatus,
        projectId: task.projectId,
      }).unwrap();
      toast.success(
        `"${res.task.title}" moved to ${COLUMNS.find((c) => c.id === newStatus)?.label
        }`,
        { description: "Assignee(s) have been notified." }
      );
    } catch (err: any) {
      toast.error(err?.data?.error ?? "Failed to update task");
    }
  };

  if (!user)
    return <div className="p-6 text-sm text-muted-foreground">Loading session…</div>;
  if (isLoading)
    return <div className="p-6 text-sm text-muted-foreground">Loading tasks…</div>;
  if (isError)
    return (
      <div className="space-y-3 p-6">
        <p className="text-sm text-red-600">Failed to load tasks.</p>
        <Button size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );

  let description = "";
  if (user.role === Role.SITE_ENGINEER)
    description = "Your assigned tasks. Drag to update status.";
  else if (user.role === Role.CONTRACTOR)
    description = "Your assigned tasks. Drag to update status.";
  else if (user.role === Role.PROJECT_MANAGER)
    description = "All tasks across your projects. Create, assign, and drag to update.";
  else description = "All tasks in your organization. Create, assign, and drag to update.";

  const openCreate = (status: TaskStatus, projectId?: string) => {
    const pid =
      projectId ??
      (projectFilter !== "all" ? projectFilter : projects[0] ?? "");
    if (!pid) {
      toast.error("No project found. Create a project first.");
      return;
    }
    setCreateStatus(status);
    setCreateProjectId(pid);
    setCreateOpen(true);
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
          {isFetching && (
            <p className="text-[11px] text-muted-foreground">Refreshing…</p>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:justify-end">
          {/* Project filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 shrink-0 text-muted-foreground" />
            <Select
              value={projectFilter}
              onValueChange={(v) => setProjectFilter(v ?? "all")}
            >
              <SelectTrigger className="h-9 w-40 sm:w-44">
                <SelectValue placeholder="All projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p} value={p}>
                    Project {p.slice(-6)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status filter */}
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as TaskStatus | "all")}
          >
            <SelectTrigger className="h-9 w-36 sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="review">Review</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>

          {/* New Task button — same height as selects */}
          {isManager && (
            <Button onClick={() => openCreate("todo")} className="h-9 gap-1.5 px-3">
              <Plus className="h-4 w-4" />
              New Task
            </Button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {visibleTasks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {user.role === Role.SITE_ENGINEER || user.role === Role.CONTRACTOR
              ? "No tasks assigned to you yet."
              : "No tasks yet. Click 'New Task' or + on a column to create one."}
          </CardContent>
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          measuring={{
            droppable: { strategy: MeasuringStrategy.Always },
          }}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((c) => (
              <Column
                key={c.id}
                id={c.id}
                label={c.label}
                color={c.color}
                tasks={grouped[c.id]}
                activeId={activeId}
                isTaskDraggable={isTaskDraggable}
                canCreate={isManager}
                onCreate={() => openCreate(c.id)}
                onEdit={(t) => setEditTask(t)}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={null}>
            {activeTask ? (
              <div className="w-[280px] cursor-grabbing rotate-2 shadow-2xl">
                <TaskCardView task={activeTask} showGrip />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {isManager && (
        <>
          <CreateTaskDialog
            open={createOpen}
            onOpenChange={setCreateOpen}
            projectId={createProjectId}
            defaultStatus={createStatus}
          />
          <EditTaskDialog
            open={!!editTask}
            onOpenChange={(open) => !open && setEditTask(null)}
            projectId={editTask?.projectId ?? ""}
            task={editTask}
          />
        </>
      )}
    </div>
  );
}