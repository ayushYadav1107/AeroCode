import { ImageResponse } from "next/og";
import { getProfile } from "@/features/profile/load";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Debugging profile on AeroCode";

/** The picture shown when someone shares their profile link. */
export default async function Image({ params }: { params: Promise<{ name: string }> }) {
  const profile = await getProfile((await params).name);
  const stats = profile?.stats;
  const figures = stats
    ? [
        [stats.solved, "bugs fixed"],
        [stats.accuracy === null ? "–" : `${Math.round(stats.accuracy * 100)}%`, "found on the first guess"],
        [stats.longestStreak, "days in a row at best"],
      ]
    : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#d92d33",
          color: "white",
        }}
      >
        <div style={{ display: "flex", fontSize: 32 }}>AeroCode</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700 }}>{profile?.name ?? "Profile not found"}</div>
          {stats && <div style={{ display: "flex", fontSize: 36 }}>{`Level ${stats.level}, ${stats.points} points`}</div>}
        </div>
        <div style={{ display: "flex", gap: 80 }}>
          {figures.map(([value, label]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 72, fontWeight: 700 }}>{String(value)}</div>
              <div style={{ display: "flex", fontSize: 28 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
