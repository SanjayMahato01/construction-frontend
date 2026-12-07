import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

export type ProjectStatus = "active" | "on_hold" | "completed";

export interface ProjectManager {
  id: string;
  name: string;
  email: string;
}

export interface Project {
  id: string;
  name: string;
  location?: string;
  description?: string;
  budget?: number;
  startDate?: string;
  expectedEndDate?: string;
  status: ProjectStatus;
  manager?: ProjectManager;
  counts?: {
    phases: number;
    milestones: number;
    tasks: number;
    members: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Phase {
  id: string;
  projectId: string;
  name: string;
  sequence: number;
  status: string;
  milestones?: Milestone[];
  _count?: { milestones: number };
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  phaseId?: string;
  title: string;
  dueDate?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ListProjectsResponse {
  data: Project[];
  pagination: Pagination;
}

export interface ListProjectsParams {
  search?: string;
  status?: ProjectStatus;
  page?: number;
  limit?: number;
  sortBy?: "name" | "createdAt" | "budget" | "startDate";
  sortOrder?: "asc" | "desc";
}

export interface CreateProjectRequest {
  name: string;
  location?: string;
  description?: string;
  budget?: number;
  startDate?: string;
  expectedEndDate?: string;
  status?: ProjectStatus;
  managerId?: string;
}

export interface UpdateProjectRequest extends Partial<CreateProjectRequest> {
  projectId: string;
}

export const projectApi = createApi({
  reducerPath: "projectApi",
  baseQuery,
  tagTypes: ["Project", "Phase", "Milestone"],
  endpoints: (builder) => ({
    // ── Projects ──────────────────────────────────────────────────
    listProjects: builder.query<ListProjectsResponse, ListProjectsParams | void>({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.status) sp.set("status", params.status);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        if (params?.sortBy) sp.set("sortBy", params.sortBy);
        if (params?.sortOrder) sp.set("sortOrder", params.sortOrder);
        const qs = sp.toString();
        return { url: `/projects${qs ? `?${qs}` : ""}` };
      },
      providesTags: (r) =>
        r
          ? [
              ...r.data.map((p) => ({ type: "Project" as const, id: p.id })),
              { type: "Project", id: "LIST" },
            ]
          : [{ type: "Project", id: "LIST" }],
    }),

    getProject: builder.query<
      { project: Project & { phases: Phase[]; members: any[] } },
      string
    >({
      query: (projectId) => ({ url: `/projects/${projectId}` }),
      providesTags: (_r, _e, projectId) => [
        { type: "Project", id: projectId },
        { type: "Phase", id: `LIST-${projectId}` },
        { type: "Milestone", id: `LIST-${projectId}` },
      ],
    }),

    createProject: builder.mutation<{ project: Project }, CreateProjectRequest>({
      query: (body) => ({ url: "/projects", method: "POST", body }),
      invalidatesTags: [{ type: "Project", id: "LIST" }],
    }),

    updateProject: builder.mutation<{ project: Project }, UpdateProjectRequest>({
      query: ({ projectId, ...body }) => ({
        url: `/projects/${projectId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        { type: "Project", id: projectId },
        { type: "Project", id: "LIST" },
      ],
    }),

    deleteProject: builder.mutation<{ success: boolean }, string>({
      query: (projectId) => ({
        url: `/projects/${projectId}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Project", id: "LIST" }],
    }),

    // ── Phases ──────────────────────────────────────────────────
    listPhases: builder.query<{ data: Phase[] }, string>({
      query: (projectId) => ({ url: `/projects/${projectId}/phases` }),
      providesTags: (_r, _e, projectId) => [
        { type: "Phase", id: `LIST-${projectId}` },
      ],
    }),

    createPhase: builder.mutation<
      { phase: Phase },
      { projectId: string; name: string; sequence?: number; status?: string }
    >({
      query: ({ projectId, ...body }) => ({
        url: `/projects/${projectId}/phases`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        { type: "Phase", id: `LIST-${projectId}` },
        { type: "Project", id: projectId },
      ],
    }),

    updatePhase: builder.mutation<
      { phase: Phase },
      { phaseId: string; name?: string; sequence?: number; status?: string; projectId: string }
    >({
      query: ({ phaseId, projectId: _pid, ...body }) => ({
        url: `/projects/phases/${phaseId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        { type: "Phase", id: `LIST-${projectId}` },
        { type: "Project", id: projectId },
      ],
    }),

    deletePhase: builder.mutation<
      { success: boolean },
      { phaseId: string; projectId: string }
    >({
      query: ({ phaseId }) => ({
        url: `/projects/phases/${phaseId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        { type: "Phase", id: `LIST-${projectId}` },
        { type: "Project", id: projectId },
      ],
    }),

    // ── Milestones ──────────────────────────────────────────────
    listMilestones: builder.query<{ data: Milestone[] }, string>({
      query: (projectId) => ({ url: `/projects/${projectId}/milestones` }),
      providesTags: (_r, _e, projectId) => [
        { type: "Milestone", id: `LIST-${projectId}` },
      ],
    }),

    createMilestone: builder.mutation<
      { milestone: Milestone },
      {
        projectId: string;
        title: string;
        phaseId?: string;
        dueDate?: string;
        status?: string;
      }
    >({
      query: ({ projectId, ...body }) => ({
        url: `/projects/${projectId}/milestones`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        { type: "Milestone", id: `LIST-${projectId}` },
        { type: "Project", id: projectId },
      ],
    }),

    updateMilestone: builder.mutation<
      { milestone: Milestone },
      {
        milestoneId: string;
        projectId: string;
        title?: string;
        phaseId?: string | null;
        dueDate?: string | null;
        status?: string;
      }
    >({
      query: ({ milestoneId, projectId: _pid, ...body }) => ({
        url: `/projects/milestones/${milestoneId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        { type: "Milestone", id: `LIST-${projectId}` },
        { type: "Project", id: projectId },
      ],
    }),

    deleteMilestone: builder.mutation<
      { success: boolean },
      { milestoneId: string; projectId: string }
    >({
      query: ({ milestoneId }) => ({
        url: `/projects/milestones/${milestoneId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        { type: "Milestone", id: `LIST-${projectId}` },
        { type: "Project", id: projectId },
      ],
    }),
  }),
});

export const {
  useListProjectsQuery,
  useGetProjectQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useListPhasesQuery,
  useCreatePhaseMutation,
  useUpdatePhaseMutation,
  useDeletePhaseMutation,
  useListMilestonesQuery,
  useCreateMilestoneMutation,
  useUpdateMilestoneMutation,
  useDeleteMilestoneMutation,
} = projectApi;