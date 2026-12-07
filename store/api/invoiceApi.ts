// store/api/invoiceApi.ts
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

// ─── Types ──────────────────────────────────────────────────────────
export type InvoiceStatus = "pending" | "approved" | "rejected" | "paid";

export interface InvoiceRecord {
  id: string;
  organizationId: string;
  contractorId: string;
  contractorName: string;
  contractorCompany: string | null;
  projectId: string;
  projectName: string;
  amount: number;
  documentId: string | null;
  status: InvoiceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceListResponse {
  data: InvoiceRecord[];
}

export interface ContractorOption {
  id: string;
  name: string;
  company: string | null;
  contact: string | null;
}

export interface ContractorListResponse {
  data: ContractorOption[];
}

export interface CreateInvoiceInput {
  projectId: string;
  amount: number;
  documentId?: string | null;
  contractorId?: string;
}

export interface UpdateInvoiceInput {
  amount?: number;
  documentId?: string | null;
}

export interface UpdateInvoiceStatusResponse {
  invoice: InvoiceRecord;
  changed: boolean;
}

export interface InvoiceListArgs {
  userId: string;
  status?: InvoiceStatus;
  projectId?: string;
  search?: string;
}

// ─── Helpers ────────────────────────────────────────────────────────
/**
 * Decide if a freshly-created invoice should be inserted into a given
 * cached list, based on that list's args. Mirrors the server's
 * filtering so we don't push a row into a filtered list that excludes it.
 */
function matchesListArgs(
  args: InvoiceListArgs | undefined,
  inv: InvoiceRecord
): boolean {
  if (!args) return false;
  if (args.status && inv.status !== args.status) return false;
  if (args.projectId && inv.projectId !== args.projectId) return false;
  if (args.search) {
    const q = args.search.trim().toLowerCase();
    if (q) {
      const hay = [
        inv.id,
        inv.status,
        inv.contractorName,
        inv.contractorCompany ?? "",
        inv.projectName,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
  }
  return true;
}

// ─── API slice ──────────────────────────────────────────────────────
export const invoiceApi = createApi({
  reducerPath: "invoiceApi",
  baseQuery,
  tagTypes: ["Invoice", "InvoiceContractors"],

  endpoints: (builder) => ({
    // ─────────────────────────────────────────────────────────────
    // LIST — provides per-user tag + generic LIST tag
    // ─────────────────────────────────────────────────────────────
    listInvoices: builder.query<InvoiceListResponse, InvoiceListArgs>({
      query: ({ status, projectId, search }) => {
        const sp = new URLSearchParams();
        if (status) sp.set("status", status);
        if (projectId) sp.set("projectId", projectId);
        if (search) sp.set("search", search);
        const qs = sp.toString();
        return { url: `/invoices${qs ? `?${qs}` : ""}`, method: "GET" };
      },
      providesTags: (result, _e, arg) => [
        { type: "Invoice", id: `LIST-${arg.userId}` },
        { type: "Invoice", id: "LIST" },
        ...(result?.data ?? []).map((i) => ({
          type: "Invoice" as const,
          id: i.id,
        })),
      ],
    }),

    getInvoice: builder.query<InvoiceRecord, { invoiceId: string }>({
      query: ({ invoiceId }) => ({
        url: `/invoices/${invoiceId}`,
        method: "GET",
      }),
      providesTags: (_r, _e, arg) => [{ type: "Invoice", id: arg.invoiceId }],
    }),

    listInvoiceContractors: builder.query<
      ContractorListResponse,
      { projectId?: string } | void
    >({
      query: (arg) => {
        const sp = new URLSearchParams();
        if (arg?.projectId) sp.set("projectId", arg.projectId);
        const qs = sp.toString();
        return {
          url: `/invoices/contractors${qs ? `?${qs}` : ""}`,
          method: "GET",
        };
      },
      providesTags: ["InvoiceContractors"],
    }),

    // ─────────────────────────────────────────────────────────────
    // CREATE — optimistic insert into every matching cached list
    // ─────────────────────────────────────────────────────────────
    createInvoice: builder.mutation<InvoiceRecord, CreateInvoiceInput>({
      query: (data) => ({ url: `/invoices`, method: "POST", body: data }),

      async onQueryStarted(_arg, { dispatch, queryFulfilled, getState }) {
        const state: any = getState();
        const queries = state.invoiceApi?.queries ?? {};

        try {
          const { data } = await queryFulfilled;

          // Insert the created invoice into every cached list whose
          // args would actually include it (status/project/search match).
          for (const key of Object.keys(queries)) {
            const q = queries[key];
            if (q?.endpointName !== "listInvoices" || !q?.data) continue;

            const args = q.originalArgs as InvoiceListArgs | undefined;
            if (!matchesListArgs(args, data)) continue;

            dispatch(
              invoiceApi.util.updateQueryData(
                "listInvoices",
                q.originalArgs,
                (draft) => {
                  const exists = draft.data.some((i) => i.id === data.id);
                  if (!exists) {
                    // newest first (backend orders by createdAt desc)
                    draft.data.unshift(data);
                  }
                }
              )
            );
          }
        } catch {
          // If the create failed, nothing was inserted → nothing to undo.
        }
      },

      // No invalidateTags: we handle the cache locally.
      // (Add a generic LIST invalidation only if you want a follow-up
      //  refetch to reconcile against the server; not required here.)
    }),

    // ─────────────────────────────────────────────────────────────
    // UPDATE STATUS — optimistic + LIST invalidation as safety net
    // ─────────────────────────────────────────────────────────────
    updateInvoiceStatus: builder.mutation<
      UpdateInvoiceStatusResponse,
      { invoiceId: string; status: InvoiceStatus }
    >({
      query: ({ invoiceId, status }) => ({
        url: `/invoices/${invoiceId}/status`,
        method: "PATCH",
        body: { status },
      }),

      async onQueryStarted(
        { invoiceId, status },
        { dispatch, queryFulfilled, getState }
      ) {
        const patches: { undo: () => void }[] = [];
        const state: any = getState();
        const queries = state.invoiceApi?.queries ?? {};

        for (const key of Object.keys(queries)) {
          const q = queries[key];
          if (q?.endpointName !== "listInvoices" || !q?.data) continue;
          const p = dispatch(
            invoiceApi.util.updateQueryData(
              "listInvoices",
              q.originalArgs,
              (draft) => {
                const inv = draft.data.find((i) => i.id === invoiceId);
                if (inv) inv.status = status;
              }
            )
          );
          patches.push(p);
        }

        try {
          const { data } = await queryFulfilled;
          for (const key of Object.keys(queries)) {
            const q = queries[key];
            if (q?.endpointName !== "listInvoices" || !q?.data) continue;
            dispatch(
              invoiceApi.util.updateQueryData(
                "listInvoices",
                q.originalArgs,
                (draft) => {
                  const idx = draft.data.findIndex((i) => i.id === invoiceId);
                  if (idx !== -1) draft.data[idx] = data.invoice;
                }
              )
            );
          }
        } catch {
          for (const p of patches) p.undo();
        }
      },

      invalidatesTags: (_r, _e, { invoiceId }) => [
        { type: "Invoice", id: invoiceId },
        { type: "Invoice", id: "LIST" },
      ],
    }),

    // ─────────────────────────────────────────────────────────────
    // UPDATE FIELDS — optimistic replacement in every list
    // ─────────────────────────────────────────────────────────────
    updateInvoice: builder.mutation<
      InvoiceRecord,
      { invoiceId: string; data: UpdateInvoiceInput }
    >({
      query: ({ invoiceId, data }) => ({
        url: `/invoices/${invoiceId}`,
        method: "PATCH",
        body: data,
      }),

      async onQueryStarted(
        { invoiceId },
        { dispatch, queryFulfilled, getState }
      ) {
        const state: any = getState();
        const queries = state.invoiceApi?.queries ?? {};

        try {
          const { data } = await queryFulfilled;
          for (const key of Object.keys(queries)) {
            const q = queries[key];
            if (q?.endpointName !== "listInvoices" || !q?.data) continue;
            dispatch(
              invoiceApi.util.updateQueryData(
                "listInvoices",
                q.originalArgs,
                (draft) => {
                  const idx = draft.data.findIndex((i) => i.id === invoiceId);
                  if (idx !== -1) draft.data[idx] = data;
                }
              )
            );
          }
        } catch {
          // no undo needed — we only wrote after success
        }
      },

      invalidatesTags: (_r, _e, { invoiceId }) => [
        { type: "Invoice", id: invoiceId },
      ],
    }),

    // ─────────────────────────────────────────────────────────────
    // DELETE — optimistic removal from every list
    // ─────────────────────────────────────────────────────────────
    deleteInvoice: builder.mutation<{ ok: boolean }, { invoiceId: string }>({
      query: ({ invoiceId }) => ({
        url: `/invoices/${invoiceId}`,
        method: "DELETE",
      }),

      async onQueryStarted(
        { invoiceId },
        { dispatch, queryFulfilled, getState }
      ) {
        const patches: { undo: () => void }[] = [];
        const state: any = getState();
        const queries = state.invoiceApi?.queries ?? {};

        for (const key of Object.keys(queries)) {
          const q = queries[key];
          if (q?.endpointName !== "listInvoices" || !q?.data) continue;
          const p = dispatch(
            invoiceApi.util.updateQueryData(
              "listInvoices",
              q.originalArgs,
              (draft) => {
                draft.data = draft.data.filter((i) => i.id !== invoiceId);
              }
            )
          );
          patches.push(p);
        }

        try {
          await queryFulfilled;
        } catch {
          for (const p of patches) p.undo();
        }
      },

      invalidatesTags: (_r, _e, { invoiceId }) => [
        { type: "Invoice", id: invoiceId },
        { type: "Invoice", id: "LIST" },
      ],
    }),
  }),
});

// ─── Exports ────────────────────────────────────────────────────────
export const {
  useListInvoicesQuery,
  useGetInvoiceQuery,
  useListInvoiceContractorsQuery,
  useCreateInvoiceMutation,
  useUpdateInvoiceStatusMutation,
  useUpdateInvoiceMutation,
  useDeleteInvoiceMutation,
} = invoiceApi;