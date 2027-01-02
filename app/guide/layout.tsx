import { currentUser } from "@/features/auth/actions";
import { Footer } from "@/features/home/components/footer";
import { Header } from "@/features/home/components/header";
import AppLayout from "../(app)/layout";

/** Open to everyone, and part of the app for people who are signed in. */
export default async function GuideLayout({ children }: { children: React.ReactNode }) {
  if (await currentUser()) return <AppLayout>{children}</AppLayout>;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-10">{children}</main>
      <Footer />
    </>
  );
}
