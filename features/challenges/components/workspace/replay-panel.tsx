"use client";

import { Fragment, useMemo } from "react";
import { ChevronRight, CircleAlert, CornerDownRight, Loader2, Redo, RotateCcw, StepBack, StepForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { originOf, pathTo, stepOver, type useReplay } from "../../hooks/useReplay";
import type { Step } from "../../libs/replay";
import type { TestResult } from "../../types";

interface ReplayPanelProps {
  state: ReturnType<typeof useReplay>;
  /** From the last run, to offer the failing ones first. */
  tests: TestResult[];
  /** The code of a file as it was recorded. */
  lineText: (file: string, line: number) => string;
  onRecord: (testName: string) => void;
  onGo: (at: number) => void;
}

const says = ({ type, line, value }: Step, file: string) => {
  const place = `line ${line} of ${file}`;
  if (type === "line") return `About to run ${place}`;
  return `L${place.slice(1)} ${type === "return" ? `returns ${value}` : "throws"}`;
};

export function ReplayPanel({ state, tests, lineText, onRecord, onGo }: ReplayPanelProps) {
  const { replay, at, step, file, isStale, recording, error } = state;

  if (recording) {
    return (
      <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin" />
        Recording every line of &ldquo;{recording}&rdquo;
      </p>
    );
  }

  if (!replay || !step || !file) {
    const offered = tests.some((test) => !test.ok) ? tests.filter((test) => !test.ok) : tests;
    return (
      <div className="p-4 text-sm">
        {error && <p className="mb-4 text-destructive">{error}</p>}
        <p className="max-w-prose leading-relaxed text-pretty">
          Record a test, then step through it forwards and backwards. You see every line it ran and what every variable
          was at that moment. It doesn&apos;t cost any points.
        </p>
        <ul className="mt-3 flex flex-col items-start gap-2">
          {offered.map(({ name }) => (
            <li key={name} className="max-w-full">
              <Button variant="outline" className="max-w-full" onClick={() => onRecord(name)}>
                <StepForward />
                <span className="truncate">{name}</span>
              </Button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const { calls, steps } = replay;
  const failure = steps.findLastIndex(({ type }) => type === "throw");
  // What changed since this call's last step.
  const before = steps.slice(0, at).findLast(({ call }) => call === step.call)?.vars;
  const isLast = at === steps.length - 1;
  const entersCall = !isLast && stepOver(replay, at) !== at + 1;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 space-y-2.5 border-b p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={at === 0} onClick={() => onGo(at - 1)}>
            <StepBack />
            Back
          </Button>
          <Button variant="outline" size="sm" disabled={isLast} onClick={() => onGo(at + 1)}>
            <StepForward />
            Forward
          </Button>
          <Button variant="outline" size="sm" disabled={!entersCall} onClick={() => onGo(stepOver(replay, at))}>
            <Redo />
            Skip the call
          </Button>
          {failure > 0 && at !== failure && (
            <Button variant="ghost" size="sm" onClick={() => onGo(failure)}>
              <CircleAlert className="text-brand-ink" />
              Go to the error
            </Button>
          )}
          <span className="ml-auto text-xs text-muted-foreground tabular-nums">
            Step {at + 1} of {steps.length}
            {replay.cut && " (the rest didn't fit)"}
          </span>
        </div>
        <Skyline state={state} onGo={onGo} />
      </div>

      {isStale && (
        <p className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/60 px-3 py-2 text-sm">
          You&apos;ve changed the code since this was recorded.
          <Button variant="outline" size="sm" onClick={() => onRecord(replay.testName)}>
            <RotateCcw />
            Record again
          </Button>
        </p>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-3 text-sm">
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 font-mono text-xs text-muted-foreground" aria-label="Calls that led here">
          {pathTo(calls, step.call).map((call, i) => (
            <Fragment key={call}>
              {i > 0 && <ChevronRight className="size-3 shrink-0" aria-hidden />}
              <li className={cn(call === step.call && "font-semibold text-foreground")}>
                {calls[call].parent === null ? "test" : calls[call].name}
              </li>
            </Fragment>
          ))}
        </ol>

        <p className="mt-2 font-medium break-words" role="status">
          {says(step, file)}
        </p>
        {step.type === "throw" ? (
          <pre className="mt-2 max-h-40 overflow-auto rounded-md bg-brand/10 p-3 font-mono text-xs">{step.value}</pre>
        ) : (
          // The editor is on another tab on small screens.
          <pre className="mt-2 overflow-x-auto rounded-md bg-now/15 px-3 py-2 font-mono text-xs lg:hidden">
            {lineText(file, step.line).trim()}
          </pre>
        )}

        <table className="mt-3 w-full table-fixed border-collapse text-left" aria-label="Variables at this step">
          <tbody>
            {Object.entries(step.vars).map(([name, value]) => {
              const isNew = before !== undefined && before[name] !== value;
              return (
                <tr key={name} className="group border-t align-top">
                  <th scope="row" className="w-32 py-1.5 pr-3 font-mono text-xs font-medium break-words sm:w-44">
                    {name}
                  </th>
                  <td className="py-1.5 font-mono text-xs break-words">
                    <span className={cn("rounded-sm", isNew && "bg-now/25 px-1 -mx-1")}>{value}</span>
                    {isNew && <span className="sr-only"> (just changed)</span>}
                  </td>
                  <td className="w-9 py-0.5 text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={at === 0}
                      aria-label={`Where did ${name} get this value?`}
                      title="Where did this value come from?"
                      onClick={() => onGo(originOf(steps, at, name))}
                    >
                      <CornerDownRight className="rotate-180" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The whole test at a glance: the deeper the calls, the higher the bar. Drag it to move. */
function Skyline({ state: { replay, at, step, file }, onGo }: { state: ReplayPanelProps["state"]; onGo: (at: number) => void }) {
  const { calls, steps } = replay!;

  const { path, tallest } = useMemo(() => {
    const depths = steps.map(({ call }) => pathTo(calls, call).length);
    const tallest = Math.max(...depths);
    return { tallest, path: `M0 ${tallest}${depths.map((depth, i) => `V${tallest - depth}H${i + 1}`).join("")}V${tallest}Z` };
  }, [calls, steps]);

  return (
    <div className="relative h-9 rounded-sm has-focus-visible:ring-2 has-focus-visible:ring-ring">
      <svg viewBox={`0 0 ${steps.length} ${tallest}`} preserveAspectRatio="none" className="size-full" aria-hidden>
        <path d={path} className="fill-foreground/15" />
        <clipPath id="replayed">
          <rect width={at + 1} height={tallest} />
        </clipPath>
        <path d={path} clipPath="url(#replayed)" className="fill-foreground/45" />
        {steps.map(({ type }, i) => type === "throw" && <rect key={i} x={i} width={1} height={tallest} className="fill-brand" />)}
        <rect x={at} width={1} height={tallest} className="fill-now" />
      </svg>
      <input
        type="range"
        min={0}
        max={steps.length - 1}
        value={at}
        // The arrow keys step back and forward from here.
        autoFocus
        aria-label="Step"
        aria-valuetext={`${at + 1} of ${steps.length}. ${says(step!, file!)}`}
        onChange={(event) => onGo(Number(event.target.value))}
        className="absolute inset-0 w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
