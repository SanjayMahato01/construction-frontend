// store/api/activityApi.ts
import { baseApi } from "./baseApi"; // wherever your baseApi lives

export type ActivityLogItem = {
  id: string;
  action: string;
  actorId: string;
  actorName: string;
  actorAvatar: string;
  resourceId: string;
  resourceLabel: string;
  resourceType: string;
  group: string;
  metadata: Record<string, any> | null;
  createdAt: string;
  organizationId: string;
};

export type ActivityActor = {
  id: string;
  name: string;
  avatar: string;
};

export type ActivityLogsResponse = {
  data: ActivityLogItem[];
  actors: ActivityActor[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ActivityLogsQueryArgs = {
  q?: string;
  group?: string;
  actorId?: string;
  page?: number;
  limit?: number;
};

export const activityApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getActivityLogs: builder.query<ActivityLogsResponse, ActivityLogsQueryArgs>({
      query: ({ q, group, actorId, page = 1, limit = 20 } = {}) => ({
        url: "/activity",
        params: {
          ...(q ? { q } : {}),
          ...(group && group !== "all" ? { group } : {}),
          ...(actorId && actorId !== "all" ? { actorId } : {}),
          page,
          limit,
        },
      }),
    }),
  }),
});

export const { useGetActivityLogsQuery } = activityApi;