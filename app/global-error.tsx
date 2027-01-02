"use client";

/** Only used when the root layout itself fails, so it can't rely on any of our styles. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32 }}>
        <h1>This one is our bug</h1>
        <p>AeroCode could not load. Your saved work is safe.</p>
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
