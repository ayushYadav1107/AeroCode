import { Footer } from "@/features/home/components/footer";
import { Header } from "@/features/home/components/header";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
