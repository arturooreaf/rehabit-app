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
import { Activity, CalendarDays, LogOut, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/features/auth/auth.store";
interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const { t } = useTranslation();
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
            {t("appName")}
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <Link to="/schedule">
                  <CalendarDays></CalendarDays>
                  {t("nav.schedule")}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <Link to="/patients">
                  <Users></Users>
                  {t("nav.patients")}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenuButton type="button" onClick={handleLogout}>
            <LogOut> </LogOut>
            {t("nav.logOut")}
          </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
      <main className="flex-1">{children}</main>
    </SidebarProvider>
  );
}
