import { Monkey } from "@/components/monkey";

/** A whole page with one thing to say, such as "not found". */
export function MessagePage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <Monkey width={140} />
      <h1 className="mt-6 text-4xl font-bold tracking-tight text-balance">{title}</h1>
      {children}
    </main>
  );
}
