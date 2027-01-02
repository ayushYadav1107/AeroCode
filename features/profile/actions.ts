"use server";

import { revalidatePath } from "next/cache";
import { signOut } from "@/auth";
import { requireUserId } from "@/features/auth/require-user";
import { db } from "@/lib/db";

/** Makes someone's results public at /u/<name>, or moves them to a new name. */
export async function publishProfile(name: string): Promise<{ name: string } | { error: string }> {
  const userId = await requireUserId();
  const id = String(name).trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(id)) {
    return { error: "Use 3 to 30 letters, numbers and dashes. Start and end with a letter or number." };
  }

  const taken = await db.profile.findUnique({ where: { id } });
  if (taken) return taken.userId === userId ? { name: id } : { error: "That name is taken." };

  try {
    await db.$transaction([
      db.profile.deleteMany({ where: { userId } }),
      db.profile.create({ data: { id, userId } }),
    ]);
  } catch (error) {
    // Someone else took it between the check and the save.
    if ((error as { code?: string }).code === "P2002") return { error: "That name is taken." };
    throw error;
  }
  revalidatePath("/dashboard", "layout");
  return { name: id };
}

export async function hideProfile(): Promise<void> {
  const userId = await requireUserId();
  await db.profile.deleteMany({ where: { userId } });
  revalidatePath("/dashboard", "layout");
}

/** Removes the account and everything that belongs to it. There is no way back. */
export async function deleteAccount(): Promise<void> {
  const userId = await requireUserId();
  await db.rateLimit.deleteMany({ where: { id: { endsWith: `:${userId}` } } });
  await db.user.delete({ where: { id: userId } });
  await signOut({ redirectTo: "/" });
}
