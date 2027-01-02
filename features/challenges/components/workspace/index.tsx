"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CloudAlert, FileCode2, Loader2, Lock, Play, RotateCcw, Timer } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useWebContainer } from "@/features/webContainers/hooks/useWebContainer";
import { cn } from "@/lib/utils";
import { startPractice } from "../../actions";
import { formatTime } from "../../format";
import { useAttempt } from "../../hooks/useAttempt";
import { useReplay } from "../../hooks/useReplay";
import type { Call, Step } from "../../libs/replay";
import { challengeFolder, runTests, writeFiles, type RunResult } from "../../libs/run-tests";
import { projectFiles } from "../../libs/test-project";
import type { AttemptState, Challenge } from "../../types";
import { DifficultyBadge, SkillBadge } from "../badges";
import { CoachPanel } from "./coach-panel";
import { CodeEditor } from "./code-editor";
import { Debrief } from "./debrief";
import { ReplayPanel } from "./replay-panel";
import { ReportPanel } from "./report-panel";
import { TestBar, TestResults } from "./test-results";

// xterm reads `self` when it is imported, which crashes the server render of this page.
const Terminal = dynamic(() => import("@/features/webContainers/components/terminal"), { ssr: false });

interface WorkspaceProps {
  challenge: Challenge;
  saved: AttemptState;
  author?: string;
  timeToBeat?: number;
  /** The next hand-written challenge. Practice bugs get another random one instead. */
  nextSlug?: string;
}

const WIDE = "(min-width: 1024px)";
const subscribeToWidth = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useIsWide = () =>
  useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );

