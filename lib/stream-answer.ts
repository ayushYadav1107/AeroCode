import { AIError, type ChatMessage, groqStream } from "@/lib/groq";

/** Sends an AI answer as plain text while it is being written. `onDone` gets the whole answer. */
export async function streamAnswer(
  messages: ChatMessage[],
  options: { temperature: number; maxTokens: number },
  onDone?: (answer: string) => Promise<unknown>,
): Promise<Response> {
  const parts = groqStream(messages, options);

  // Wait for the first piece, so a failure can still become a proper error response.
  let first: IteratorResult<string>;
  try {
    first = await parts.next();
  } catch (error) {
    if (!(error instanceof AIError)) console.error("AI request failed:", error);
    const message = error instanceof AIError ? error.message : "The AI couldn't answer. Try again.";
    return Response.json({ error: message }, { status: 502 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let answer = "";
      const send = (part: string) => {
        answer += part;
        controller.enqueue(encoder.encode(part));
      };
      try {
        if (!first.done) send(first.value);
        for await (const part of parts) send(part);
        if (answer) await onDone?.(answer);
        controller.close();
      } catch (error) {
        console.error("AI answer stopped early:", error);
        controller.error(error);
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
