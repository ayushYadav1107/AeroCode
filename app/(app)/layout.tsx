import { cookies } from "next/headers";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { TooltipProvider } from "@/components/ui/tooltip";
import UserButton from "@/features/auth/components/user-button";
import { requirePageUser } from "@/features/auth/require-user";
import { challengeTitles } from "@/features/challenges/libs/load";
import { AppSidebar } from "@/features/dashboard/app-sidebar";
import { CommandMenu } from "@/features/dashboard/command-menu";
import { db } from "@/lib/db";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  const [cookieStore, challenges, playgrounds, profile] = await Promise.all([
    cookies(),
    challengeTitles(),
    db.playground.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true },
    }),
    db.profile.findUnique({ where: { userId: user.id }, select: { id: true } }),
  ]);

  return (
    <SidebarProvider defaultOpen={cookieStore.get("sidebar_state")?.value !== "false"}>
      <TooltipProvider>
        <AppSidebar playgrounds={playgrounds} profile={profile?.id} />
        <SidebarInset className="min-w-0">
          <div className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
            <SidebarTrigger />
            <CommandMenu challenges={challenges} playgrounds={playgrounds} />
            <span className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <UserButton />
            </span>
          </div>
          <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">{children}</div>
        </SidebarInset>
      </TooltipProvider>
    </SidebarProvider>
  );
}