export function Workspace({ challenge, saved, author, timeToBeat, nextSlug }: WorkspaceProps) {
  const { slug, files, testFile, skill } = challenge;
  const fileNames = Object.keys(files);

  const router = useRouter();
  const isWide = useIsWide();
  const { resolvedTheme } = useTheme();
  const { instance, error: containerError, restart } = useWebContainer();
  const work = useAttempt(slug, saved, instance !== null);
  const { attempt, latestRef, log, change, finish } = work;
  const isFixed = attempt.review !== null;

  const [activeFile, setActiveFile] = useState(fileNames[0]);
  const [line, setLine] = useState(1);
  const [pinned, setPinned] = useState<{ file: string; line: number } | null>(null);

  const [side, setSide] = useState<"report" | "coach">("report");
  const [bottom, setBottom] = useState<"tests" | "replay" | "output" | "terminal">("tests");
  const [terminalOpened, setTerminalOpened] = useState(false);
  const [view, setView] = useState<"side" | "code" | "bottom">("side");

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

  const run = useCallback(
    async ({ counts = true } = {}) => {
      if (!instance || busy.current) return;
      busy.current = true;
      hasRun.current = true;
      setIsRunning(true);
      setRunError(null);

      try {
        const outcome = await runTests(instance, challenge, latestRef.current.edits);
        setResult(outcome);
        // Not after leaving the page: the next one is already using this container.
        if (outcome.timedOut && isOpen.current) restart();

        if (counts) {
          const passing = outcome.tests.filter((test) => test.ok).length;
          change({ runs: latestRef.current.runs + 1 });
          log("run", outcome.timedOut ? "took too long" : `${passing} of ${outcome.tests.length} passing`);
        }
        if (outcome.passed && !latestRef.current.review) {
          await finish().then(
            () => {
              setSide("report");
              setView("side");
            },
            (error) => {
              console.error("Could not save the fix:", error);
              toast.error("Every test passes, but your fix couldn't be saved. Run the tests again.");
            },
          );
        }
      } catch (error) {
        console.error("Could not run the tests:", error);
        setRunError("The tests could not be started. Reload the page to try again.");
      } finally {
        busy.current = false;
        setIsRunning(false);
      }
    },
    [instance, challenge, latestRef, restart, change, log, finish, setSide, setView],
  );

  // Run once at the start, so the failing test is the first thing people see.
  useEffect(() => {
    if (!instance || hasRun.current) return;
    const timer = setTimeout(() => void run({ counts: false }));
    return () => clearTimeout(timer);
  }, [instance, run]);

  // Edits are saved as you type, so Ctrl+S is free to mean "check my work".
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

  // Keeps the files the terminal sees in step with the editor.
  useEffect(() => {
    if (!instance) return;
    const timer = setTimeout(() => {
      writeFiles(instance, challengeFolder(challenge), projectFiles(challenge, attempt.edits)).catch((error) =>
        console.error("Could not update the files:", error),
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [instance, challenge, attempt.edits]);

  const replaying = useReplay(instance, challenge, attempt.edits, restart);
  const { replay, step } = replaying;
  // Marks only make sense on the code they were recorded from.
  const showsReplay = replay !== null && !replaying.isStale && bottom === "replay";

  const goToStep = ({ calls, steps }: { calls: Call[]; steps: Step[] }, at: number) => {
    replaying.setAt(at);
    setActiveFile(calls[steps[at].call].file);
  };
  const recordTest = async (testName: string) => {
    setBottom("replay");
    log("replay", testName);
    const recorded = await replaying.record(testName);
    if (recorded) goToStep(recorded, 0);
  };

  const textOf = (file: string) => (file === testFile ? files[file] : (attempt.edits[file] ?? files[file]));
  const lineText = (file: string, line: number) => textOf(file).split("\n")[line - 1] ?? "";
  const isChanged = (file: string) => textOf(file) !== files[file];

  const resetFiles = () => {
    if (!window.confirm("Put every file back the way it was? Your time, hints and guesses stay.")) return;
    work.resetFiles();
  };

  const showBottom = (tab: typeof bottom) => {
    setBottom(tab);
    if (tab === "terminal") setTerminalOpened(true);
  };

  const sidePanel = (
    <div className="flex h-full min-h-0 flex-col">
      <PanelTabs
        label="Case"
        tabs={[
          ["report", isFixed ? "Debrief" : "Report"],
          ["coach", "Coach"],
        ]}
        active={side}
        onChange={setSide}
      />
      <div className={cn("min-h-0 flex-1 overflow-y-auto", side !== "report" && "hidden")}>
        {isFixed ? (
          <Debrief
            challenge={challenge}
            attempt={attempt}
            outcome={work.outcome}
            onTryAgain={async () => {
              await work.tryAgain();
              setPinned(null);
              void run({ counts: false });
            }}
            next={
              slug.startsWith("practice-")
                ? { label: "Another bug", go: () => startPractice(skill) }
                : nextSlug
                  ? { label: "Next challenge", go: () => router.push(`/challenges/${nextSlug}`) }
                  : { label: "All challenges", go: () => router.push("/challenges") }
            }
          />
        ) : (
          <ReportPanel
            challenge={challenge}
            attempt={attempt}
            author={author}
            timeToBeat={timeToBeat}
            place={{ file: activeFile, line }}
            canPin={activeFile !== testFile}
            onHint={work.showHint}
            onPin={async () => {
              const verdict = await work.pinLine(activeFile, line, textOf(activeFile));
              if (verdict === "right") setPinned({ file: activeFile, line });
              return verdict;
            }}
          />
        )}
      </div>
      <div className={cn("min-h-0 flex-1", side !== "coach" && "hidden")}>
        <CoachPanel
          slug={slug}
          chat={attempt.chat}
          onChat={(chat) => change({ chat })}
          onAsk={() => log("coach", "")}
          context={() => ({
            edits: latestRef.current.edits,
            results: (result?.tests ?? [])
              .map((test) => `${test.ok ? "PASS" : "FAIL"} ${test.name}${test.error ? `\n${test.error}` : ""}`)
              .join("\n"),
          })}
        />
      </div>
    </div>
  );

  const codePanel = (
    <div className="flex h-full min-h-0 flex-col">
      <nav className="flex shrink-0 overflow-x-auto border-b bg-muted/40" aria-label="Files">
        {fileNames.map((file) => (
          <button
            key={file}
            type="button"
            aria-current={file === activeFile}
            onClick={() => setActiveFile(file)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 border-r border-b-2 border-b-transparent px-3.5 py-2 font-mono text-xs text-muted-foreground hover:text-foreground",
              file === activeFile && "border-b-brand bg-background text-foreground",
            )}
          >
            {file === testFile ? <Lock className="size-3" aria-label="Read-only" /> : <FileCode2 className="size-3" />}
            {file}
            {isChanged(file) && <span className="size-1.5 rounded-full bg-brand" role="img" aria-label="Edited" />}
          </button>
        ))}
      </nav>
      <div className="min-h-0 flex-1">
        <CodeEditor
          path={`challenges/${slug}/${activeFile}`}
          value={textOf(activeFile)}
          readOnly={activeFile === testFile || isFixed}
          onChange={(text) => work.edit(activeFile, text)}
          onLine={setLine}
          pinned={pinned?.file === activeFile ? pinned.line : undefined}
          ran={showsReplay ? replaying.ran[activeFile] : undefined}
          now={
            showsReplay && step && replaying.file === activeFile
              ? { line: step.line, values: valuesFor(step, lineText(activeFile, step.line)) }
              : undefined
          }
        />
      </div>
    </div>
  );

  const bottomPanel = (
    <div className="flex h-full min-h-0 flex-col">
      <PanelTabs
        label="Results"
        tabs={[
          ["tests", "Tests"],
          ["replay", "Replay"],
          ["output", "Output"],
          ["terminal", "Terminal"],
        ]}
        active={bottom}
        onChange={showBottom}
      >
        {result && <TestBar tests={result.tests} className="ml-auto min-w-0 pr-3" />}
      </PanelTabs>
      <div className={cn("min-h-0 flex-1 overflow-y-auto", bottom !== "tests" && "hidden")} aria-live="polite">
        <TestResults
          result={result}
          error={containerError ?? runError}
          isRunning={isRunning}
          isStarting={!instance}
          onReplay={(testName) => void recordTest(testName)}
        />
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto", bottom !== "replay" && "hidden")}>
        <ReplayPanel
          state={replaying}
          tests={result?.tests ?? []}
          lineText={lineText}
          onRecord={(testName) => void recordTest(testName)}
          onGo={(at) => goToStep(replay!, at)}
        />
      </div>
      <pre className={cn("min-h-0 flex-1 overflow-auto p-4 font-mono text-xs", bottom !== "output" && "hidden")}>
        {result?.output.trim() || "Anything your code prints with console.log shows up here."}
      </pre>
      {terminalOpened && (
        <div className={cn("min-h-0 flex-1", bottom !== "terminal" && "hidden")}>
          <Terminal
            webContainerInstance={instance}
            shellIn={challengeFolder(challenge)}
            theme={resolvedTheme === "light" ? "light" : "dark"}
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href={slug.startsWith("practice-") ? "/practice" : "/challenges"} aria-label="Back">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="min-w-0 truncate font-semibold">{challenge.title}</h1>
        <span className="hidden items-center gap-3 md:flex">
          <SkillBadge skill={skill} />
          <DifficultyBadge difficulty={challenge.difficulty} />
        </span>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {work.saveState === "failed" && (
            <span role="status" className="flex items-center gap-1.5 text-xs text-destructive">
              <CloudAlert className="size-4" />
              <span className="hidden sm:inline">Not saved, trying again</span>
            </span>
          )}
          <Clock clockRef={work.clockRef} stopped={isFixed ? attempt.seconds : undefined} />
          <span className="hidden sm:block">
            <ThemeToggle />
          </span>
          {!isFixed && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Reset files"
              title="Reset files"
              disabled={isRunning || Object.keys(attempt.edits).length === 0}
              onClick={resetFiles}
            >
              <RotateCcw />
            </Button>
          )}
          <Button variant="brand" title="Ctrl+S" disabled={!instance || isRunning} onClick={() => void run()}>
            {isRunning ? <Loader2 className="animate-spin" /> : <Play />}
            Run tests
          </Button>
        </div>
      </header>

      {isWide ? (
        <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize="32%" minSize="22%" className="min-w-0">
            {sidePanel}
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="68%" minSize="40%" className="min-w-0">
            <ResizablePanelGroup orientation="vertical">
              <ResizablePanel defaultSize="62%" minSize="25%" className="min-h-0">
                {codePanel}
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel defaultSize="38%" minSize="15%" className="min-h-0">
                {bottomPanel}
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <>
          {/* Hidden rather than removed, so the editor and terminal keep their state. The editor's
              scrollbar makes itself visible again, so it takes both. */}
          <div className="relative min-h-0 flex-1">
            {(
              [
                ["side", sidePanel],
                ["code", codePanel],
                ["bottom", bottomPanel],
              ] as const
            ).map(([id, panel]) => (
              <div key={id} className={cn("absolute inset-0", view !== id && "invisible opacity-0")}>
                {panel}
              </div>
            ))}
          </div>
          <nav className="grid shrink-0 grid-cols-3 border-t" aria-label="Panels">
            {(
              [
                ["side", isFixed ? "Debrief" : "Report"],
                ["code", "Code"],
                ["bottom", "Tests"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-current={view === id}
                onClick={() => setView(id)}
                className={cn(
                  "border-t-2 border-transparent py-3 text-sm font-medium text-muted-foreground",
                  view === id && "border-brand text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}

/** What to write next to the line: its result, or the variables it mentions. */
function valuesFor({ type, value = "", vars }: Step, text: string): string {
  if (type !== "line") return `${type === "return" ? "returns" : "throws"} ${value.split("\n")[0]}`.slice(0, 120);
  const mentioned: string[] = text.match(/(this\.)?#?[\w$]+/g) ?? [];
  return Object.entries(vars)
    .filter(([name]) => mentioned.includes(name))
    .map(([name, value]) => `${name} = ${value.length > 48 ? `${value.slice(0, 48)}…` : value}`)
    .join("   ");
}

function PanelTabs<T extends string>({
  label,
  tabs,
  active,
  onChange,
  children,
}: {
  label: string;
  tabs: [id: T, label: string][];
  active: T;
  onChange: (id: T) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex shrink-0 items-center border-b bg-muted/40" role="group" aria-label={label}>
      {tabs.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === active}
          onClick={() => onChange(id)}
          className={cn(
            "shrink-0 border-b-2 border-transparent px-3 py-2 text-sm sm:px-4 font-medium text-muted-foreground hover:text-foreground",
            id === active && "border-brand text-foreground",
          )}
        >
          {text}
        </button>
      ))}
      {children}
    </div>
  );
}

/** On its own, so a tick each second doesn't redraw the whole workspace. */
function Clock({ clockRef, stopped }: { clockRef: React.RefObject<number>; stopped?: number }) {
  const [seconds, setSeconds] = useState(stopped ?? 0);

  useEffect(() => {
    const show = () => setSeconds(clockRef.current);
    const first = setTimeout(show);
    const interval = setInterval(show, 500);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [clockRef]);

  return (
    <span className="flex items-center gap-1.5 font-mono text-sm tabular-nums" aria-label="Time spent" role="timer">
      <Timer className="size-4 text-muted-foreground" />
      {formatTime(stopped ?? seconds)}
    </span>
  );
}
