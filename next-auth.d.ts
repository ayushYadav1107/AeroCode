import type { UserRole } from "@/lib/generated/prisma/client";
import type { DefaultSession } from "next-auth";
import type {} from "next-auth/jwt";

export type ExtendedUser = DefaultSession["user"] & {
  role: UserRole;
};

declare module "next-auth" {
  interface Session {
    user: ExtendedUser;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: UserRole;
  }
}
