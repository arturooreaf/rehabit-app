import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenu,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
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
                  <CalendarDays />
                  {t("nav.schedule")}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <Link to="/patients">
                  <Users />
                  {t("nav.patients")}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenuButton type="button" onClick={handleLogout}>
            <LogOut />
            {t("nav.logOut")}
          </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        {/* Below 768px the sidebar is a closed drawer, so this button is the only way to navigate */}
        <header className="flex h-14 items-center gap-2 border-b px-4 sm:px-6">
          <SidebarTrigger />
          <span className="font-semibold text-primary md:hidden">{t("appName")}</span>
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
