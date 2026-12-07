// store/api/taskApi.ts
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

// ─── Types ──────────────────────────────────────────────────────────
export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface TaskRecord {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeIds: string[];
  assignee: string;          // display name of first assignee
  assigneeId: string | null; // first assignee id
  createdAt: string;
  updatedAt: string;
}

export interface TaskListResponse {
  data: TaskRecord[];
}

export interface UpdateTaskStatusResponse {
  task: TaskRecord;
  changed: boolean;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeIds?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeIds?: string[];
}

// ─── API slice ──────────────────────────────────────────────────────
export const taskApi = createApi({
  reducerPath: "taskApi",
  baseQuery,                       // ← shared base query (auth headers, error handling, etc.)
  tagTypes: ["Task", "MyTasks", "AssignedTaskIds"],

  endpoints: (builder) => ({
    // ─────────────────────────────────────────────────────────────
    // LIST PROJECT TASKS (board)
    // userId is part of the arg → per-user cache entry.
    // Server filters by role; client trusts the server.
    // ─────────────────────────────────────────────────────────────
    listProjectTasks: builder.query<
      TaskListResponse,
      { projectId: string; userId: string; status?: TaskStatus; search?: string }
    >({
      query: ({ projectId, status, search }) => {
        const sp = new URLSearchParams();
        if (status) sp.set("status", status);
        if (search) sp.set("search", search);
        const qs = sp.toString();
        return {
          url: `/projects/${projectId}/tasks${qs ? `?${qs}` : ""}`,
          method: "GET",
        };
      },
      providesTags: (result, _err, arg) => {
        const listTag = {
          type: "Task" as const,
          id: `LIST-${arg.projectId}-${arg.userId}`,
        };
        const rowTags = (result?.data ?? []).map((t) => ({
          type: "Task" as const,
          id: t.id,
        }));
        return [listTag, ...rowTags];
      },
    }),

    // ─────────────────────────────────────────────────────────────
    // LIST MY TASKS (across projects, role-scoped)
    // userId in arg → per-user cache key (server ignores it).
    // ─────────────────────────────────────────────────────────────
    listMyTasks: builder.query<
      TaskListResponse,
      { userId: string; status?: TaskStatus } | undefined
    >({
      query: (arg) => {
        const sp = new URLSearchParams();
        if (arg?.status) sp.set("status", arg.status);
        const qs = sp.toString();
        return {
          url: `/tasks/my${qs ? `?${qs}` : ""}`,
          method: "GET",
        };
      },
      providesTags: (result) => [
        "MyTasks",
        ...(result?.data ?? []).map((t) => ({
          type: "Task" as const,
          id: t.id,
        })),
      ],
    }),

    // ─────────────────────────────────────────────────────────────
    // GET MY ASSIGNED TASK IDS (contractor helper)
    // Returns [] for non-contractors server-side.
    // ─────────────────────────────────────────────────────────────
    getMyAssignedTaskIds: builder.query<{ data: string[] }, void>({
      query: () => ({ url: "/tasks/my/assigned-ids", method: "GET" }),
      providesTags: ["AssignedTaskIds"],
    }),

    // ─────────────────────────────────────────────────────────────
    // GET SINGLE TASK
    // ─────────────────────────────────────────────────────────────
    getTask: builder.query<TaskRecord, { taskId: string }>({
      query: ({ taskId }) => ({ url: `/tasks/${taskId}`, method: "GET" }),
      providesTags: (_r, _e, arg) => [{ type: "Task", id: arg.taskId }],
    }),

    // ─────────────────────────────────────────────────────────────
    // CREATE TASK (admin / PM only — server enforces)
    // ─────────────────────────────────────────────────────────────
    createTask: builder.mutation<
      TaskRecord,
      { projectId: string; data: CreateTaskInput }
    >({
      query: ({ projectId, data }) => ({
        url: `/tasks/project/${projectId}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_r, _e, arg) => [
        { type: "Task", id: `LIST-${arg.projectId}-*` },
        "MyTasks",
        "AssignedTaskIds",
      ],
    }),

    // ─────────────────────────────────────────────────────────────
    // UPDATE TASK (title/desc/priority/dueDate/assignees)
    // ─────────────────────────────────────────────────────────────
    updateTask: builder.mutation<
      TaskRecord,
      { taskId: string; projectId: string; data: UpdateTaskInput }
    >({
      query: ({ taskId, data }) => ({
        url: `/tasks/${taskId}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (_r, _e, arg) => [
        { type: "Task", id: arg.taskId },
        { type: "Task", id: `LIST-${arg.projectId}-*` },
        "MyTasks",
        "AssignedTaskIds",
      ],
    }),

    // ─────────────────────────────────────────────────────────────
    // UPDATE TASK STATUS (drag/drop) — optimistic
    // ─────────────────────────────────────────────────────────────
    updateTaskStatus: builder.mutation<
      UpdateTaskStatusResponse,
      { taskId: string; status: TaskStatus; projectId: string }
    >({
      query: ({ taskId, status }) => ({
        url: `/tasks/${taskId}/status`,
        method: "PATCH",
        body: { status },
      }),

      async onQueryStarted(arg, { dispatch, queryFulfilled, getState }) {
        const { taskId, status, projectId } = arg;

        const patches: { undo: () => void }[] = [];

    
        const state: any = getState();
        const queries = state.taskApi?.queries ?? {};

        // Patch every cached board for this project, regardless of userId
        for (const key of Object.keys(queries)) {
          const q = queries[key];
          if (q?.endpointName !== "listProjectTasks" || !q?.data) continue;
          const argData = q.originalArgs as
            | { projectId: string; userId: string }
            | undefined;
          if (argData?.projectId !== projectId) continue;

          const patchResult = dispatch(
            taskApi.util.updateQueryData(
              "listProjectTasks",
              q.originalArgs,
              (draft) => {
                const t = draft.data.find((x) => x.id === taskId);
                if (t) t.status = status;
              }
            )
          );
          patches.push(patchResult);
        }

        // Patch My Tasks cache if present
        const myPatches: { undo: () => void }[] = [];
        for (const key of Object.keys(queries)) {
          const q = queries[key];
          if (q?.endpointName !== "listMyTasks" || !q?.data) continue;
          const p = dispatch(
            taskApi.util.updateQueryData(
              "listMyTasks",
              q.originalArgs,
              (draft) => {
                const t = draft.data.find((x) => x.id === taskId);
                if (t) t.status = status;
              }
            )
          );
          myPatches.push(p);
        }

        try {
          const { data } = await queryFulfilled;
          // Replace optimistic row with authoritative row
          for (const key of Object.keys(queries)) {
            const q = queries[key];
            if (q?.endpointName !== "listProjectTasks" || !q?.data) continue;
            const argData = q.originalArgs as
              | { projectId: string; userId: string }
              | undefined;
            if (argData?.projectId !== projectId) continue;
            dispatch(
              taskApi.util.updateQueryData(
                "listProjectTasks",
                q.originalArgs,
                (draft) => {
                  const idx = draft.data.findIndex((x) => x.id === taskId);
                  if (idx !== -1) draft.data[idx] = data.task;
                }
              )
            );
          }
        } catch {
          for (const p of patches) p.undo();
          for (const p of myPatches) p.undo();
        }
      },

      invalidatesTags: (_r, _e, arg) => [
        { type: "Task", id: arg.taskId },
        "MyTasks",
        "AssignedTaskIds",
      ],
    }),

    // ─────────────────────────────────────────────────────────────
    // DELETE TASK (admin / PM only — server enforces)
    // ─────────────────────────────────────────────────────────────
    deleteTask: builder.mutation<
      { ok: boolean },
      { taskId: string; projectId: string }
    >({
      query: ({ taskId }) => ({
        url: `/tasks/${taskId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, arg) => [
        { type: "Task", id: arg.taskId },
        { type: "Task", id: `LIST-${arg.projectId}-*` },
        "MyTasks",
        "AssignedTaskIds",
      ],
    }),
  }),
});

// ─── Exports ────────────────────────────────────────────────────────
export const {
  useListProjectTasksQuery,
  useListMyTasksQuery,
  useGetMyAssignedTaskIdsQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
  useDeleteTaskMutation,
} = taskApi;