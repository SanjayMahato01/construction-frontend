"use client";
import { contractors } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Phone, Star, Building, Plus } from "lucide-react";

export default function ContractorsPage() {
  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Contractors</h1>
          <p className="text-sm text-muted-foreground">Manage contractor profiles, assignments and invoices</p>
        </div>
        <Button><Plus className="h-4 w-4 mr-2" /> Add Contractor</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {contractors.map((c) => (
          <Card key={c.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-orange-500 text-white font-semibold">
                    {c.name.split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold truncate">{c.name}</h3>
                    <Badge variant="outline" className={c.status === "active" ? "border-green-500/40 text-green-600" : "border-slate-400 text-slate-500"}>{c.status}</Badge>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5"><Building className="h-3 w-3" /> {c.company}</div>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-3.5 w-3.5" /> {c.contact}</div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Active projects</span>
                  <span className="font-medium">{c.projects}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Rating</span>
                  <span className="flex items-center gap-1 font-medium"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {c.rating}</span>
                </div>
              </div>
              <Button variant="outline" className="w-full mt-4" size="sm">View Profile</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}