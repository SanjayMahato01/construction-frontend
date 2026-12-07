import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

// ─── Types ───────────────────────────────────────────────────────────
export interface OrganizationListItem {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  userCount: number;
  projectCount: number;
}

export interface OrganizationDetail {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  counts: {
    users: number;
    projects: number;
    contractors: number;
    inventoryItems: number;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ListOrganizationsResponse {
  data: OrganizationListItem[];
  pagination: Pagination;
}

export interface ListOrganizationsParams {
  search?: string;
  page?: number;
  limit?: number;
  status?: "active" | "inactive";
  sortBy?: "name" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

export interface CreateOrganizationRequest {
  name: string;
  adminEmail?: string;
  adminName?: string;
  adminPassword?: string;
}

export interface UpdateOrganizationRequest {
  organizationId: string;
  name?: string;
}

export interface OrganizationResponse {
  organization: OrganizationDetail;
}

export interface DeleteOrganizationResponse {
  success: boolean;
}

export interface OrganizationUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

export interface ListOrganizationUsersResponse {
  data: OrganizationUser[];
  pagination: Pagination;
}
// ─── API ─────────────────────────────────────────────────────────────
export const organizationApi = createApi({
  reducerPath: "organizationApi",
  baseQuery,
  tagTypes: ["Organization", "OrganizationList"],
  endpoints: (builder) => ({
    // GET /superadmin/organizations?search=&page=&limit=...
    listOrganizations: builder.query<
      ListOrganizationsResponse,
      ListOrganizationsParams | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();

        if (params?.search) searchParams.set("search", params.search);
        if (params?.page) searchParams.set("page", String(params.page));
        if (params?.limit) searchParams.set("limit", String(params.limit));
        if (params?.status) searchParams.set("status", params.status);
        if (params?.sortBy) searchParams.set("sortBy", params.sortBy);
        if (params?.sortOrder) searchParams.set("sortOrder", params.sortOrder);

        const qs = searchParams.toString();
        return {
          url: `/superadmin/organizations${qs ? `?${qs}` : ""}`,
          method: "GET",
        };
      },
      providesTags: (result) =>
        result
          ? [
            ...result.data.map((org) => ({
              type: "Organization" as const,
              id: org.id,
            })),
            { type: "OrganizationList" as const, id: "LIST" },
          ]
          : [{ type: "OrganizationList" as const, id: "LIST" }],
    }),

    // GET /superadmin/organizations/:organizationId
    getOrganization: builder.query<OrganizationResponse, string>({
      query: (organizationId) => ({
        url: `/superadmin/organizations/${organizationId}`,
        method: "GET",
      }),
      providesTags: (_result, _err, organizationId) => [
        { type: "Organization" as const, id: organizationId },
      ],
    }),

    // POST /superadmin/organizations
    createOrganization: builder.mutation<
      OrganizationResponse,
      CreateOrganizationRequest
    >({
      query: (body) => ({
        url: "/superadmin/organizations",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "OrganizationList", id: "LIST" }],
    }),

    // PATCH /superadmin/organizations/:organizationId
    updateOrganization: builder.mutation<
      OrganizationResponse,
      UpdateOrganizationRequest
    >({
      query: ({ organizationId, ...body }) => ({
        url: `/superadmin/organizations/${organizationId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _err, { organizationId }) => [
        { type: "Organization" as const, id: organizationId },
        { type: "OrganizationList", id: "LIST" },
      ],
    }),

    // DELETE /superadmin/organizations/:organizationId
    deleteOrganization: builder.mutation<DeleteOrganizationResponse, string>({
      query: (organizationId) => ({
        url: `/superadmin/organizations/${organizationId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _err, organizationId) => [
        { type: "Organization" as const, id: organizationId },
        { type: "OrganizationList", id: "LIST" },
      ],
    }),

    listOrganizationUsers: builder.query<
      ListOrganizationUsersResponse,
      { organizationId: string; search?: string; page?: number; limit?: number }
    >({
      query: ({ organizationId, ...params }) => {
        const sp = new URLSearchParams();
        if (params.search) sp.set("search", params.search);
        if (params.page) sp.set("page", String(params.page));
        if (params.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return {
          url: `/superadmin/organizations/users/${organizationId}${qs ? `?${qs}` : ""}`,
        };
      },
      providesTags: (_r, _e, { organizationId }) => [
        { type: "Organization", id: `users-${organizationId}` },
      ],
    }),
  }),
});

export const {
  useListOrganizationsQuery,
  useLazyListOrganizationsQuery,
  useGetOrganizationQuery,
  useLazyGetOrganizationQuery,
  useCreateOrganizationMutation,
  useUpdateOrganizationMutation,
  useDeleteOrganizationMutation,
  useListOrganizationUsersQuery,
  useLazyListOrganizationUsersQuery,
} = organizationApi;