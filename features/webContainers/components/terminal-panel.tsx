"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import type { WebContainer } from "@webcontainer/api";
import { Plus, X } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import TerminalComponent, { type TerminalRef } from "./terminal";

interface TerminalPanelProps {
  webContainerInstance?: WebContainer | null;
  className?: string;
}

export type TerminalPanelRef = Pick<TerminalRef, "writeToTerminal">;

const OUTPUT = 0;

/** What the project prints, plus as many shells as you open. */
const TerminalPanel = forwardRef<TerminalPanelRef, TerminalPanelProps>(function TerminalPanel(
  { webContainerInstance, className },
  ref,
) {
  const { resolvedTheme } = useTheme();
  const [shells, setShells] = useState([1]);
  const [active, setActive] = useState(OUTPUT);
  const output = useRef<TerminalRef>(null);

  useImperativeHandle(ref, () => ({
    writeToTerminal: (data) => output.current?.writeToTerminal(data),
  }));

  const open = () => {
    const id = Math.max(OUTPUT, ...shells) + 1;
    setShells([...shells, id]);
    setActive(id);
  };

  const close = (id: number) => {
    setShells(shells.filter((other) => other !== id));
    if (active === id) setActive(OUTPUT);
  };

  const theme = resolvedTheme === "light" ? "light" : "dark";

  return (
    <div className={cn("flex h-full min-h-0 w-full flex-col", className)}>
      <div className="flex shrink-0 items-center overflow-x-auto border-b bg-muted/40 px-1">
        {[OUTPUT, ...shells].map((id) => (
          <div
            key={id}
            className={cn(
              "flex shrink-0 items-center border-b-2 border-transparent text-xs text-muted-foreground",
              id === active && "border-brand text-foreground",
            )}
          >
            <button type="button" className="px-3 py-2" aria-pressed={id === active} onClick={() => setActive(id)}>
              {id === OUTPUT ? "Output" : `Terminal ${id}`}
            </button>
            {id !== OUTPUT && (
              <button
                type="button"
                aria-label={`Close terminal ${id}`}
                onClick={() => close(id)}
                className="mr-1 rounded-sm p-1 hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={open}
          aria-label="New terminal"
          className="ml-1 rounded-sm p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Plus className="size-3.5" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        {[OUTPUT, ...shells].map((id) => (
          <div key={id} className={cn("absolute inset-0", id !== active && "invisible")}>
            <TerminalComponent
              ref={id === OUTPUT ? output : undefined}
              webContainerInstance={webContainerInstance}
              theme={theme}
              shellIn={id === OUTPUT ? undefined : "."}
            />
          </div>
        ))}
      </div>
    </div>
  );
});

export default TerminalPanel;
