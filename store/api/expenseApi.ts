// store/api/expenseApi.ts
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseApi";

export type ExpenseCategory =
  | "material"
  | "contractor"
  | "equipment"
  | "labor"
  | "transport"
  | "permit"
  | "misc"
  | "invoice";

export interface ExpenseRecord {
  id: string;
  organizationId: string;
  projectId: string;
  projectName: string;
  category: ExpenseCategory;
  amount: number;
  sourceType: string | null;
  sourceId: string | null;
  createdBy: string;
  createdByName: string;
  date: string;      // YYYY-MM-DD
  createdAt: string; // ISO
}

export interface ExpenseListResponse {
  data: ExpenseRecord[];
}

export interface ExpenseListArgs {
  userId: string;
  projectId?: string;
  category?: ExpenseCategory;
  search?: string;
}

export interface CreateExpenseInput {
  projectId: string;
  category: ExpenseCategory;
  amount: number;
  date?: string;
  sourceType?: string | null;
  sourceId?: string | null;
}

export interface UpdateExpenseInput {
  category?: ExpenseCategory;
  amount?: number;
  date?: string;
}

export const expenseApi = createApi({
  reducerPath: "expenseApi",
  baseQuery,
  tagTypes: ["Expense"],

  endpoints: (builder) => ({
    listExpenses: builder.query<ExpenseListResponse, ExpenseListArgs>({
      query: ({ projectId, category, search }) => {
        const sp = new URLSearchParams();
        if (projectId) sp.set("projectId", projectId);
        if (category) sp.set("category", category);
        if (search) sp.set("search", search);
        const qs = sp.toString();
        return { url: `/expenses${qs ? `?${qs}` : ""}`, method: "GET" };
      },
      providesTags: (result, _e, arg) => [
        { type: "Expense", id: `LIST-${arg.userId}` },
        { type: "Expense", id: "LIST" },
        ...(result?.data ?? []).map((e) => ({
          type: "Expense" as const,
          id: e.id,
        })),
      ],
    }),

    getExpense: builder.query<ExpenseRecord, { expenseId: string }>({
      query: ({ expenseId }) => ({
        url: `/expenses/${expenseId}`,
        method: "GET",
      }),
      providesTags: (_r, _e, arg) => [{ type: "Expense", id: arg.expenseId }],
    }),

    createExpense: builder.mutation<ExpenseRecord, CreateExpenseInput>({
      query: (data) => ({ url: `/expenses`, method: "POST", body: data }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled, getState }) {
        const state: any = getState();
        const queries = state.expenseApi?.queries ?? {};
        try {
          const { data } = await queryFulfilled;
          for (const key of Object.keys(queries)) {
            const q = queries[key];
            if (q?.endpointName !== "listExpenses" || !q?.data) continue;
            dispatch(
              expenseApi.util.updateQueryData(
                "listExpenses",
                q.originalArgs,
                (draft) => {
                  if (!draft.data.some((e) => e.id === data.id)) {
                    draft.data.unshift(data);
                  }
                }
              )
            );
          }
        } catch {
          // nothing to undo
        }
      },
      invalidatesTags: () => [{ type: "Expense", id: "LIST" }],
    }),

    updateExpense: builder.mutation<
      ExpenseRecord,
      { expenseId: string; data: UpdateExpenseInput }
    >({
      query: ({ expenseId, data }) => ({
        url: `/expenses/${expenseId}`,
        method: "PATCH",
        body: data,
      }),
      async onQueryStarted(
        { expenseId },
        { dispatch, queryFulfilled, getState }
      ) {
        const state: any = getState();
        const queries = state.expenseApi?.queries ?? {};
        try {
          const { data } = await queryFulfilled;
          for (const key of Object.keys(queries)) {
            const q = queries[key];
            if (q?.endpointName !== "listExpenses" || !q?.data) continue;
            dispatch(
              expenseApi.util.updateQueryData(
                "listExpenses",
                q.originalArgs,
                (draft) => {
                  const idx = draft.data.findIndex((e) => e.id === expenseId);
                  if (idx !== -1) draft.data[idx] = data;
                }
              )
            );
          }
        } catch {
          // no undo needed
        }
      },
      invalidatesTags: (_r, _e, { expenseId }) => [
        { type: "Expense", id: expenseId },
      ],
    }),

    deleteExpense: builder.mutation<{ ok: boolean }, { expenseId: string }>({
      query: ({ expenseId }) => ({
        url: `/expenses/${expenseId}`,
        method: "DELETE",
      }),
      async onQueryStarted(
        { expenseId },
        { dispatch, queryFulfilled, getState }
      ) {
        const patches: { undo: () => void }[] = [];
        const state: any = getState();
        const queries = state.expenseApi?.queries ?? {};
        for (const key of Object.keys(queries)) {
          const q = queries[key];
          if (q?.endpointName !== "listExpenses" || !q?.data) continue;
          const p = dispatch(
            expenseApi.util.updateQueryData(
              "listExpenses",
              q.originalArgs,
              (draft) => {
                draft.data = draft.data.filter((e) => e.id !== expenseId);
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
      invalidatesTags: (_r, _e, { expenseId }) => [
        { type: "Expense", id: expenseId },
        { type: "Expense", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useListExpensesQuery,
  useGetExpenseQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useDeleteExpenseMutation,
} = expenseApi;