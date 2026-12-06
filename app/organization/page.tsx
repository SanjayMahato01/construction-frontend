"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { organizations } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, MapPin, Users, FolderKanban, ArrowRight, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function OrganizationPage() {
  const router = useRouter();
  const { user, logout, setSelectedOrgId } = useAuth();

  if (!user || user.role !== "SUPER_ADMIN") {
    if (typeof window !== "undefined") router.push("/login");
    return null;
  }

  const handleSelect = (id: string) => {
    setSelectedOrgId(id);
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <header className="border-b bg-background/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold">BuildFlow</h1>
              <p className="text-xs text-muted-foreground">Super Admin Console</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={() => { logout(); router.push("/login"); }}>
              <LogOut className="h-4 w-4 mr-2" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <Badge variant="outline" className="mb-3 border-purple-500/40 text-purple-600">Super Admin</Badge>
          <h2 className="text-3xl font-bold tracking-tight">Select an Organization</h2>
          <p className="text-muted-foreground mt-1">Choose an organization to manage. All data is isolated per tenant.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {organizations.map((org) => (
            <Card key={org.id} className="group hover:shadow-lg hover:border-blue-500/50 transition-all cursor-pointer" onClick={() => handleSelect(org.id)}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center text-white font-bold text-lg">
                    {org.logo}
                  </div>
                  <Badge variant="secondary">{org.industry}</Badge>
                </div>
                <CardTitle className="text-lg pt-3">{org.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" /> {org.location}
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1.5"><FolderKanban className="h-4 w-4 text-blue-600" /> {org.projectsCount} projects</span>
                  <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-orange-500" /> {org.usersCount} users</span>
                </div>
                <Button className="w-full mt-2 group-hover:bg-blue-600" variant="outline">
                  Enter Organization <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}