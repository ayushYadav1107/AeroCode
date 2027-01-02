export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">{children}</p>}
    </header>
  );
}
