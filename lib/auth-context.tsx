"use client";
import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User } from "./mock-data";

interface AuthContextType {
  user: User | null;
  hydrated: boolean;
  login: (user: User, orgId?: string) => void;
  logout: () => void;
  selectedOrgId: string | null;
  setSelectedOrgId: (id: string) => void;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("auth_user");
      const org = localStorage.getItem("selected_org");
      if (stored) setUser(JSON.parse(stored));
      if (org) setSelectedOrgId(org);
    } catch {
      // ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  const login = useCallback((u: User, orgId?: string) => {
    // Persist FIRST so the destination route can read it immediately
    localStorage.setItem("auth_user", JSON.stringify(u));
    if (orgId) {
      localStorage.setItem("selected_org", orgId);
      setSelectedOrgId(orgId);
    }
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("auth_user");
    localStorage.removeItem("selected_org");
    setUser(null);
    setSelectedOrgId(null);
  }, []);

  const selectOrg = useCallback((id: string) => {
    localStorage.setItem("selected_org", id);
    setSelectedOrgId(id);
  }, []);

  return (
    <AuthContext.Provider value={{ user, hydrated, login, logout, selectedOrgId, setSelectedOrgId: selectOrg }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);