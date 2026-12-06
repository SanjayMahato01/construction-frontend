"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Building2 } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (user) router.push("/dashboard");
      else router.push("/login");
    }, 1200);
    return () => clearTimeout(timer);
  }, [user, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-white to-orange-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center shadow-lg">
          <Building2 className="h-8 w-8 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-orange-500 bg-clip-text text-transparent">BuildFlow</h1>
          <p className="text-xs text-muted-foreground">Construction Management Platform</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground animate-pulse">Loading your workspace...</p>
    </div>
  );
}