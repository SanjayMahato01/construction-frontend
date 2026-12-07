import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

export type ContractorStatus = "active" | "inactive";

export interface ContractorRecord {
  id: string;
  userId: string | null;
  name: string;
  company: string | null;
  contact: string | null;
  status: string;
  createdAt: string;
  activeProjects: number;
  pendingInvoices: number;
  totalAssignments: number;
  totalInvoices: number;
}

export interface ContractorAssignmentSummary {
  id: string;
  projectId: string;
  projectName: string;
  agreedCost: number | null;
  progress: number;
}

export interface ContractorInvoiceSummary {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface ContractorDetail extends ContractorRecord {
  assignments: ContractorAssignmentSummary[];
  invoices: ContractorInvoiceSummary[];
}

export interface ContractorPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ListContractorsResponse {
  data: ContractorRecord[];
  pagination: ContractorPagination;
  meta: { canManage: boolean; isContractor: boolean };
}

export interface ListContractorsParams {
  search?: string;
  status?: ContractorStatus | "all";
  page?: number;
  limit?: number;
  sortBy?: "name" | "company" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface CreateContractorRequest {
  name: string;
  company?: string;
  contact?: string;
  status?: ContractorStatus;
  /** Mode A — create a login alongside the profile */
  login?: { email: string; password: string };
  /** Mode B — link an existing CONTRACTOR user */
  userId?: string;
}

export interface UpdateContractorRequest {
  contractorId: string;
  name?: string;
  company?: string;
  contact?: string;
  status?: ContractorStatus;
  /** null = unlink; string = re-link to a CONTRACTOR user */
  userId?: string | null;
}

export const contractorApi = createApi({
  reducerPath: "contractorApi",
  baseQuery,
  tagTypes: ["Contractor"],
  endpoints: (builder) => ({
    listContractors: builder.query<ListContractorsResponse, ListContractorsParams | void>({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.status && params.status !== "all") sp.set("status", params.status);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        if (params?.sortBy) sp.set("sortBy", params.sortBy);
        if (params?.sortOrder) sp.set("sortOrder", params.sortOrder);
        const qs = sp.toString();
        return { url: `/contractors${qs ? `?${qs}` : ""}` };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((c) => ({ type: "Contractor" as const, id: c.id })),
              { type: "Contractor" as const, id: "LIST" },
            ]
          : [{ type: "Contractor" as const, id: "LIST" }],
    }),

    getContractor: builder.query<ContractorDetail, string>({
      query: (id) => ({ url: `/contractors/${id}` }),
      providesTags: (_r, _e, id) => [{ type: "Contractor", id }],
    }),

    createContractor: builder.mutation<
      { contractor: ContractorRecord },
      CreateContractorRequest
    >({
      query: (body) => ({ url: "/contractors", method: "POST", body }),
      invalidatesTags: [{ type: "Contractor", id: "LIST" }],
    }),

    updateContractor: builder.mutation<
      { contractor: ContractorRecord },
      UpdateContractorRequest
    >({
      query: ({ contractorId, ...body }) => ({
        url: `/contractors/${contractorId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { contractorId }) => [
        { type: "Contractor", id: contractorId },
        { type: "Contractor", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useListContractorsQuery,
  useGetContractorQuery,
  useCreateContractorMutation,
  useUpdateContractorMutation,
} = contractorApi;