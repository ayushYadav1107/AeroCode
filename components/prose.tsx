/** Plain text in which `backticks` mark code. */
export function Prose({ children }: { children: string }) {
  return children.split(/`([^`\n]+)`/).map((part, i) =>
    i % 2 ? (
      <code key={i} className="rounded-sm bg-foreground/8 px-1 py-px font-mono text-[0.9em] break-words">
        {part}
      </code>
    ) : (
      part
    ),
  );
}
