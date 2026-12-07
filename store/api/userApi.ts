import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

export type Role =
  | "SUPER_ADMIN"
  | "ORG_ADMIN"
  | "PROJECT_MANAGER"
  | "SITE_ENGINEER"
  | "CONTRACTOR";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: string;
  createdAt: string;
}



export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ListUsersResponse {
  data: UserRecord[];
  pagination: Pagination;
  meta: {
    creatableRoles: Role[];
    visibleRoles: Role[];
  };
}

export interface ListUsersParams {
  search?: string;
  role?: Role;
  status?: "active" | "inactive" | "all";   // 👈 new
  page?: number;
  limit?: number;
  sortBy?: "name" | "email" | "createdAt" | "role";
  sortOrder?: "asc" | "desc";
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface GetUserResponse {
  user: UserRecord;
}

export interface UpdateUserRequest {
  userId: string;
  name?: string;
  role?: Role;
  status?: "active" | "inactive";
}
export const userApi = createApi({
  reducerPath: "userApi",
  baseQuery,
  tagTypes: ["User"],
  endpoints: (builder) => ({
    listUsers: builder.query<ListUsersResponse, ListUsersParams | void>({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.role) sp.set("role", params.role);
        if (params?.status) sp.set("status", params.status);   // 👈 new
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        if (params?.sortBy) sp.set("sortBy", params.sortBy);
        if (params?.sortOrder) sp.set("sortOrder", params.sortOrder);
        const qs = sp.toString();
        return { url: `/users${qs ? `?${qs}` : ""}` };
      },
      providesTags: (result) =>
        result
          ? [
            ...result.data.map((u) => ({ type: "User" as const, id: u.id })),
            { type: "User" as const, id: "LIST" },
          ]
          : [{ type: "User" as const, id: "LIST" }],
    }),

    createUser: builder.mutation<{ user: UserRecord }, CreateUserRequest>({
      query: (body) => ({ url: "/users", method: "POST", body }),
      invalidatesTags: [{ type: "User", id: "LIST" }],
    }),

    updateUserRole: builder.mutation<
      { user: UserRecord },
      { userId: string; role: Role }
    >({
      query: ({ userId, role }) => ({
        url: `/users/${userId}/role`,
        method: "PATCH",
        body: { role },
      }),
      invalidatesTags: (_r, _e, { userId }) => [
        { type: "User", id: userId },
        { type: "User", id: "LIST" },
      ],
    }),
    getUser: builder.query<GetUserResponse, string>({
      query: (userId) => ({ url: `/users/${userId}` }),
      providesTags: (_r, _e, userId) => [{ type: "User", id: userId }],
    }),

    updateUser: builder.mutation<{ user: UserRecord }, UpdateUserRequest>({
      query: ({ userId, ...body }) => ({
        url: `/users/${userId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { userId }) => [
        { type: "User", id: userId },
        { type: "User", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useListUsersQuery,
  useCreateUserMutation,
  useGetUserQuery,
  useUpdateUserMutation,
  useUpdateUserRoleMutation
} = userApi;