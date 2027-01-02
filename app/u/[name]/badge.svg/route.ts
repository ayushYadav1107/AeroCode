import { plural } from "@/features/challenges/format";
import { getProfile } from "@/features/profile/load";

const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeXml = (text: string) => text.replace(/[&<>"]/g, (char) => escapes[char]);

/** A badge for a GitHub README, in the same size and shape as the usual ones. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const profile = await getProfile((await params).name);
  if (!profile) return new Response("Not found", { status: 404 });

  const label = "AeroCode";
  const value = `level ${profile.stats.level}, ${plural(profile.stats.solved, "bug")} found`;
  // The width can't be measured here, so the text is stretched to fit the space worked out for it.
  const [left, right] = [label, value].map((text) => Math.round(text.length * 6.1) + 12);
  const text = (content: string, x: number, width: number) =>
    `<text x="${x + width / 2}" y="14" textLength="${width - 12}" text-anchor="middle">${escapeXml(content)}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${left + right}" height="20" role="img" aria-label="${escapeXml(`${label}: ${value}`)}">
<clipPath id="r"><rect width="${left + right}" height="20" rx="3"/></clipPath>
<g clip-path="url(#r)"><rect width="${left}" height="20" fill="#333"/><rect x="${left}" width="${right}" height="20" fill="#d92d33"/></g>
<g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">${text(label, 0, left)}${text(value, left, right)}</g>
</svg>`;

  return new Response(svg, {
    // GitHub keeps its own copy for about this long too.
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
