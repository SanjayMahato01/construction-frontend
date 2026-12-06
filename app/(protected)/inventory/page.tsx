"use client";
import { inventoryItems, materialRequests } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, AlertTriangle, CheckCircle2, XCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

const reqStatus: Record<string, { color: string; icon: any }> = {
  pending: { color: "bg-amber-500/10 text-amber-600 border-amber-500/30", icon: Clock },
  approved: { color: "bg-green-500/10 text-green-600 border-green-500/30", icon: CheckCircle2 },
  rejected: { color: "bg-red-500/10 text-red-600 border-red-500/30", icon: XCircle },
};

export default function InventoryPage() {
  const [requests, setRequests] = useState(materialRequests);

  const handleAction = (id: string, status: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast.success(`Request ${status}`);
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Inventory & Materials</h1>
        <p className="text-sm text-muted-foreground">Track stock levels and approve material requests</p>
      </div>

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Stock Levels</TabsTrigger>
          <TabsTrigger value="requests">Material Requests <Badge variant="secondary" className="ml-1.5 h-5">{requests.filter((r) => r.status === "pending").length}</Badge></TabsTrigger>
        </TabsList>

        <TabsContent value="stock" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {inventoryItems.map((item) => {
              const usedPct = Math.round((item.consumed / item.total) * 100);
              const reservedPct = Math.round((item.reserved / item.total) * 100);
              return (
                <Card key={item.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-9 w-9 rounded-lg bg-cyan-500/10 flex items-center justify-center"><Package className="h-5 w-5 text-cyan-600" /></div>
                        <div>
                          <h3 className="font-semibold text-sm">{item.name}</h3>
                          <p className="text-xs text-muted-foreground">{item.total.toLocaleString()} {item.unit} total</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs"><span className="text-muted-foreground">Available</span><span className="font-medium text-green-600">{item.available.toLocaleString()} {item.unit}</span></div>
                      <Progress value={(item.available / item.total) * 100} className="h-1.5 [&>div]:bg-green-500" />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded bg-amber-500/10 p-2">
                        <div className="text-muted-foreground">Reserved</div>
                        <div className="font-semibold text-amber-600">{item.reserved.toLocaleString()}</div>
                      </div>
                      <div className="rounded bg-slate-500/10 p-2">
                        <div className="text-muted-foreground">Consumed</div>
                        <div className="font-semibold">{item.consumed.toLocaleString()}</div>
                      </div>
                    </div>
                    {item.available < item.total * 0.2 && (
                      <div className="flex items-center gap-1 text-xs text-red-600"><AlertTriangle className="h-3.5 w-3.5" /> Low stock — reorder soon</div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="requests" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Material Requests</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {requests.map((r) => {
                const st = reqStatus[r.status];
                const Icon = st.icon;
                return (
                  <div key={r.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border hover:bg-muted/30">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{r.item}</span>
                        <Badge variant="outline" className={st.color}><Icon className="h-3 w-3 mr-1" />{r.status}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">{r.quantity} {r.unit} · {r.project} · by {r.requestedBy} · {r.date}</div>
                    </div>
                    {r.status === "pending" && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="text-green-600 border-green-500/40" onClick={() => handleAction(r.id, "approved")}><CheckCircle2 className="h-3.5 w-3.5 mr-1" />Approve</Button>
                        <Button size="sm" variant="outline" className="text-red-600 border-red-500/40" onClick={() => handleAction(r.id, "rejected")}><XCircle className="h-3.5 w-3.5 mr-1" />Reject</Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}