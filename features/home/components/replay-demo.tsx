"use client";

import { useState } from "react";
import { StepBack, StepForward } from "lucide-react";
import { Code } from "@/components/code-lines";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { DEMO_CODE, DEMO_STEPS } from "../demo-replay";

/** The replay from the workspace in miniature, on a recording that ships with the page. */
export function ReplayDemo() {
  const [at, setAt] = useState(0);
  const { line, type, vars, value } = DEMO_STEPS[at];
  const before = DEMO_STEPS[at - 1]?.vars;
  const isLast = at === DEMO_STEPS.length - 1;

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <p className="bg-brand px-4 py-2.5 text-sm font-medium text-white sm:px-5">
        The average of 5, 4 and 3 stars should be 4. The page says 181.
      </p>
      <pre className="overflow-x-auto py-3 font-mono text-[13px] leading-6">
        {DEMO_CODE.trimEnd()
          .split("\n")
          .map((text, i) => (
            <div key={i} className={cn("w-max min-w-full px-3 sm:px-4", i + 1 === line && "bg-now/20 shadow-[inset_3px_0_var(--now)]")}>
              <span className={cn("mr-4 inline-block w-4 text-right select-none", i + 1 !== line && "text-muted-foreground")}>{i + 1}</span>
              <Code>{text}</Code>
              {i + 1 === line && type === "return" && <em className="text-muted-foreground"> returns {value}</em>}
            </div>
          ))}
      </pre>

      <div className="flex items-center gap-2 border-t px-4 py-3 sm:px-5">
        <Button variant="outline" disabled={at === 0} onClick={() => setAt(at - 1)}>
          <StepBack />
          Back
        </Button>
        <Button variant={at === 0 ? "brand" : "outline"} disabled={isLast} onClick={() => setAt(at + 1)}>
          <StepForward />
          Forward
        </Button>
        <Slider
          min={0}
          max={DEMO_STEPS.length - 1}
          value={[at]}
          aria-label="Step"
          onValueChange={([step]) => setAt(step)}
          className="ml-2 min-w-0 flex-1"
        />
      </div>

      {/* Three rows from the start, so nothing jumps around. */}
      <dl className="min-h-32 border-t px-4 py-2 font-mono text-[13px] sm:px-5" aria-live="polite">
        {Object.entries(vars).map(([name, value]) => (
          <div key={name} className="flex gap-4 border-b py-1.5 last:border-b-0">
            <dt className="w-20 font-medium">{name}</dt>
            <dd>
              <span className={cn("-mx-1 rounded-sm px-1", before && before[name] !== value && "bg-now/25")}>{value}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
