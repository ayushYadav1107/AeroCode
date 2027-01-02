"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Bug, Code2, FlaskConical, LayoutDashboard, type LucideIcon, Settings, Target, UserRound, Zap } from "lucide-react";
import { Monkey } from "@/components/monkey";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

interface AppSidebarProps {
  playgrounds: { id: string; title: string }[];
  /** The name in the public address, for people who have one. */
  profile?: string;
}

export const TRAINING: [href: string, label: string, icon: LucideIcon][] = [
  ["/dashboard", "Overview", LayoutDashboard],
  ["/challenges", "Challenges", Bug],
  ["/practice", "Practice", Target],
  ["/speed-round", "Speed round", Zap],
  ["/guide", "Field guide", BookOpen],
  ["/create", "Make your own", FlaskConical],
];

export function AppSidebar({ playgrounds, profile }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link href="/" className="flex h-10 items-center gap-2 overflow-hidden px-1">
          <Monkey width={32} className="shrink-0" />
          <span className="text-lg font-extrabold tracking-tight group-data-[collapsible=icon]:hidden">AeroCode</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {TRAINING.map(([href, label, icon]) => (
              <NavItem key={href} href={href} label={label} icon={icon} />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Playgrounds</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <NavItem href="/dashboard/playgrounds" label="All playgrounds" icon={Code2} />
              {playgrounds.map(({ id, title }) => (
                <SidebarMenuItem key={id} className="group-data-[collapsible=icon]:hidden">
                  <SidebarMenuButton asChild>
                    <Link href={`/playground/${id}`} className="pl-8 text-muted-foreground">
                      <span>{title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {profile && <NavItem href={`/u/${profile}`} label="Public profile" icon={UserRound} />}
          <NavItem href="/dashboard/settings" label="Settings" icon={Settings} />
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function NavItem({ href, label, icon: Icon }: { href: string; label: string; icon: LucideIcon }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        className="h-9 data-active:font-semibold data-active:[&_svg]:text-brand-ink"
        tooltip={label}
        isActive={pathname === href || (pathname.startsWith("/guide/") && href === "/guide")}
      >
        <Link href={href} onClick={() => setOpenMobile(false)}>
          <Icon />
          <span>{label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
