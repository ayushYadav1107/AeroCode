"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, PencilLine, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Monkey } from "@/components/monkey";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useWebContainer } from "@/features/webContainers/hooks/useWebContainer";
import { cn } from "@/lib/utils";
import { shareChallenge } from "../../actions";
import { diffLines } from "../../libs/diff-lines";
import { RULES } from "../../libs/plant-bug";
import { type CaughtBug, isEndless, runOwn, searchBugs } from "../../libs/search-bugs";
import { SKILL_IDS, SKILLS, type Skill } from "../../skills";
import type { Difficulty, TestResult } from "../../types";
import { Diff } from "../diff";
import { CodeEditor } from "../workspace/code-editor";
import { TestResults } from "../workspace/test-results";
import { EXAMPLE } from "./example";

type FileId = "code" | "tests" | "broken";

interface Details {
  title: string;
  report: string;
  explanation: string;
  skill: Skill;
  difficulty: Difficulty;
}

/** A broken version that the tests are known to catch. */
interface Ready {
  broken: string;
  failing: number;
  total: number;
}

const EMPTY: Details = { title: "", report: "", explanation: "", skill: "logic", difficulty: "Medium" };

async function draft(kind: "tests" | "report", code: string, fileName: string): Promise<string> {
  const response = await fetch("/api/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, code, fileName }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "The draft failed. Try again.");
  return data.text;
}

const asDiff = (before: string, after: string) =>
  diffLines(before, after)
    .map(({ type, text }) => `${{ same: " ", removed: "-", added: "+" }[type]} ${text}`)
    .join("\n");

export function Creator() {
  const router = useRouter();
  const { instance, error: containerError, restart } = useWebContainer();

  const [fileName, setFileName] = useState(EXAMPLE.fileName);
  const [texts, setTexts] = useState({ code: EXAMPLE.code, tests: EXAMPLE.tests, broken: "" });
  const [open, setOpen] = useState<FileId>("code");
  const [hasOwnBug, setHasOwnBug] = useState(false);

  const [busy, setBusy] = useState<"search" | "check" | "tests" | "report" | "share" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [failed, setFailed] = useState<TestResult[]>([]);
  const [caught, setCaught] = useState<CaughtBug[]>([]);
  const [tried, setTried] = useState(0);
  const [ready, setReady] = useState<Ready | null>(null);
  const [details, setDetails] = useState(EMPTY);
  const [link, setLink] = useState<string | null>(null);

  const stop = useRef<AbortController>(undefined);
  useEffect(() => () => stop.current?.abort(), []);

  const project = { fileName, code: texts.code, tests: texts.tests };
  const nameIsValid = /^[\w-]{1,60}\.js$/.test(fileName);

  /** Any change to the code makes the earlier checks worthless. */
  const write = (file: FileId, text: string) => {
    stop.current?.abort();
    setTexts((texts) => ({ ...texts, [file]: text }));
    setReady(null);
    setCaught([]);
    setTried(0);
    setFailed([]);
    setProblem(null);
    setLink(null);
  };

  const attempt = async (what: NonNullable<typeof busy>, action: () => Promise<void>) => {
    setBusy(what);
    setProblem(null);
    setFailed([]);
    try {
      await action();
    } catch (error) {
      console.error(error);
      const { message, loc } = error as Error & { loc?: { line: number } };
      setProblem(loc ? `The code can't be read: ${message.replace(/ \(\d+:\d+\)$/, "")} on line ${loc.line}.` : message);
    } finally {
      setBusy(null);
    }
  };

  /** Puts the working version through its tests. Returns how many there are, or 0 if any fail. */
  const checkWorking = async () => {
    const { tests, passed, timedOut, output } = await runOwn(instance!, project, texts.code);
    if (passed) return tests.length;
    if (timedOut) {
      restart();
      setProblem("The tests never finished. Look for a loop or a promise that never ends.");
    } else if (tests.length === 0) {
      setProblem(`The tests couldn't start.\n\n${output.trim().slice(-600)}`);
    } else {
      setProblem("The working version has to pass its own tests first.");
      setFailed(tests.filter((test) => !test.ok));
    }
    return 0;
  };

  const search = () =>
    attempt("search", async () => {
      setReady(null);
      setCaught([]);
      setTried(0);
      stop.current = new AbortController();
      const { signal } = stop.current;
      const testCount = await checkWorking();
      if (testCount === 0) return;

      const found = await searchBugs(
        instance!,
        project,
        testCount,
        (caught, tried) => {
          if (signal.aborted) return;
          setCaught(caught);
          setTried(tried);
        },
        signal,
      );
      if (found.length === 0 && !signal.aborted) {
        setProblem("Your tests didn't catch any of the planted bugs. They need to check more of what the code does.");
      }
    });

  const checkOwnBug = () =>
    attempt("check", async () => {
      if (texts.broken === texts.code) throw new Error("The broken version is the same as the working one.");
      if (!(await checkWorking())) return;
      const { tests, passed } = await runOwn(instance!, project, texts.broken);
      const failing = tests.filter((test) => !test.ok).length;
      if (isEndless(tests)) throw new Error("The broken version loops forever, which would freeze the page for others.");
      if (passed) throw new Error("The tests pass with the bug in place, so nothing would show that it's there.");
      if (failing === 0) throw new Error("The broken version stops before any test can run. It needs to fail a test.");
      setReady({ broken: texts.broken, failing, total: tests.length });
      setDetails(EMPTY);
    });

  const choose = (bug: CaughtBug) => {
    const { skill, lesson } = RULES[bug.rule];
    setReady(bug);
    setDetails({
      title: "",
      report: "",
      explanation: lesson,
      skill,
      difficulty: bug.failing / bug.total > 0.5 ? "Easy" : "Medium",
    });
    setLink(null);
  };

  const share = () =>
    attempt("share", async () => {
      const result = await shareChallenge({
        ...details,
        fileName,
        broken: ready!.broken,
        fixed: texts.code,
        tests: texts.tests,
      });
      if ("error" in result) throw new Error(result.error);
      setLink(`${window.location.origin}/challenges/${result.slug}`);
      router.refresh();
    });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link!);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const tabs: [FileId, string][] = [
    ["code", hasOwnBug ? "Working version" : "Code"],
    ["tests", "Tests"],
    ...(hasOwnBug ? ([["broken", "Broken version"]] as [FileId, string][]) : []),
  ];

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-xl font-bold tracking-tight">1. Bring code that works</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          One JavaScript file without npm packages, and tests written with <code className="font-mono">node:test</code>.
          There&apos;s an example to start from.
        </p>

        <div className="mt-4 overflow-hidden rounded-xl border">
          <div className="flex flex-wrap items-center gap-x-2 border-b bg-muted/40 pr-2">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={open === id}
                onClick={() => setOpen(id)}
                className={cn(
                  "border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground",
                  open === id && "border-brand text-foreground",
                )}
              >
                {label}
              </button>
            ))}
            <span className="ml-auto flex items-center gap-2 py-1.5">
              <Label htmlFor="file-name" className="sr-only">
                File name
              </Label>
              <Input
                id="file-name"
                className="h-8 w-40 font-mono text-sm"
                value={fileName}
                aria-invalid={!nameIsValid}
                onChange={(event) => {
                  write("code", texts.code);
                  setFileName(event.target.value);
                }}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={busy !== null || !nameIsValid || !texts.code.trim()}
                onClick={() =>
                  void attempt("tests", async () => {
                    if (texts.tests.trim() && texts.tests !== EXAMPLE.tests && !window.confirm("Replace your tests with a draft?")) {
                      return;
                    }
                    write("tests", await draft("tests", texts.code, fileName));
                    setOpen("tests");
                  })
                }
              >
                {busy === "tests" ? <Loader2 className="animate-spin" /> : <Sparkles />}
                Draft tests
              </Button>
            </span>
          </div>
          <div className="h-96">
            <CodeEditor path={`create/${open}.js`} value={texts[open]} onChange={(text) => text !== texts[open] && write(open, text)} />
          </div>
        </div>
        {!nameIsValid && (
          <p className="mt-2 text-sm text-destructive">The file name can use letters, numbers, - and _, and must end in .js.</p>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold tracking-tight">2. Break it</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Choice
            isActive={!hasOwnBug}
            onClick={() => {
              setHasOwnBug(false);
              write("broken", "");
              if (open === "broken") setOpen("code");
            }}
            icon={<Monkey width={36} />}
            title="Let the monkey do it"
          >
            It tries small changes and shows you the ones your tests catch.
          </Choice>
          <Choice
            isActive={hasOwnBug}
            onClick={() => {
              setHasOwnBug(true);
              if (!texts.broken) write("broken", texts.code);
              setOpen("broken");
            }}
            icon={<PencilLine className="size-7" />}
            title="Use a real bug"
          >
            Paste the version that broke. Good for turning last week&apos;s incident into practice.
          </Choice>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="brand"
            size="lg"
            className="px-4"
            disabled={!instance || busy !== null || !nameIsValid}
            onClick={() => void (hasOwnBug ? checkOwnBug() : search())}
          >
            {(busy === "search" || busy === "check" || !instance) && !containerError && <Loader2 className="animate-spin" />}
            {!instance
              ? "Starting Node..."
              : hasOwnBug
                ? "Check it"
                : busy === "search"
                  ? "Looking for bugs..."
                  : caught.length > 0
                    ? "Look again"
                    : "Find bugs"}
          </Button>
          <p role="status" className="text-sm text-muted-foreground">
            {busy === "search" && (tried === 0 ? "Running your tests first..." : `Tried ${tried}, your tests caught ${caught.length}`)}
          </p>
        </div>

        {(containerError || problem) && (
          <p role="alert" className="mt-4 text-sm whitespace-pre-line text-destructive">
            {containerError ?? problem}
          </p>
        )}
        {failed.length > 0 && (
          <div className="mt-2 rounded-xl border">
            <TestResults
              result={{ tests: failed, passed: false, timedOut: false, output: "" }}
              error={null}
              isRunning={false}
              isStarting={false}
            />
          </div>
        )}

        {caught.length > 0 && (
          <ul className="mt-4 divide-y rounded-xl border">
            {caught.map((bug) => {
              const before = texts.code.slice(bug.start, bug.end).trim();
              const isChosen = ready?.broken === bug.broken;
              return (
                <li key={bug.id}>
                  <button
                    type="button"
                    aria-pressed={isChosen}
                    onClick={() => choose(bug)}
                    className={cn("flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-muted/50", isChosen && "bg-muted")}
                  >
                    <span className="w-14 shrink-0 text-xs text-muted-foreground tabular-nums">Line {bug.line}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-xs">
                      <span className="text-brand-ink line-through">{before}</span>{" "}
                      <span className="text-pass">{bug.replacement || "(removed)"}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      fails {bug.failing} of {bug.total}
                    </span>
                    <Check className={cn("size-4 shrink-0", !isChosen && "invisible")} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {ready && !link && (
        <section>
          <h2 className="text-xl font-bold tracking-tight">3. Describe it</h2>
          <div className="mt-4">
            <Diff before={texts.code} after={ready.broken} label={`src/${fileName}, fails ${ready.failing} of ${ready.total} tests`} />
          </div>

          <form
            className="mt-6 grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              void share();
            }}
          >
            <Field label="Title" id="title">
              <Input
                id="title"
                required
                minLength={3}
                maxLength={80}
                placeholder="The row with no seats"
                value={details.title}
                onChange={(event) => setDetails({ ...details, title: event.target.value })}
              />
            </Field>

            <Field label="Bug report" id="report" hint="What someone using it would notice. Don't give the cause away.">
              <Textarea
                id="report"
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={details.report}
                onChange={(event) => setDetails({ ...details, report: event.target.value })}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-2"
                disabled={busy !== null}
                onClick={() =>
                  void attempt("report", async () => {
                    const report = (await draft("report", asDiff(texts.code, ready.broken), fileName)).trim();
                    setDetails((details) => ({ ...details, report }));
                  })
                }
              >
                {busy === "report" ? <Loader2 className="animate-spin" /> : <Sparkles />}
                Draft it
              </Button>
            </Field>

            <Field label="What went wrong" id="explanation" hint="Shown once the bug is fixed.">
              <Textarea
                id="explanation"
                maxLength={2000}
                rows={3}
                value={details.explanation}
                onChange={(event) => setDetails({ ...details, explanation: event.target.value })}
              />
            </Field>

            <div className="flex flex-wrap gap-5">
              <Field label="Kind of bug" id="skill">
                <Select value={details.skill} onValueChange={(skill: Skill) => setDetails({ ...details, skill })}>
                  <SelectTrigger id="skill" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SKILL_IDS.map((skill) => (
                      <SelectItem key={skill} value={skill}>
                        {SKILLS[skill].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Difficulty" id="difficulty">
                <Select
                  value={details.difficulty}
                  onValueChange={(difficulty: Difficulty) => setDetails({ ...details, difficulty })}
                >
                  <SelectTrigger id="difficulty" className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Easy", "Medium", "Hard"].map((difficulty) => (
                      <SelectItem key={difficulty} value={difficulty}>
                        {difficulty}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div>
              <Button type="submit" variant="brand" size="lg" className="px-4" disabled={busy !== null}>
                {busy === "share" && <Loader2 className="animate-spin" />}
                Create the link
              </Button>
              <p className="mt-2 text-sm text-muted-foreground">
                Anyone with the link can read this code, so leave out secrets and anything you can&apos;t share.
              </p>
            </div>
          </form>
        </section>
      )}

      {link && (
        <section className="rounded-2xl bg-pass p-6 text-white dark:text-black">
          <h2 className="text-2xl font-bold tracking-tight">Ready to send</h2>
          <p className="mt-1 text-sm">You&apos;ll see below who opened it and how they got on.</p>
          <p className="mt-4 font-mono text-sm break-all">{link}</p>
          <div className="mt-4 flex gap-2">
            <Button className="bg-white text-black hover:bg-white/85" onClick={() => void copyLink()}>
              <Copy />
              Copy link
            </Button>
            <Button className="bg-white text-black hover:bg-white/85" asChild>
              <Link href={new URL(link).pathname}>Open it</Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

function Choice({
  isActive,
  onClick,
  icon,
  title,
  children,
}: {
  isActive: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        "flex items-start gap-4 rounded-xl border p-4 text-left hover:bg-muted/50",
        isActive && "border-brand ring-1 ring-brand",
      )}
    >
      <span className="flex w-10 shrink-0 justify-center pt-0.5">{icon}</span>
      <span>
        <span className="font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{children}</span>
      </span>
    </button>
  );
}

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}
