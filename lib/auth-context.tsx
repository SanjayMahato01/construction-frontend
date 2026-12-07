"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  type Role,
  type AuthUser,
  isRouteAllowed,
  getNavItemsForRole,
  getHomeRoute,
} from "./permissions";
import { useAppSelector } from "@/store/hooks";
import {
  selectCurrentUser,
  selectImpersonatedBy,
  selectIsBootstrapping,
} from "@/store/slices/authSlice";

export type { Role };
export type User = AuthUser;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  impersonatedBy: string | null;
  isPureSuperAdmin: boolean;
  canAccess: (pathname: string) => boolean;
  navItems: { href: string; label: string }[];
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

/** Best landing route for a role (respects super-admin + impersonation). */
function resolveFallbackRoute(
  role: Role | undefined | null,
  isPureSuperAdmin: boolean
): string {
  if (isPureSuperAdmin) return "/organization";
  if (!role) return "/login";

  const items = getNavItemsForRole(role);
  if (items.length > 0) return items[0].href; // e.g. /dashboard
  return getHomeRoute(role);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const user = useAppSelector(selectCurrentUser) as User | null;
  const impersonatedBy = useAppSelector(selectImpersonatedBy);
  const bootstrapping = useAppSelector(selectIsBootstrapping);

  const isPureSuperAdmin =
    user?.role === "SUPER_ADMIN" && impersonatedBy === null;

  const checkAccess = (path: string) => {
    if (!user) return false;
    if (isPureSuperAdmin) {
      const clean = path.split("?")[0].split("#")[0];
      return clean === "/organization" || clean.startsWith("/organization/");
    }
    return isRouteAllowed(path, user.role);
  };

  // ─── Single redirect authority ────────────────────────────────────
  useEffect(() => {
    if (bootstrapping) return;

    // 1) Not authenticated → login
    if (!user) {
      if (pathname !== "/login") router.replace("/login");
      return;
    }

    // 2) Splash "/" → role home
    if (pathname === "/") {
      router.replace(resolveFallbackRoute(user.role, isPureSuperAdmin));
      return;
    }

    // 3) Forbidden route → role home
    if (!checkAccess(pathname)) {
      router.replace(resolveFallbackRoute(user.role, isPureSuperAdmin));
    }
  }, [bootstrapping, user, isPureSuperAdmin, pathname, router]);

  const canAccess = useMemo(
    () => checkAccess,
    [user, isPureSuperAdmin] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const navItems = useMemo(() => {
    if (!user) return [];
    if (isPureSuperAdmin) {
      return [{ href: "/organization", label: "Organizations" }];
    }
    return getNavItemsForRole(user.role);
  }, [user, isPureSuperAdmin]);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      loading: bootstrapping,
      impersonatedBy,
      isPureSuperAdmin,
      canAccess,
      navItems,
    }),
    [user, bootstrapping, impersonatedBy, isPureSuperAdmin, canAccess, navItems]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);