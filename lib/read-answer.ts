/** The browser's side of streamAnswer: calls `onText` with everything so far, each time more arrives. */
export async function readAnswer(url: string, body: unknown, onText: (text: string) => void): Promise<string> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok || !response.body) {
    const { error } = await response.json().catch(() => ({ error: null }));
    throw new Error(error ?? "The AI couldn't answer. Try again.");
  }

  let text = "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
}
