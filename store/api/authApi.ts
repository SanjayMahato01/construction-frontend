import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";
import {
  setCredentials,
  clearCredentials,
  type AuthUser,
} from "../slices/authSlice";

interface LoginRequest {
  email: string;
  password: string;
}

interface AuthResponse {
  user: AuthUser;
}

interface MeResponse {
  user: AuthUser;
  impersonatedBy: string | null;
}

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery,
  tagTypes: ["Auth"],
  endpoints: (builder) => ({
    // POST /auth/login
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials({ user: data.user }));
        } catch {
          /* error surfaced by the hook */
        }
      },
      invalidatesTags: ["Auth"],
    }),

    // POST /auth/logout
    logout: builder.mutation<{ success: boolean }, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          // Always clear local state, even if the request fails
          dispatch(clearCredentials());
        }
      },
      invalidatesTags: ["Auth"],
    }),

    // GET /auth/me
    me: builder.query<MeResponse, void>({
      query: () => ({
        url: "/auth/me",
        method: "GET",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            setCredentials({
              user: data.user,
              impersonatedBy: data.impersonatedBy,
            })
          );
        } catch {
          dispatch(clearCredentials());
        }
      },
      providesTags: ["Auth"],
    }),

    // POST /auth/impersonate/:userId
    impersonate: builder.mutation<AuthResponse, string>({
      query: (userId) => ({
        url: `/auth/impersonate/${userId}`,
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          // `me` is the source of truth for impersonatedBy; refetch to sync
          dispatch(setCredentials({ user: data.user }));
        } catch {
          /* handled by hook */
        }
      },
      invalidatesTags: ["Auth"],
    }),

    // POST /auth/impersonate/stop
    stopImpersonate: builder.mutation<AuthResponse, void>({
      query: () => ({
        url: "/auth/impersonate/stop",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials({ user: data.user, impersonatedBy: null }));
        } catch {
          /* handled by hook */
        }
      },
      invalidatesTags: ["Auth"],
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useMeQuery,
  useLazyMeQuery,
  useImpersonateMutation,
  useStopImpersonateMutation,
} = authApi;