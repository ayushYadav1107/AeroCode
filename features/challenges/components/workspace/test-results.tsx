import { Check, ChevronRight, Loader2, StepForward, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ENDLESS } from "../../libs/plant-bug";
import { TIMEOUT_SECONDS, type RunResult } from "../../libs/run-tests";
import type { TestResult } from "../../types";

/** One block per test, red or green. */
export function TestBar({ tests, className }: { tests: TestResult[]; className?: string }) {
  const passed = tests.filter((test) => test.ok).length;
  return (
    <span role="img" aria-label={`${passed} of ${tests.length} tests passing`} className={cn("flex gap-0.5", className)}>
      {tests.map((test, i) => (
        <span key={i} className={cn("h-2 w-3.5 rounded-sm", test.ok ? "bg-pass" : "bg-brand")} />
      ))}
    </span>
  );
}

interface TestResultsProps {
  result: RunResult | null;
  error: string | null;
  isRunning: boolean;
  isStarting: boolean;
  onReplay?: (testName: string) => void;
}

export function TestResults({ result, error, isRunning, isStarting, onReplay }: TestResultsProps) {
  if (error) return <p className="p-4 text-sm whitespace-pre-line text-destructive">{error}</p>;

  if (!result) {
    return (
      <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {isStarting ? "Starting Node in your browser..." : "Running the tests. The first run takes the longest."}
      </p>
    );
  }

  return (
    <div className={cn("p-2 transition-opacity", isRunning && "opacity-50")} aria-busy={isRunning}>
      {result.timedOut && (
        <p className="p-2 text-sm text-destructive">
          Stopped after {TIMEOUT_SECONDS} seconds. Look for a loop that never ends. If there isn&apos;t one, run the
          tests again.
        </p>
      )}
      {!result.timedOut && result.tests.length === 0 && (
        <p className="p-2 text-sm text-destructive">
          {result.output.includes(ENDLESS)
            ? `${ENDLESS}, so the tests couldn't start.`
            : "The code stopped before any test could run. The Output tab shows why."}
        </p>
      )}
      <ul>
        {/* Failures first: they are what the work is about. */}
        {[...result.tests].sort((a, b) => Number(a.ok) - Number(b.ok)).map((test) => (
          <TestRow key={test.name} test={test} onReplay={onReplay && (() => onReplay(test.name))} />
        ))}
      </ul>
    </div>
  );
}

function TestRow({ test, onReplay }: { test: TestResult; onReplay?: () => void }) {
  if (test.ok) {
    return (
      <li className="flex items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted">
        <Check className="size-4 shrink-0 text-pass" aria-label="Passed" />
        <span className="min-w-0 flex-1 py-1.5">{test.name}</span>
        {onReplay && (
          <Button variant="ghost" size="icon-sm" title="Step through it" aria-label={`Step through ${test.name}`} onClick={onReplay}>
            <StepForward />
          </Button>
        )}
      </li>
    );
  }
  return (
    <li>
      <details open className="group">
        <summary className="flex cursor-pointer list-none items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
          <X className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-label="Failed" />
          <span className="flex-1 font-medium">{test.name}</span>
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
        </summary>
        <div className="mr-2 mb-3 ml-8">
          <pre className="max-h-56 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">{test.error}</pre>
          {onReplay && (
            <Button variant="outline" size="sm" className="mt-2" onClick={onReplay}>
              <StepForward />
              Step through it
            </Button>
          )}
        </div>
      </details>
    </li>
  );
}
