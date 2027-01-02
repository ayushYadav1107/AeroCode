import type { Monaco, OnMount } from "@monaco-editor/react";

type Model = NonNullable<ReturnType<Parameters<OnMount>[0]["getModel"]>>;
type Position = ReturnType<Parameters<OnMount>[0]["getPosition"]> & object;

/** The parts of Monaco's types used here. Its own are not exported through the loader. */
interface Token {
  isCancellationRequested: boolean;
  onCancellationRequested: (listener: () => void) => { dispose: () => void };
}

const PAUSE = 600;

interface Options {
  isEnabled: () => boolean;
  onBusy: (isBusy: boolean) => void;
}

/**
 * AI suggestions as the editor's own ghost text, so Tab, Escape and typing over
 * them work the way people expect. Returns a function that turns them off.
 */
export function registerInlineSuggestions(monaco: Monaco, { isEnabled, onBusy }: Options): () => void {
  const provideInlineCompletions = async (
    model: Model,
    position: Position,
    context: { triggerKind: number },
    token: Token,
  ) => {
    const isAutomatic = context.triggerKind === monaco.languages.InlineCompletionTriggerKind.Automatic;
    if (!isEnabled()) return { items: [] };

    // Wait for a pause in the typing. Ctrl+Space asks for one right away.
    if (isAutomatic) await new Promise((resolve) => setTimeout(resolve, PAUSE));
    if (token.isCancellationRequested) return { items: [] };

    const request = new AbortController();
    const listener = token.onCancellationRequested(() => request.abort());
    onBusy(true);
    try {
      const text = await askForSuggestion(model, position, request.signal);
      const { lineNumber, column } = position;
      const range = new monaco.Range(lineNumber, column, lineNumber, column);
      return { items: text ? [{ insertText: text, range }] : [] };
    } catch (error) {
      if (!request.signal.aborted) console.warn("No suggestion:", error);
      return { items: [] };
    } finally {
      listener.dispose();
      onBusy(false);
    }
  };

  const registration = monaco.languages.registerInlineCompletionsProvider(
    { pattern: "**" },
    { provideInlineCompletions, disposeInlineCompletions: () => {} },
  );
  return () => registration.dispose();
}

async function askForSuggestion(
  model: Model,
  position: Position,
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch("/api/code-suggestion", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileContent: model.getValue(),
      fileName: model.uri.path,
      cursorLine: position.lineNumber - 1,
      cursorColumn: position.column - 1,
      suggestionType: "completion",
    }),
    signal,
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  const { suggestion } = await response.json();
  return typeof suggestion === "string" ? suggestion.replaceAll("\r", "") : "";
}
