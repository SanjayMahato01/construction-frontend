import { SocketProvider } from "@/lib/socket/SocketProvider";
import { ProtectedLayout } from "./protected-layout";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedLayout>  
      <SocketProvider>{children}</SocketProvider>
      </ProtectedLayout>;
}