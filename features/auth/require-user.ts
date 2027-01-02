import { redirect } from "next/navigation";
import { currentUser } from "@/features/auth/actions";
import { SIGN_IN } from "@/routes";

/**
 * For server actions. They are public POST endpoints that anyone can call with
 * any id, so every query after this must also filter by the id it returns.
 */
export async function requireUserId(): Promise<string> {
  const user = await currentUser();
  if (!user?.id) throw new Error("You must be signed in");
  return user.id;
}

/**
 * For pages. The middleware only checks that the cookie is genuine, so this also
 * catches a cookie whose account has been deleted.
 */
export async function requirePageUser() {
  const user = await currentUser();
  if (!user?.id) redirect(SIGN_IN);
  return { ...user, id: user.id };
}
