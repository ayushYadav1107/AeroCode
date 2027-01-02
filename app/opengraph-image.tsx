import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AeroCode: get good at finding out what's wrong";

/** The picture shown when someone shares a link to the site. */
export default async function Image() {
  const logo = await readFile(path.join(process.cwd(), "public/logo.svg"), "base64");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: 72,
          background: "#ffffff",
          color: "#09090b",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
          <div style={{ display: "flex", fontSize: 36, color: "#d92d33" }}>AeroCode</div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>
            Get good at finding out what&apos;s wrong
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/image doesn't work in here */}
        <img src={`data:image/svg+xml;base64,${logo}`} width={420} height={317} alt="" />
      </div>
    ),
    size,
  );
}
