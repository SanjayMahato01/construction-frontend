"use client";
import { projects } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { MapPin, Calendar, DollarSign, Search, Plus } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

const statusColor: Record<string, string> = {
  active: "bg-green-500/10 text-green-600 border-green-500/30",
  delayed: "bg-red-500/10 text-red-600 border-red-500/30",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/30",
};

export default function ProjectsPage() {
  const [q, setQ] = useState("");
  const filtered = projects.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) || p.location.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-sm text-muted-foreground">Manage construction projects across your organization</p>
        </div>
        <Button className="w-fit"><Plus className="h-4 w-4 mr-2" /> New Project</Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search projects..." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const utilization = Math.round((p.spent / p.budget) * 100);
          return (
            <Card key={p.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">{p.name}</CardTitle>
                  <Badge variant="outline" className={statusColor[p.status]}>{p.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {p.location}</div>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground"><Calendar className="h-3.5 w-3.5" /> {p.startDate} → {p.endDate}</div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">Progress</span><span className="font-medium">{p.progress}%</span></div>
                  <Progress value={p.progress} className="h-2" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">Budget</span><span className="font-medium">{utilization}% used</span></div>
                  <Progress value={utilization} className="h-2 [&>div]:bg-orange-500" />
                </div>
                <div className="flex items-center justify-between pt-2 border-t">
                  <span className="text-sm font-semibold flex items-center gap-1"><DollarSign className="h-4 w-4 text-emerald-600" /> ₹{(p.budget / 10000000).toFixed(2)}Cr</span>
                   <Link href={`/projects/${p.id}`}>View</Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}