import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import { authApi } from "./api/authApi";
import { organizationApi } from "./api/organizationApi";
import { userApi } from "./api/userApi";
import { inventoryApi } from "./api/inventoryApi";
import { projectApi } from "./api/projectApi";
import { contractorApi } from "./api/contractorApi";
import { taskApi } from "./api/taskApi";
import { invoiceApi } from "./api/invoiceApi";
import { expenseApi } from "./api/expenseApi";
import { activityApi } from "./api/activityApi";
import { dashboardApi } from "./api/dashboardApi";

export const makeStore = () => {
  return configureStore({
    reducer: {
      auth: authReducer,
      [authApi.reducerPath]: authApi.reducer,
      [organizationApi.reducerPath]: organizationApi.reducer,
      [userApi.reducerPath]: userApi.reducer,
      [inventoryApi.reducerPath]: inventoryApi.reducer,
      [projectApi.reducerPath]: projectApi.reducer,
      [contractorApi.reducerPath]:contractorApi.reducer,
      [taskApi.reducerPath]: taskApi.reducer,
      [invoiceApi.reducerPath]: invoiceApi.reducer,
      [expenseApi.reducerPath]: expenseApi.reducer,
      [activityApi.reducerPath]: activityApi.reducer,
      [dashboardApi.reducerPath]:dashboardApi.reducer
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(authApi.middleware, organizationApi.middleware, userApi.middleware, inventoryApi.middleware, projectApi.middleware,contractorApi.middleware, taskApi.middleware,
         invoiceApi.middleware, expenseApi.middleware,activityApi.middleware, dashboardApi.middleware),
  });
};

// Types derived from the store factory
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];