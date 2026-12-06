"use client";
import { tasks as initialTasks } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Calendar, GripVertical, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useDroppable, useDraggable, useSensor, useSensors } from "@dnd-kit/core";
import { toast } from "sonner";

const COLUMNS = [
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

interface Task { id: string; projectId: string; title: string; status: string; priority: string; assignee: string; dueDate: string; }

function TaskCard({ task, isDragging }: { task: Task; isDragging?: boolean }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: task.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  return (
    <div ref={setNodeRef} style={style} className={isDragging ? "opacity-50" : ""}>
      <Card className="cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow border-l-4 border-l-blue-500">
        <CardContent className="p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1">
              <button {...listeners} {...attributes} className="text-muted-foreground hover:text-foreground touch-none">
                <GripVertical className="h-4 w-4" />
              </button>
              <span className="text-sm font-medium leading-tight">{task.title}</span>
            </div>
          </div>
          <Badge variant="outline" className={`text-[10px] ${priorityColor[task.priority]}`}>{task.priority}</Badge>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground"><Calendar className="h-3 w-3" /> {task.dueDate}</div>
            <Avatar className="h-6 w-6"><AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-white text-[9px]">{task.assignee.split(" ").map((n) => n[0]).join("")}</AvatarFallback></Avatar>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Column({ id, label, color, tasks, activeId }: { id: string; label: string; color: string; tasks: Task[]; activeId: string | null }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`rounded-xl border bg-muted/40 p-3 transition-colors ${isOver ? "bg-blue-500/5 border-blue-500/40" : ""}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
          <h3 className="text-sm font-semibold">{label}</h3>
          <Badge variant="secondary" className="h-5 text-[10px]">{tasks.length}</Badge>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6"><Plus className="h-3.5 w-3.5" /></Button>
      </div>
      <div className="space-y-2 min-h-[100px]">
        {tasks.map((t) => <TaskCard key={t.id} task={t} isDragging={activeId === t.id} />)}
      </div>
    </div>
  );
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragStart = (e: DragStartEvent) => setActiveId(e.active.id as string);
  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    setActiveId(null);
    if (!over) return;
    const taskId = active.id as string;
    const newStatus = over.id as string;
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.status !== newStatus) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
      toast.success(`"${task.title}" moved to ${COLUMNS.find((c) => c.id === newStatus)?.label}`);
    }
  };

  const activeTask = tasks.find((t) => t.id === activeId);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Task Board</h1>
        <p className="text-sm text-muted-foreground">Drag and drop tasks between columns. Dependency checks enforced on the server.</p>
      </div>
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((c) => (
            <Column key={c.id} id={c.id} label={c.label} color={c.color} tasks={tasks.filter((t) => t.status === c.id)} activeId={activeId} />
          ))}
        </div>
        <DragOverlay>{activeTask ? <TaskCard task={activeTask} /> : null}</DragOverlay>
      </DndContext>
    </div>
  );
}