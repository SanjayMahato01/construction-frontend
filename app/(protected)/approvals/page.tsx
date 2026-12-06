"use client";
import { approvals as initialApprovals } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle2, XCircle, Clock, FileText, Package, Milestone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const iconMap: Record<string, any> = { "Material Request": Package, "Invoice": FileText, "Milestone": Milestone };
const statusMap: Record<string, { color: string; icon: any }> = {
  pending: { color: "bg-amber-500/10 text-amber-600 border-amber-500/30", icon: Clock },
  approved: { color: "bg-green-500/10 text-green-600 border-green-500/30", icon: CheckCircle2 },
  rejected: { color: "bg-red-500/10 text-red-600 border-red-500/30", icon: XCircle },
};

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState(initialApprovals);
  const act = (id: string, status: string) => {
    setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status, stage: status === "approved" ? "Completed" : "Rejected" } : a)));
    toast.success(`Approval ${status}`);
  };

  const render = (filter: string) => {
    const list = filter === "all" ? approvals : approvals.filter((a) => a.status === filter);
    return (
      <Card>
        <CardHeader><CardTitle className="text-base capitalize">{filter === "all" ? "All Approvals" : `${filter} Approvals`} ({list.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {list.length === 0 && <p className="text-sm text-muted-foreground py-8 text-center">No approvals found.</p>}
          {list.map((a) => {
            const Icon = iconMap[a.type] ?? FileText;
            const st = statusMap[a.status];
            const StatusIcon = st.icon;
            return (
              <div key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border hover:bg-muted/30">
                <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0"><Icon className="h-4 w-4 text-blue-600" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{a.resource}</span>
                    <Badge variant="outline" className={st.color}><StatusIcon className="h-3 w-3 mr-1" />{a.status}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{a.type} · {a.stage} · by {a.requester} · {a.date}</div>
                </div>
                {a.status === "pending" && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="text-green-600 border-green-500/40" onClick={() => act(a.id, "approved")}><CheckCircle2 className="h-3.5 w-3.5 mr-1" />Approve</Button>
                    <Button size="sm" variant="outline" className="text-red-600 border-red-500/40" onClick={() => act(a.id, "rejected")}><XCircle className="h-3.5 w-3.5 mr-1" />Reject</Button>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Approvals</h1>
        <p className="text-sm text-muted-foreground">Review material requests, invoices and milestone completions</p>
      </div>
      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
        <TabsContent value="pending" className="mt-4">{render("pending")}</TabsContent>
        <TabsContent value="approved" className="mt-4">{render("approved")}</TabsContent>
        <TabsContent value="rejected" className="mt-4">{render("rejected")}</TabsContent>
        <TabsContent value="all" className="mt-4">{render("all")}</TabsContent>
      </Tabs>
    </div>
  );
}