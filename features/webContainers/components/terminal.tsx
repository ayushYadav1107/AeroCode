"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { WebContainer, WebContainerProcess } from "@webcontainer/api";
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import { WebLinksAddon } from "xterm-addon-web-links";
import "xterm/css/xterm.css";
import { cn } from "@/lib/utils";

interface TerminalProps {
  className?: string;
  theme?: "dark" | "light";
  webContainerInstance?: WebContainer | null;
  /** Starts an interactive shell here. Leave it out for a view that only shows output. */
  shellIn?: string;
}

export interface TerminalRef {
  writeToTerminal: (data: string) => void;
  clearTerminal: () => void;
  focusTerminal: () => void;
}

const THEMES = {
  dark: {
    background: "#09090b",
    foreground: "#fafafa",
    cursor: "#fafafa",
    selectionBackground: "#3f3f46",
    red: "#f87171",
    green: "#4ade80",
    yellow: "#fde047",
    blue: "#60a5fa",
    magenta: "#c084fc",
    cyan: "#22d3ee",
    brightBlack: "#a1a1aa",
  },
  light: {
    background: "#ffffff",
    foreground: "#18181b",
    cursor: "#18181b",
    selectionBackground: "#d4d4d8",
    red: "#dc2626",
    green: "#15803d",
    yellow: "#a16207",
    blue: "#2563eb",
    magenta: "#9333ea",
    cyan: "#0e7490",
    white: "#52525b",
    brightBlack: "#71717a",
  },
};

const TerminalComponent = forwardRef<TerminalRef, TerminalProps>(function TerminalComponent(
  { className, theme = "dark", webContainerInstance, shellIn },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const terminal = useRef<Terminal | null>(null);

  useImperativeHandle(ref, () => ({
    writeToTerminal: (data) => terminal.current?.write(data),
    clearTerminal: () => terminal.current?.clear(),
    focusTerminal: () => terminal.current?.focus(),
  }));

  // The theme is read here only for the first paint. Later changes are applied below.
  const firstTheme = useRef(theme);
  useEffect(() => {
    let close = () => {};
    // xterm throws if it is closed in the same tick as it opens, so open it in the next one.
    const timer = setTimeout(() => {
      close = openTerminal();
    });
    return () => {
      clearTimeout(timer);
      close();
    };

    function openTerminal() {
      const term = new Terminal({
        cursorBlink: shellIn !== undefined,
        disableStdin: shellIn === undefined,
        fontFamily: '"JetBrains Mono", Consolas, monospace',
        fontSize: 14,
        lineHeight: 1.25,
        theme: THEMES[firstTheme.current],
        convertEol: true,
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.loadAddon(new WebLinksAddon());
      term.open(host.current!);
      terminal.current = term;

      let shell: WebContainerProcess | undefined;
      let closed = false;

      // Measuring a hidden terminal gives nonsense, so wait until it is visible.
      let pending = 0;
      const observer = new ResizeObserver(() => {
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          if (!host.current?.offsetWidth || !host.current.offsetHeight) return;
          fit.fit();
          shell?.resize({ cols: term.cols, rows: term.rows });
        });
      });
      observer.observe(host.current!);

      const startShell = async (container: WebContainer, folder: string) => {
        await container.fs.mkdir(folder, { recursive: true });
        const process = await container.spawn("jsh", {
          cwd: folder,
          terminal: { cols: term.cols, rows: term.rows },
        });
        if (closed) return process.kill();
        shell = process;

        const input = process.input.getWriter();
        term.onData((data) => void input.write(data));
        void process.output
          .pipeTo(new WritableStream({ write: (data) => void (closed || term.write(data)) }))
          .catch(() => {});
        await process.exit;
        if (!closed) term.write("\r\nThe shell has ended. Open a new terminal to carry on.\r\n");
      };

      if (webContainerInstance && shellIn !== undefined) {
        startShell(webContainerInstance, shellIn).catch((error) => {
          console.error("Could not start the shell:", error);
          if (!closed) term.write("Could not start the shell.\r\n");
        });
      }

      return () => {
        closed = true;
        cancelAnimationFrame(pending);
        observer.disconnect();
        shell?.kill();
        terminal.current = null;
        term.dispose();
      };
    }
  }, [webContainerInstance, shellIn]);

  useEffect(() => {
    if (terminal.current) terminal.current.options.theme = THEMES[theme];
  }, [theme]);

  return (
    <div className={cn("h-full p-2", className)} style={{ background: THEMES[theme].background }}>
      {/* No padding on the host: FitAddon measures it to work out rows and columns. */}
      <div ref={host} className="h-full overflow-hidden" />
    </div>
  );
});

export default TerminalComponent;
