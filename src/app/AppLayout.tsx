import type { ReactNode } from "react";
import { NavLink, useMatch, useNavigate } from "react-router-dom";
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
  useSidebar,
} from "@/shared/components/ui/sidebar";
import { Activity, CalendarDays, LogOut, Users, type LucideIcon } from "lucide-react";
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
          <div className="flex items-center gap-2 text-xl font-bold text-primary motion-safe:animate-in fade-in duration-500">
            <Activity className="size-6" />
            {t("appName")}
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <NavItem to="/schedule" icon={CalendarDays} label={t("nav.schedule")} />
            <NavItem to="/patients" icon={Users} label={t("nav.patients")} />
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
        <header className="flex h-14 items-center gap-2 border-b px-6 lg:px-8">
          <SidebarTrigger />
          <span className="font-semibold text-primary md:hidden">{t("appName")}</span>
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

interface NavItemProps {
  to: string;
  icon: LucideIcon;
  label: string;
}

function NavItem({ to, icon: Icon, label }: NavItemProps) {
  // NavLink sets aria-current itself on the section and anything under it;
  // end: false gives the highlight that same answer
  const isActive = useMatch({ path: to, end: false }) !== null;
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive}>
        {/* On phones the menu is a drawer over the page, so it closes once a section is picked */}
        <NavLink to={to} onClick={() => setOpenMobile(false)}>
          <Icon />
          {label}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
