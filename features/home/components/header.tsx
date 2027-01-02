import Link from "next/link";
import { Monkey } from "@/components/monkey";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import UserButton from "@/features/auth/components/user-button";

const LINKS = [
  ["/challenges", "Challenges"],
  ["/practice", "Practice"],
  ["/guide", "Field guide"],
  ["/dashboard/playgrounds", "Playgrounds"],
];

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5">
        <Link href="/" className="mr-4 flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <Monkey width={40} />
          AeroCode
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <UserButton />
        </div>
      </div>
    </header>
  );
}
