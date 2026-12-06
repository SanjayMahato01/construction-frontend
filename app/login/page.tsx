"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { users, superAdmin, User } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Building2, ShieldCheck, ArrowRight } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");

  const handleLogin = (user: User, orgId?: string) => {
    login(user, orgId);              // persists to localStorage synchronously
    if (user.role === "SUPER_ADMIN") {
      router.replace("/organization");
    } else {
      router.replace("/dashboard");  // replace, not push
    }
  };

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const u = users.find((x) => x.email === email);
    if (u) handleLogin(u, u.organizationId);
    else if (email === superAdmin.email) handleLogin(superAdmin);
    else alert("No user found with that email. Try a quick-login below.");
  };

  const orgAdmins = users.filter((u) => u.role === "ORG_ADMIN");

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 bg-gradient-to-br from-blue-600 via-blue-700 to-slate-900 text-white relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
            <Building2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">BuildFlow</h1>
            <p className="text-xs text-blue-100">Construction Management Platform</p>
          </div>
        </div>
        <div className="relative z-10 space-y-6">
          <h2 className="text-4xl font-bold leading-tight">Manage every site,<br />task & contractor<br />in real-time.</h2>
          <p className="text-blue-100 max-w-md">A multi-tenant platform for construction companies — coordinate sites, monitor progress, manage inventory and collaborate live.</p>
        </div>
        <p className="relative z-10 text-xs text-blue-200">© 2026 BuildFlow Demo. Fake data only.</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 relative">
        <div className="absolute top-6 right-6"><ThemeToggle /></div>
        <Card className="w-full max-w-md shadow-xl border-border/50">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in to your construction workspace</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="••••••••" defaultValue="demo1234" required />
              </div>
              <Button type="submit" className="w-full">Sign in <ArrowRight className="ml-2 h-4 w-4" /></Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Quick demo login</span>
              </div>
            </div>

            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-between h-auto py-3 border-purple-500/40 hover:bg-purple-500/10" onClick={() => handleLogin(superAdmin)}>
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-purple-600" />
                  <span className="font-medium">Super Admin</span>
                </span>
                <Badge variant="outline" className="text-purple-600 border-purple-500/40">All Orgs</Badge>
              </Button>

              <p className="text-xs text-muted-foreground pt-1">Organization admins:</p>
              <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto pr-1">
                {orgAdmins.map((u) => (
                  <Button key={u.id} variant="outline" className="w-full justify-start gap-3 h-auto py-2.5" onClick={() => handleLogin(u, u.organizationId)}>
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center text-white text-xs font-semibold">
                      {u.avatar}
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium">{u.name}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}