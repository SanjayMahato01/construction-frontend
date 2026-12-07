"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Navbar } from "@/components/navbar";
import { Building2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, canAccess } = useAuth();

  // Still resolving /auth/me — the provider will redirect when done
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30">
        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center mb-3 animate-pulse">
          <Building2 className="h-6 w-6 text-white" />
        </div>
        <p className="text-sm text-muted-foreground">Loading workspace...</p>
      </div>
    );
  }

  // Not authed / forbidden — the provider is navigating; render nothing
  if (!user || !canAccess(pathname)) return null;

  return (
    <div className="flex min-h-screen bg-muted/30">
      <div className="hidden lg:block">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}