// ─── Types ───────────────────────────────────────────────────────────
export type Role =
  | "SUPER_ADMIN"
  | "ORG_ADMIN"
  | "PROJECT_MANAGER"
  | "SITE_ENGINEER"
  | "CONTRACTOR";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  organizationId: string;
  avatar?: string;
}

// ─── Route permissions per role ──────────────────────────────────────
export const ROLE_ROUTES: Record<Role, string[]> = {
  SUPER_ADMIN: ["*"],
  ORG_ADMIN: [
    "/dashboard", "/projects", "/tasks", "/users", "/inventory",
    "/approvals", "/invoices", "/expenses", "/activity", "/notifications","/contractors"
  ],
  PROJECT_MANAGER: [
    "/dashboard", "/projects", "/tasks", "/users", "/inventory",
    "/approvals", "/invoices", "/expenses", "/activity", "/notifications","/contractors"
  ],
  SITE_ENGINEER: ["/dashboard", "/projects", "/tasks", "/inventory", "/invoices"],
  CONTRACTOR: ["/dashboard", "/projects", "/tasks", "/inventory", "/invoices","/contractors"],
};

export const ROUTE_LABELS: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/organization": "Organizations",
  "/projects": "Projects",
  "/tasks": "Task Board",
  "/users": "Team & Users",
  "/inventory": "Inventory",
  "/approvals": "Approvals",
  "/invoices": "Invoices",
  "/expenses": "Expenses",
  "/activity": "Activity Log",
  "/notifications": "Notifications"
};

// ─── Helpers ─────────────────────────────────────────────────────────
function normalizePath(p: string): string {
  if (!p) return "/";
  const path = p.split("?")[0].split("#")[0];
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

export function isRouteAllowed(
  pathname: string,
  role: Role | undefined | null
): boolean {
  if (!role) return false;
  const allowed = ROLE_ROUTES[role];
  if (!allowed) return false;
  if (allowed.includes("*")) return true;

  const clean = normalizePath(pathname);
  return allowed.some((root) => {
    const r = normalizePath(root);
    return clean === r || clean.startsWith(r + "/");
  });
}

export function getNavItemsForRole(role: Role | undefined | null) {
  if (!role) return [];
  const allowed = ROLE_ROUTES[role];
  if (!allowed) return [];

  const order = [
    "/dashboard", "/organization", "/projects", "/tasks", "/users",
    "/inventory", "/approvals", "/invoices", "/expenses", "/activity",
    "/notifications",
  ];

  return order
    .filter((path) => isRouteAllowed(path, role))
    .map((path) => ({ href: path, label: ROUTE_LABELS[path] ?? path }));
}

// lib/permissions.ts (add this)

/** Where a role should land after login / on a forbidden route. */
export function getHomeRoute(role: Role | undefined | null): string {

  if (role === "SUPER_ADMIN") return "/organization";
  return "/dashboard";
}