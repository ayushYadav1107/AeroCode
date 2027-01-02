"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { readAnswer } from "@/lib/read-answer";
import { cn } from "@/lib/utils";
import type { CoachMessage } from "../../types";

interface CoachPanelProps {
  slug: string;
  chat: CoachMessage[];
  onChat: (chat: CoachMessage[]) => void;
  onAsk: () => void;
  /** The code and test results as they are right now. */
  context: () => { edits: Record<string, string>; results: string };
}

const STARTERS = ["Where should I start?", "What does the failing test tell me?", "How could I test my theory?"];

export function CoachPanel({ slug, chat, onChat, onAsk, context }: CoachPanelProps) {
  const [draft, setDraft] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [chat]);

  const ask = async (message: string) => {
    if (!message.trim() || isBusy) return;
    setIsBusy(true);
    setError(null);
    setDraft("");

    const asked: CoachMessage[] = [...chat, { role: "user", content: message.trim() }];
    onChat(asked);

    try {
      await readAnswer("/api/coach", { slug, message, ...context() }, (reply) =>
        onChat([...asked, { role: "assistant", content: reply }]),
      );
      onAsk();
    } catch (error) {
      console.error("Coach:", error);
      setError(error instanceof Error ? error.message : "The coach couldn't answer. Try again.");
      setDraft(message);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite">
        {chat.length === 0 && (
          <div>
            <h2 className="font-semibold">Stuck? Think it through with the coach</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              It sees the bug report, your code and the test results. It asks questions and won&apos;t give you the
              answer. Using it counts as one hint.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {STARTERS.map((starter) => (
                <Button key={starter} variant="outline" size="sm" disabled={isBusy} onClick={() => void ask(starter)}>
                  {starter}
                </Button>
              ))}
            </div>
          </div>
        )}

        {chat.map((message, i) => (
          <div
            key={i}
            className={cn(
              "w-fit max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
              message.role === "user" ? "ml-auto bg-brand text-white" : "bg-muted",
              "[&_code]:rounded [&_code]:bg-foreground/10 [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs [&_li]:ml-4 [&_li]:list-disc [&_p+*]:mt-2 [&_pre]:overflow-x-auto",
            )}
          >
            {message.role === "user" ? (
              <p className="whitespace-pre-line">{message.content}</p>
            ) : (
              <ReactMarkdown>{message.content}</ReactMarkdown>
            )}
          </div>
        ))}

        {isBusy && chat.at(-1)?.role === "user" && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Thinking...
          </p>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div ref={end} />
      </div>

      <form
        className="flex items-end gap-2 border-t p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(draft);
        }}
      >
        <Textarea
          aria-label="Message to the coach"
          placeholder="I think the problem is..."
          value={draft}
          maxLength={2000}
          rows={1}
          className="max-h-40 min-h-10 resize-none"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void ask(draft);
            }
          }}
        />
        <Button type="submit" variant="brand" size="icon-lg" aria-label="Send" disabled={isBusy || !draft.trim()}>
          <ArrowUp />
        </Button>
      </form>
    </div>
  );
}
