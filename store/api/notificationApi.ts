// store/api/notificationApi.ts
import { baseApi } from "./baseApi";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  read: boolean;
  readAt: string | null;
  resourceType: string | null;
  resourceId: string | null;
  href: string | null;
  createdAt: string;
};

export type NotificationsResponse = {
  data: NotificationItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    unread: number;
    read: number;
    all: number;
  };
};


export type NotificationsQueryArgs = {
  tab?: "all" | "unread" | "read";
  page?: number;
  limit?: number;
};

export const notificationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<NotificationsResponse, NotificationsQueryArgs>({
      query: ({ tab = "all", page = 1, limit = 10 } = {}) => ({
        url: "/notifications",
        params: { tab, page, limit },
      }),
      providesTags: ["Notifications"] as any,
    }),
    markNotificationRead: builder.mutation<{ success: true }, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: "PATCH" }),
      invalidatesTags: ["Notifications"] as any,
    }),
    markAllNotificationsRead: builder.mutation<{ success: true; count: number }, void>({
      query: () => ({ url: "/notifications/read-all", method: "PATCH" }),
      invalidatesTags: ["Notifications"] as any,
    }),
    markAllNotificationsUnread: builder.mutation<{ success: true; count: number }, void>({
      query: () => ({ url: "/notifications/unread-all", method: "PATCH" }),
      invalidatesTags: ["Notifications"] as any,
    }),
  }),
});



export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useMarkAllNotificationsUnreadMutation,
} = notificationApi;