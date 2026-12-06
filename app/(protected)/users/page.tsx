"use client";
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { users as seedUsers, User, Role } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  UserPlus, Search, ShieldCheck, HardHat, Wrench, Briefcase, Mail,
} from "lucide-react";

const roleMeta: Record<Role, { label: string; icon: any; color: string }> = {
  SUPER_ADMIN:     { label: "Super Admin",     icon: ShieldCheck, color: "bg-purple-500/10 text-purple-600 border-purple-500/30" },
  ORG_ADMIN:       { label: "Org Admin",       icon: ShieldCheck, color: "bg-blue-500/10 text-blue-600 border-blue-500/30" },
  PROJECT_MANAGER: { label: "Project Manager", icon: Briefcase,   color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30" },
  SITE_ENGINEER:   { label: "Site Engineer",   icon: HardHat,     color: "bg-orange-500/10 text-orange-600 border-orange-500/30" },
  CONTRACTOR:      { label: "Contractor",      icon: Wrench,      color: "bg-cyan-500/10 text-cyan-600 border-cyan-500/30" },
};

export default function UsersPage() {
  const { selectedOrgId } = useAuth();
  const [users] = useState<User[]>(
    seedUsers.filter((u) => u.organizationId === selectedOrgId)
  );
  const [roleFilter, setRoleFilter] = useState("all");
  const [q, setQ] = useState("");

  const filtered = users.filter((u) => {
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    const matchQ =
      u.name.toLowerCase().includes(q.toLowerCase()) ||
      u.email.toLowerCase().includes(q.toLowerCase());
    return matchRole && matchQ;
  });

  const counts = {
    OA: users.filter((u) => u.role === "ORG_ADMIN").length,
    PM: users.filter((u) => u.role === "PROJECT_MANAGER").length,
    SE: users.filter((u) => u.role === "SITE_ENGINEER").length,
    CT: users.filter((u) => u.role === "CONTRACTOR").length,
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Team & Users</h1>
          <p className="text-sm text-muted-foreground">
            Create and manage Project Managers, Site Engineers and Contractors
          </p>
        </div>
        <Button >
          <Link href="/users/new">
            <UserPlus className="h-4 w-4 mr-2" /> Add User
          </Link>
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Org Admins",       value: counts.OA, color: "text-blue-600",    bg: "bg-blue-500/10" },
          { label: "Project Managers", value: counts.PM, color: "text-emerald-600", bg: "bg-emerald-500/10" },
          { label: "Site Engineers",   value: counts.SE, color: "text-orange-600",  bg: "bg-orange-500/10" },
          { label: "Contractors",      value: counts.CT, color: "text-cyan-600",    bg: "bg-cyan-500/10" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={roleFilter}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="ORG_ADMIN">Org Admin</SelectItem>
            <SelectItem value="PROJECT_MANAGER">Project Manager</SelectItem>
            <SelectItem value="SITE_ENGINEER">Site Engineer</SelectItem>
            <SelectItem value="CONTRACTOR">Contractor</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* User list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Users ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No users found. Adjust filters or add a new user.
            </p>
          )}
          {filtered.map((u) => {
            const meta = roleMeta[u.role];
            const Icon = meta.icon;
            return (
              <div
                key={u.id}
                className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors"
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-white text-xs font-semibold">
                    {u.avatar}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{u.name}</span>
                    <Badge variant="outline" className={`text-[10px] ${meta.color}`}>
                      <Icon className="h-3 w-3 mr-1" />
                      {meta.label}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                    <Mail className="h-3 w-3" /> {u.email}
                  </div>
                </div>
                <Button variant="outline" size="sm">Manage</Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}