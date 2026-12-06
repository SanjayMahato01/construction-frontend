"use client";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Bell, LogOut, Maximize, Minimize, Menu, Search, Settings, User } from "lucide-react";
import { useEffect, useState } from "react";
import { Sidebar } from "./sidebar";
import { notifications } from "@/lib/mock-data";

const titles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/projects": "Projects",
  "/tasks": "Task Board",
  "/users": "Team & Users",
  "/users/new": "Add User",
  "/contractors": "Contractors",
  "/inventory": "Inventory",
  "/approvals": "Approvals",
  "/invoices": "Invoices",
  "/expenses": "Expenses",
  "/activity": "Activity Log",
  "/notifications": "Notifications",
  "/settings": "Settings",
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  };

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 h-16 border-b bg-background/80 backdrop-blur-md flex items-center gap-3 px-4 lg:px-6">
      {/* Mobile sidebar trigger */}
      <Sheet>
        <SheetTrigger >
          <Button variant="ghost" size="icon" className="lg:hidden">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-72">
          <Sidebar />
        </SheetContent>
      </Sheet>

      <div className="flex-1 min-w-0">
        <h2 className="text-lg font-semibold truncate">{titles[pathname] ?? "Dashboard"}</h2>
        <p className="text-xs text-muted-foreground hidden sm:block">Welcome back, {user?.name?.split(" ")[0]}</p>
      </div>

      {/* Search (desktop) */}
      <div className="hidden md:flex items-center gap-2 rounded-lg border bg-muted/40 px-3 h-9 w-64">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input placeholder="Search projects, tasks..." className="bg-transparent outline-none text-sm flex-1 placeholder:text-muted-foreground" />
      </div>

      <Button variant="ghost" size="icon" onClick={toggleFullscreen} title="Toggle fullscreen">
        {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
      </Button>

      <Button variant="ghost" size="icon" className="relative">
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-orange-500 text-[10px] font-bold text-white flex items-center justify-center">
            {unread}
          </span>
        )}
      </Button>

      <ThemeToggle />

      <DropdownMenu>
        <DropdownMenuTrigger >
          <Button variant="ghost" className="gap-2 px-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-gradient-to-br from-blue-600 to-orange-500 text-white text-xs font-semibold">
                {user?.avatar}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-left">
              <div className="text-sm font-medium leading-tight">{user?.name}</div>
              <div className="text-[11px] text-muted-foreground capitalize">{user?.role.replace("_", " ").toLowerCase()}</div>
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>My Account</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem><User className="mr-2 h-4 w-4" /> Profile</DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/settings")}><Settings className="mr-2 h-4 w-4" /> Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-red-600" onClick={() => { logout(); router.push("/login"); }}>
            <LogOut className="mr-2 h-4 w-4" /> Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}