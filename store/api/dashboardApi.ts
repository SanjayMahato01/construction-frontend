// store/api/dashboardApi.ts
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

// ─── Types ──────────────────────────────────────────────────────────
export interface DashboardNotification {
  id: string;
  type: string;
  title: string;
  read: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeSites: number;
  contractors: number;
  pendingTasks: number;
  delayedMilestones: number;
  materialRequests: number;
  invoicesPending: number;
  approvalsPending: number;
  unreadNotifications: number;
  estimatedBudget: number;
  actualExpenses: number;
  overallProgress: number;
  utilization: number;
}

export interface DashboardResponse {
  stats: DashboardStats;
  charts: {
    budgetChartData: { name: string; estimated: number; actual: number }[];
    taskStatusData: { name: string; value: number; color: string }[];
  };
  projects: { id: string; name: string; status: string; progress: number }[];
  recentNotifications: DashboardNotification[];
  role: string;
  scope: "organization" | "assigned";
}

// ─── API slice ──────────────────────────────────────────────────────
export const dashboardApi = createApi({
  reducerPath: "dashboardApi",
  baseQuery,
  tagTypes: ["Dashboard"],

  endpoints: (builder) => ({
    // ─────────────────────────────────────────────────────────────
    // GET — role/org-scoped dashboard snapshot
    // `keepUnusedDataFor: 0` drops the cache entry immediately on
    // unmount, so navigating back never shows stale numbers.
    // ─────────────────────────────────────────────────────────────
    getDashboard: builder.query<DashboardResponse, void>({
      query: () => ({ url: `/dashboard`, method: "GET" }),
      providesTags: ["Dashboard"],
      keepUnusedDataFor: 0,
    }),
  }),
});

// ─── Exports ────────────────────────────────────────────────────────
export const { useGetDashboardQuery } = dashboardApi;