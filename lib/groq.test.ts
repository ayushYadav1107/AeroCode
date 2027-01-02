// run: npm test
import assert from "node:assert/strict";
import test from "node:test";
import { readEvents } from "./groq";

test("puts a streamed answer back together, however it is cut up", async () => {
  const event = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
  const bytes = new TextEncoder().encode(
    `data: {"choices":[{"delta":{"role":"assistant"}}]}\n\n${event("Héllo ")}${event("wörld")}data: [DONE]\n\n`,
  );

  for (const size of [1, 7, 1000]) {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
        controller.close();
      },
    });
    let text = "";
    for await (const part of readEvents(body)) text += part;
    assert.equal(text, "Héllo wörld");
  }
});
