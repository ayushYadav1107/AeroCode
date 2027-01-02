import Link from "next/link";

const LINKS = [
  ["/challenges", "Challenges"],
  ["/practice", "Practice"],
  ["/speed-round", "Speed round"],
  ["/guide", "Field guide"],
  ["/create", "Make your own"],
  ["/dashboard/playgrounds", "Playgrounds"],
  ["/privacy", "Privacy"],
  ["https://github.com/ayushYadav1107/aerocode", "Source code"],
];

export function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-8 text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} AeroCode</p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-foreground">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
