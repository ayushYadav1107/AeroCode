import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { requirePageUser } from "@/features/auth/require-user";
import SettingsForm from "@/features/dashboard/components/settings-form";
import { DeleteAccount, PublicProfileForm } from "@/features/profile/profile-settings";
import { APP_URL } from "@/lib/app-url";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requirePageUser();
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  const suggestion = (user.name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" />

      <div className="space-y-6">
        <section className="flex items-center gap-4 rounded-lg border p-6">
          <Avatar className="size-12">
            <AvatarImage src={user.image ?? undefined} alt="" />
            <AvatarFallback>{(user.name ?? user.email ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium">{user.name ?? "Unnamed user"}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email ?? "No email on file"}</p>
          </div>
        </section>

        <section className="rounded-lg border p-6">
          <h2 className="text-lg font-bold tracking-tight">Public profile</h2>
          <p className="mb-5 text-sm text-muted-foreground">
            A page with your name, picture, streak and strengths that you can link from a CV. It&apos;s private until you
            turn it on, and it never shows your email or playgrounds. It also puts your name on the weekly speed round
            list.
          </p>
          <PublicProfileForm key={profile?.id} current={profile?.id} suggestion={suggestion} site={APP_URL} />
        </section>

        <SettingsForm />

        <section className="rounded-lg border p-6">
          <h2 className="text-lg font-bold tracking-tight">Delete account</h2>
          <p className="mb-5 text-sm text-muted-foreground">Removes your account and everything in it, right away.</p>
          <DeleteAccount />
        </section>
      </div>
    </div>
  );
}
