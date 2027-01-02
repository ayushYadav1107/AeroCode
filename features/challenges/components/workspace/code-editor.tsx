"use client";

import { useEffect, useState } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { useTheme } from "next-themes";
import { configureMonaco, defaultEditorOptions } from "@/features/playground/libs/editor-config";

type CodeEditorInstance = Parameters<OnMount>[0];

interface CodeEditorProps {
  path: string;
  value: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  onLine?: (line: number) => void;
  /** Marked in the editor as the line with the bug. */
  pinned?: number;
  /** The step being replayed, with the values to write next to it. */
  now?: { line: number; values: string };
  /** Lines that ran during the replayed test. */
  ran?: Set<number>;
}

const wholeLine = (line: number) => ({ startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 });

export function CodeEditor({ path, value, readOnly, onChange, onLine, pinned, now, ran }: CodeEditorProps) {
  const { resolvedTheme } = useTheme();
  const [editor, setEditor] = useState<CodeEditorInstance | null>(null);

  useEffect(() => {
    if (!editor || !onLine) return;
    // Each file remembers where its cursor was.
    onLine(editor.getPosition()?.lineNumber ?? 1);
    const listener = editor.onDidChangeCursorPosition(({ position }) => onLine(position.lineNumber));
    return () => listener.dispose();
  }, [editor, onLine, path]);

  useEffect(() => {
    if (!editor || !pinned) return;
    const marks = editor.createDecorationsCollection([
      { range: wholeLine(pinned), options: { isWholeLine: true, className: "pinned-line" } },
    ]);
    return () => marks.clear();
  }, [editor, pinned, path]);

  useEffect(() => {
    if (!editor || !ran) return;
    const marks = editor.createDecorationsCollection(
      [...ran].map((line) => ({ range: wholeLine(line), options: { linesDecorationsClassName: "ran-line" } })),
    );
    return () => marks.clear();
  }, [editor, ran, path]);

  const nowLine = now?.line;
  const nowValues = now?.values;
  useEffect(() => {
    if (!editor || !nowLine) return;
    const end = editor.getModel()?.getLineMaxColumn(nowLine) ?? 1;
    const marks = editor.createDecorationsCollection([
      { range: wholeLine(nowLine), options: { isWholeLine: true, className: "now-line" } },
      {
        range: { startLineNumber: nowLine, startColumn: end, endLineNumber: nowLine, endColumn: end },
        options: { showIfCollapsed: true, after: { content: `   ${nowValues}`, inlineClassName: "now-values" } },
      },
    ]);
    // Moving the cursor along means "Pin line" is always about the line on screen.
    editor.setPosition({ lineNumber: nowLine, column: 1 });
    editor.revealLineInCenterIfOutsideViewport(nowLine);
    return () => marks.clear();
  }, [editor, nowLine, nowValues, path]);

  return (
    <Editor
      path={`file:///${path}`}
      language="javascript"
      value={value}
      onChange={(text) => {
        // Opening a read-only file sends its text here before this handler is replaced,
        // which would save it over the file that was open before.
        const isThisFile = editor?.getModel()?.uri.path === `/${path}`;
        if (isThisFile && !readOnly) onChange?.(text ?? "");
      }}
      beforeMount={(monaco) => configureMonaco(monaco)}
      onMount={(instance, monaco) => {
        setEditor(instance);
        // The font may arrive after the editor has measured its letters.
        void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
      }}
      theme={resolvedTheme === "light" ? "modern-light" : "modern-dark"}
      options={{
        ...(defaultEditorOptions as object),
        fontSize: 13,
        fontLigatures: false,
        minimap: { enabled: false },
        rulers: [],
        formatOnPaste: false,
        formatOnType: false,
        readOnly,
      }}
    />
  );
}
