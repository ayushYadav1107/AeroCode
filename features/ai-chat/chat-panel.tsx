"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, FileCode2, Loader2, Paperclip, Trash2, X } from "lucide-react";
import { useTheme } from "next-themes";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { readAnswer } from "@/lib/read-answer";
import { cn } from "@/lib/utils";
import { clearChatHistory, getChatHistory, saveChatMessage } from "./actions";
import { CodeBlock } from "./code-block";
import { normalizeCodeFences } from "./normalize-code-fences";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatFile {
  name: string;
  content: string;
}

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  playgroundId: string;
  activeFile?: ChatFile & { language: string };
  onInsertCode: (code: string) => void;
}

const STARTERS = ["Explain this file", "Look for bugs in this file", "How could this be simpler?"];
const MAX_ATTACHMENT = 200_000;

export function ChatPanel({ isOpen, onClose, playgroundId, activeFile, onInsertCode }: ChatPanelProps) {
  const isDark = useTheme().resolvedTheme !== "light";
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [attached, setAttached] = useState<ChatFile[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isCurrent = true;
    void getChatHistory(playgroundId).then((saved) => {
      // Don't replace a conversation that started while this was loading.
      if (isCurrent) setMessages((messages) => (messages.length > 0 ? messages : saved));
    });
    return () => {
      isCurrent = false;
    };
  }, [playgroundId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, isOpen]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || isBusy) return;

    const history = messages;
    const asked: Message[] = [...history, { role: "user", content: message }];
    const files = [...(activeFile ? [{ name: activeFile.name, content: activeFile.content }] : []), ...attached];
    setMessages(asked);
    setDraft("");
    setError(null);
    setIsBusy(true);

    try {
      const answer = await readAnswer("/api/chat", { message, history, files }, (content) =>
        setMessages([...asked, { role: "assistant", content }]),
      );
      setAttached([]);
      await saveChatMessage(playgroundId, "user", message);
      await saveChatMessage(playgroundId, "assistant", answer);
    } catch (error) {
      console.error("Chat:", error);
      setError(error instanceof Error ? error.message : "The AI couldn't answer. Try again.");
      setDraft(message);
    } finally {
      setIsBusy(false);
    }
  };

  const attach = async (files: File[]) => {
    const readable = files.filter((file) => file.size <= MAX_ATTACHMENT);
    if (readable.length < files.length) setError("Files over 200 KB were left out.");
    const loaded = await Promise.all(readable.map(async (file) => ({ name: file.name, content: await file.text() })));
    setAttached((current) => [...current, ...loaded].slice(0, 5));
  };

  const clear = () => {
    setMessages([]);
    void clearChatHistory(playgroundId);
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()} modal={false}>
      {/* Stays open while you work in the editor next to it. */}
      <SheetContent
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
        onInteractOutside={(event) => event.preventDefault()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void attach([...event.dataTransfer.files]);
        }}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b pr-12 pl-4">
          <SheetTitle>Chat</SheetTitle>
          <SheetDescription className="sr-only">Ask about the code you have open</SheetDescription>
          {messages.length > 0 && (
            <Button variant="ghost" size="sm" className="ml-auto" disabled={isBusy} onClick={clear}>
              <Trash2 />
              Clear
            </Button>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && (
            <div>
              <p className="text-muted-foreground">
                {activeFile
                  ? `Ask anything about ${activeFile.name}. It's sent along with your question.`
                  : "Ask anything, or open a file to ask about it."}
              </p>
              {activeFile && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {STARTERS.map((starter) => (
                    <Button key={starter} variant="outline" size="sm" onClick={() => void send(starter)}>
                      {starter}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}

          {messages.map((message, i) =>
            message.role === "user" ? (
              <p
                key={i}
                className="ml-auto w-fit max-w-[90%] rounded-2xl bg-brand px-3.5 py-2 whitespace-pre-line text-white"
              >
                {message.content}
              </p>
            ) : (
              <div
                key={i}
                className="leading-relaxed [&_li]:ml-5 [&_ol]:list-decimal [&_p+*]:mt-2 [&_table]:block [&_table]:overflow-x-auto [&_ul]:list-disc"
              >
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    pre: ({ children }) => <>{children}</>,
                    code: ({ children, className }) => {
                      const code = String(children);
                      // A block always ends with a line break and inline code never does.
                      return code.includes("\n") ? (
                        <CodeBlock
                          code={code.replace(/\n$/, "")}
                          language={/language-(\w+)/.exec(className ?? "")?.[1] ?? "text"}
                          isDark={isDark}
                          onInsert={onInsertCode}
                        />
                      ) : (
                        <code className="rounded bg-muted px-1 font-mono text-xs">{code}</code>
                      );
                    },
                  }}
                >
                  {normalizeCodeFences(message.content, activeFile?.language)}
                </ReactMarkdown>
              </div>
            ),
          )}

          {isBusy && messages.at(-1)?.role === "user" && (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Thinking...
            </p>
          )}
          {error && <p className="text-destructive">{error}</p>}
          <div ref={end} />
        </div>

        <form
          className="shrink-0 border-t p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
        >
          <ul className="mb-2 flex flex-wrap gap-1.5 text-xs empty:hidden">
            {activeFile && <FileChip name={activeFile.name} note="open" />}
            {attached.map((file, i) => (
              <FileChip key={i} name={file.name} onRemove={() => setAttached(attached.filter((_, j) => j !== i))} />
            ))}
          </ul>
          <div className="flex items-end gap-2">
            <Textarea
              aria-label="Message"
              placeholder="Ask about your code"
              value={draft}
              maxLength={8000}
              rows={1}
              className="max-h-48 min-h-9 resize-none"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(draft);
                }
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="Attach files"
              onClick={() => picker.current?.click()}
            >
              <Paperclip />
            </Button>
            <Button type="submit" variant="brand" size="icon-lg" aria-label="Send" disabled={isBusy || !draft.trim()}>
              <ArrowUp />
            </Button>
          </div>
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            onChange={(event) => {
              void attach([...(event.target.files ?? [])]);
              event.target.value = "";
            }}
          />
        </form>
      </SheetContent>
    </Sheet>
  );
}

function FileChip({ name, note, onRemove }: { name: string; note?: string; onRemove?: () => void }) {
  return (
    <li className={cn("flex max-w-56 items-center gap-1.5 rounded-md bg-muted py-1 pl-2", onRemove ? "pr-1" : "pr-2")}>
      <FileCode2 className="size-3 shrink-0" />
      <span className="truncate font-mono">{name}</span>
      {note && <span className="text-muted-foreground">{note}</span>}
      {onRemove && (
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="rounded-sm p-0.5 hover:bg-background">
          <X className="size-3" />
        </button>
      )}
    </li>
  );
}
