import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Monkey } from "@/components/monkey";
import { currentUser } from "@/features/auth/actions";
import { SignInButtons } from "@/features/auth/components/signin-form-client";
import { HOME, safePath } from "@/routes";

export const metadata: Metadata = { title: "Sign in" };

interface Props {
  searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[] }>;
}

export default async function SignInPage({ searchParams }: Props) {
  const { callbackUrl, error } = await searchParams;
  const returnTo = safePath(callbackUrl);
  if (await currentUser()) redirect(returnTo);

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col overflow-hidden bg-brand p-12 text-white lg:flex">
        <Link href="/" className="text-xl font-extrabold tracking-tight">
          AeroCode
        </Link>
        <p className="mt-24 max-w-md text-5xl leading-[1.05] font-bold tracking-tight text-balance">
          Something broke. Find out where.
        </p>
        <Monkey
          width={520}
          className="aero-peek absolute -right-10 -bottom-24 [filter:drop-shadow(0_0_1px_white)_drop-shadow(0_0_2px_white)]"
        />
      </section>

      <section className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="lg:hidden" aria-label="AeroCode home">
            <Monkey width={72} />
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">Sign in to AeroCode</h1>
          <p className="mt-2 mb-7 text-muted-foreground">
            {returnTo === HOME
              ? "Your progress, streak and playgrounds are saved to your account."
              : "You'll go straight back to what you were opening."}
          </p>
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              That sign-in didn&apos;t work. Try again, or use the other option.
            </p>
          )}
          <SignInButtons returnTo={returnTo} />
          <p className="mt-6 text-sm text-muted-foreground">
            New here? Signing in creates your account. We never see your password.{" "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
              What we store
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
