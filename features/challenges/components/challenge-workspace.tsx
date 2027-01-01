"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Editor from "@monaco-editor/react";
import { useTheme } from "next-themes";
import {
  ArrowLeft,
  Check,
  CircleCheck,
  CircleX,
  Copy,
  Lightbulb,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { configureMonaco, defaultEditorOptions } from "@/features/playground/libs/editor-config";
import { useWebContainer } from "@/features/webContainers/hooks/useWebContainer";
import { cn } from "@/lib/utils";
import {
  formatHints,
  formatTime,
  NEW_PROGRESS,
  useChallengeProgress,
} from "../hooks/useChallengeProgress";
import { runTests, TIMEOUT_SECONDS, type RunResult } from "../libs/run-tests";
import type { Challenge, TestResult } from "../types";
import { DifficultyBadge } from "./difficulty-badge";

interface ChallengeWorkspaceProps {
  challenge: Challenge;
  nextSlug?: string;
  timeToBeat?: number;
}

export function ChallengeWorkspace({ challenge, nextSlug, timeToBeat }: ChallengeWorkspaceProps) {
  const { slug, files, testFile, hints } = challenge;
  const fileNames = Object.keys(files);

  const { resolvedTheme } = useTheme();
  const { instance, error: containerError, restart } = useWebContainer();

  const progress = useChallengeProgress((state) => state.bySlug[slug]) ?? NEW_PROGRESS;
  const update = useChallengeProgress((state) => state.update);
  const reset = useChallengeProgress((state) => state.reset);
  const { solved } = progress;

  const [activeFile, setActiveFile] = useState(fileNames[0]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const busy = useRef(false);
  const hasRun = useRef(false);
  const isOpen = useRef(false);

  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    if (!instance || busy.current) return;
    busy.current = true;
    hasRun.current = true;
    setIsRunning(true);
    setRunError(null);

    try {
      // Read from the store so a run always uses the latest keystroke.
      const edits = useChallengeProgress.getState().bySlug[slug]?.edits ?? {};
      const outcome = await runTests(instance, challenge, edits);
      setResult(outcome);
      // Not after leaving the page: the next one is already using this container.
      if (outcome.timedOut && isOpen.current) restart();
      if (outcome.passed) {
        update(slug, (p) => (p.solved ? {} : { solved: { seconds: p.seconds, hints: p.hints } }));
      }
    } catch (error) {
      console.error("Could not run the tests:", error);
      setRunError("The tests could not be started. Reload the page to try again.");
    } finally {
      busy.current = false;
      setIsRunning(false);
    }
  }, [instance, challenge, slug, update, restart]);

  // Run once at the start, so the failing test is the first thing people see.
  useEffect(() => {
    if (!instance || hasRun.current) return;
    const timer = setTimeout(() => void run());
    return () => clearTimeout(timer);
  }, [instance, run]);

  // The clock only counts while the page can be used and is in view.
  useEffect(() => {
    if (!instance || solved) return;
    const interval = setInterval(() => {
      if (!document.hidden) update(slug, (p) => ({ seconds: p.seconds + 1 }));
    }, 1000);
    return () => clearInterval(interval);
  }, [instance, solved, slug, update]);

  // Edits are kept as you type, so Ctrl+S is free to mean "check my work".
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void run();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [run]);

  const startOver = () => {
    if (!window.confirm("Start over? This clears your edits, hints and time for this challenge.")) {
      return;
    }
    reset(slug);
    void run();
  };

  const copyResult = async () => {
    if (!solved) return;
    const url = `${window.location.origin}/challenges/${slug}?beat=${Math.max(1, solved.seconds)}`;
    const text = `I fixed "${challenge.title}" on AeroCode in ${formatTime(solved.seconds)} with ${formatHints(solved.hints)}. Can you beat it?\n${url}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Result copied");
    } catch {
      toast.error("Could not copy the result");
    }
  };

  const isTestFile = activeFile === testFile;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/challenges" aria-label="All challenges">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="font-semibold">{challenge.title}</h1>
        <DifficultyBadge difficulty={challenge.difficulty} />

        <div className="ml-auto flex items-center gap-2">
          <span
            className="mr-2 flex items-center gap-1.5 font-mono text-sm tabular-nums"
            aria-label="Time spent"
          >
            <Timer className="size-4 text-muted-foreground" />
            {formatTime(solved?.seconds ?? progress.seconds)}
          </span>
          <ThemeToggle />
          <Button variant="outline" onClick={startOver} disabled={isRunning}>
            <RotateCcw />
            Start over
          </Button>
          <Button
            variant="brand"
            onClick={() => void run()}
            disabled={!instance || isRunning}
            title="Ctrl+S"
          >
            {isRunning ? <Loader2 className="animate-spin" /> : <Play />}
            Run tests
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(320px,400px)_1fr]">
        <aside className="min-w-0 space-y-7 border-r p-5 lg:overflow-y-auto">
          {solved && (
            <section className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <h2 className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
                <CircleCheck className="size-5" />
                Fixed in {formatTime(solved.seconds)} with {formatHints(solved.hints)}
              </h2>
              <p className="mt-2 text-sm leading-relaxed">{challenge.explanation}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => void copyResult()}>
                  <Copy />
                  Copy result
                </Button>
                <Button variant="brand" asChild>
                  <Link href={nextSlug ? `/challenges/${nextSlug}` : "/challenges"}>
                    {nextSlug ? "Next challenge" : "All challenges"}
                  </Link>
                </Button>
              </div>
            </section>
          )}

          {timeToBeat && !solved && (
            <p className="rounded-lg border border-[#E93F3F]/40 bg-[#E93F3F]/10 px-3 py-2 text-sm">
              Time to beat: <strong className="tabular-nums">{formatTime(timeToBeat)}</strong>
            </p>
          )}

          <section>
            <h2 className="text-sm font-semibold">Bug report</h2>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              {challenge.report}
            </p>
          </section>

          <section aria-live="polite">
            <h2 className="text-sm font-semibold">Tests</h2>
            <Results
              result={result}
              error={containerError ?? runError}
              status={
                instance
                  ? "Running the tests. The first run takes the longest."
                  : "Starting Node in your browser..."
              }
            />
          </section>

          <section>
            <h2 className="text-sm font-semibold">Hints</h2>
            {progress.hints > 0 && (
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                {hints.slice(0, progress.hints).map((hint) => (
                  <li key={hint}>{hint}</li>
                ))}
              </ol>
            )}
            {progress.hints < hints.length && (
              <Button
                variant="outline"
                className="mt-3"
                onClick={() => update(slug, (p) => ({ hints: p.hints + 1 }))}
              >
                <Lightbulb />
                Show hint {progress.hints + 1} of {hints.length}
              </Button>
            )}
          </section>
        </aside>

        <main className="flex h-[70vh] min-w-0 flex-col border-t lg:h-auto lg:min-h-0 lg:border-t-0">
          <nav className="flex overflow-x-auto border-b" aria-label="Files">
            {fileNames.map((file) => (
              <button
                key={file}
                type="button"
                aria-current={file === activeFile}
                onClick={() => setActiveFile(file)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-4 py-2 font-mono text-xs text-muted-foreground hover:text-foreground",
                  file === activeFile && "border-[#E93F3F] text-foreground",
                )}
              >
                {file === testFile && <Lock className="size-3" aria-label="Read-only" />}
                {file}
                {file in progress.edits && progress.edits[file] !== files[file] && (
                  <span className="size-1.5 rounded-full bg-[#E93F3F]" aria-label="Edited" />
                )}
              </button>
            ))}
          </nav>

          <div className="min-h-0 flex-1">
            <Editor
              path={`file:///challenges/${slug}/${activeFile}`}
              language="javascript"
              value={isTestFile ? files[activeFile] : (progress.edits[activeFile] ?? files[activeFile])}
              onChange={(value) => {
                if (isTestFile) return;
                update(slug, (p) => ({ edits: { ...p.edits, [activeFile]: value ?? "" } }));
              }}
              beforeMount={(monaco) => configureMonaco(monaco)}
              theme={resolvedTheme === "light" ? "modern-light" : "modern-dark"}
              options={{
                ...(defaultEditorOptions as object),
                minimap: { enabled: false },
                readOnly: isTestFile,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
}

function Results({
  result,
  error,
  status,
}: {
  result: RunResult | null;
  error: string | null;
  status: string;
}) {
  if (error) return <p className="mt-2 text-sm whitespace-pre-line text-destructive">{error}</p>;

  if (!result) {
    return (
      <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {status}
      </p>
    );
  }

  const passed = result.tests.filter((test) => test.ok).length;
  const output = result.output.trim();

  return (
    <div className="mt-2 space-y-3 text-sm">
      {result.timedOut ? (
        <p className="text-destructive">
          Stopped after {TIMEOUT_SECONDS} seconds. Look for a loop that never ends. If there isn&apos;t
          one, run the tests again.
        </p>
      ) : result.tests.length === 0 ? (
        <p className="text-destructive">The code stopped before any test could run.</p>
      ) : (
        <p className="text-muted-foreground">
          {passed} of {result.tests.length} passing
        </p>
      )}

      <ul className="space-y-2">
        {result.tests.map((test) => (
          <ResultRow key={test.name} test={test} />
        ))}
      </ul>

      {output && (
        <div>
          <h3 className="text-xs font-semibold text-muted-foreground">Output</h3>
          <pre className="mt-1 max-h-60 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs">
            {output}
          </pre>
        </div>
      )}
    </div>
  );
}

function ResultRow({ test }: { test: TestResult }) {
  return (
    <li>
      <div className="flex items-start gap-2">
        {test.ok ? (
          <Check className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Passed" />
        ) : (
          <CircleX className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" aria-label="Failed" />
        )}
        <span>{test.name}</span>
      </div>
      {test.error && (
        <pre className="mt-1.5 ml-6 max-h-52 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs">
          {test.error}
        </pre>
      )}
    </li>
  );
}
