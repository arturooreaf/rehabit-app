import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenu,
  SidebarContent,
  SidebarFooter,
} from "@/shared/components/ui/sidebar";
import { Activity, CalendarDays, Users } from "lucide-react";
import { useAuthStore } from "@/features/auth/auth.store";
import { LogOut } from "lucide-react";
interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  function handleLogout() {
    logout();
    navigate("/login");
  }
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2 text-xl font-bold text-primary animate-in fade-in duration-500">
            <Activity className="size-6" />
            Rehabit
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <Link to="/schedule">
                  <CalendarDays></CalendarDays>
                  Schedule
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <Link to="/patients">
                  <Users></Users>
                  Patients
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenuButton type="button" onClick={handleLogout}>
            <LogOut> </LogOut>
            Log out
          </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
      <main className="flex-1">{children}</main>
    </SidebarProvider>
  );
}
