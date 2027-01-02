import Image from "next/image";

/** The mascot: it breaks working code so you can find out where. Decorative, so it has no alt text. */
export function Monkey({ width, className }: { width: number; className?: string }) {
  return (
    <Image src="/logo.svg" alt="" loading="eager" width={width} height={Math.round((width * 395) / 523)} className={className} />
  );
}
