import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  total: number;
  available: number;
  reserved: number;
  consumed: number;
  lowStock: boolean;
}

export interface MaterialRequest {
  id: string;
  itemId: string;
  itemName: string;
  unit: string;
  quantity: number;
  status: "pending" | "approved" | "rejected";
  projectId: string;
  projectName: string;
  requestedBy: string;
  requestedByName: string;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface ListResponse<T> {
  data: T[];
  pagination: Pagination;
}

export const inventoryApi = createApi({
  reducerPath: "inventoryApi",
  baseQuery,
  tagTypes: ["Inventory", "MaterialRequest"],
  endpoints: (builder) => ({
    listInventory: builder.query<
      ListResponse<InventoryItem>,
      { search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return { url: `/inventory${qs ? `?${qs}` : ""}` };
      },
      providesTags: (r) =>
        r
          ? [
            ...r.data.map((i) => ({ type: "Inventory" as const, id: i.id })),
            { type: "Inventory", id: "LIST" },
          ]
          : [{ type: "Inventory", id: "LIST" }],
    }),

    // 👇 NEW — create inventory item
    createInventoryItem: builder.mutation<
      { item: InventoryItem },
      { name: string; unit: string; totalQuantity: number }
    >({
      query: (body) => ({
        url: "/inventory",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Inventory", id: "LIST" }],
    }),

    updateInventoryItem: builder.mutation<
      { item: InventoryItem },
      { itemId: string; name?: string; unit?: string; totalQuantity?: number }
    >({
      query: ({ itemId, ...body }) => ({
        url: `/inventory/${itemId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { itemId }) => [
        { type: "Inventory", id: itemId },
        { type: "Inventory", id: "LIST" },
      ],
    }),

    // Add to InventoryItem no change. Extend listMaterialRequests args:
    listMaterialRequests: builder.query<
      ListResponse<MaterialRequest>,
      {
        status?: "pending" | "approved" | "rejected";
        projectId?: string;
        search?: string;
        page?: number;
        limit?: number;
      } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.status) sp.set("status", params.status);
        if (params?.projectId) sp.set("projectId", params.projectId);
        if (params?.search) sp.set("search", params.search);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return { url: `/inventory/requests${qs ? `?${qs}` : ""}` };
      },
      providesTags: [{ type: "MaterialRequest", id: "LIST" }],
    }),

    createMaterialRequest: builder.mutation<
      MaterialRequest,
      { itemId: string; projectId: string; requestedQuantity: number }
    >({
      query: (body) => ({
        url: "/inventory/requests",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "MaterialRequest", id: "LIST" }],
    }),

    reviewMaterialRequest: builder.mutation<
      { id: string; status: string },
      { requestId: string; action: "approve" | "reject" }
    >({
      query: ({ requestId, action }) => ({
        url: `/inventory/requests/${requestId}/review`,
        method: "PATCH",
        body: { action },
      }),
      invalidatesTags: [
        { type: "MaterialRequest", id: "LIST" },
        { type: "Inventory", id: "LIST" },
      ],
    }),

    getMaterialRequestFormData: builder.query<
      {
        items: Array<{ id: string; name: string; unit: string; available: number }>;
        projects: Array<{ id: string; name: string }>;
      },
      void
    >({
      query: () => ({ url: "/inventory/form-data" }),
    }),
  }),
});

export const {
  useListInventoryQuery,
  useCreateInventoryItemMutation,      // 👈 NEW export
  useUpdateInventoryItemMutation,
  useListMaterialRequestsQuery,
  useCreateMaterialRequestMutation,
  useReviewMaterialRequestMutation,
  useGetMaterialRequestFormDataQuery,  // 👈 exported (was missing)
} = inventoryApi;