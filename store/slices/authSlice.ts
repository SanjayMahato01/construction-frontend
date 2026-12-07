import { Role } from "@/lib/permissions";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  organizationId: string;
}

export interface AuthState {
  user: AuthUser | null;
  impersonatedBy: string | null;
  isAuthenticated: boolean;
  /** true while we're checking the session on app boot */
  isBootstrapping: boolean;
}

const initialState: AuthState = {
  user: null,
  impersonatedBy: null,
  isAuthenticated: false,
  isBootstrapping: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: AuthUser; impersonatedBy?: string | null }>
    ) => {
      state.user = action.payload.user;
      state.impersonatedBy = action.payload.impersonatedBy ?? null;
      state.isAuthenticated = true;
      state.isBootstrapping = false;
    },
    clearCredentials: (state) => {
      state.user = null;
      state.impersonatedBy = null;
      state.isAuthenticated = false;
      state.isBootstrapping = false;
    },
    setBootstrapped: (state) => {
      state.isBootstrapping = false;
    },
  },
});

export const { setCredentials, clearCredentials, setBootstrapped } =
  authSlice.actions;

export default authSlice.reducer;

// Selectors
export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) =>
  state.auth.isAuthenticated;
export const selectIsBootstrapping = (state: { auth: AuthState }) =>
  state.auth.isBootstrapping;
export const selectImpersonatedBy = (state: { auth: AuthState }) =>
  state.auth.impersonatedBy;