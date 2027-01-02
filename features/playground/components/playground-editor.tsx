"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Editor, { useMonaco } from "@monaco-editor/react";
import { useTheme } from "next-themes";
import { useShallow } from "zustand/react/shallow";
import { toMonacoOverrides, useEditorSettings } from "@/features/dashboard/hooks/useEditorSettings";
import { configureMonaco, defaultEditorOptions, getEditorLanguage } from "@/features/playground/libs/editor-config";
import { registerInlineSuggestions } from "@/features/playground/libs/inline-suggestions";
import type { OpenFile } from "../types";

interface PlaygroundEditorProps {
  file: OpenFile;
  onChange: (value: string) => void;
  /** Turns AI suggestions on or off. */
  suggests: boolean;
}

export default function PlaygroundEditor({ file, onChange, suggests }: PlaygroundEditorProps) {
  const { resolvedTheme } = useTheme();
  const monaco = useMonaco();
  const [isThinking, setIsThinking] = useState(false);

  const suggestsNow = useRef(suggests);
  useEffect(() => {
    suggestsNow.current = suggests;
  }, [suggests]);

  useEffect(() => {
    if (!monaco) return;
    return registerInlineSuggestions(monaco, { isEnabled: () => suggestsNow.current, onBusy: setIsThinking });
  }, [monaco]);

  const settings = useEditorSettings(
    useShallow(({ fontSize, tabSize, wordWrap, minimap, lineNumbers }) => ({
      fontSize,
      tabSize,
      wordWrap,
      minimap,
      lineNumbers,
    })),
  );
  const options = useMemo(
    () => ({
      ...(defaultEditorOptions as object),
      ...toMonacoOverrides(settings),
      inlineSuggest: { enabled: true },
    }),
    [settings],
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      {isThinking && (
        <p
          role="status"
          className="absolute top-2 right-4 z-10 flex items-center gap-2 rounded-md bg-brand px-2 py-1 text-xs font-medium text-white"
        >
          <span className="size-2 animate-pulse rounded-full bg-white" />
          AI is thinking...
        </p>
      )}
      <Editor
        // Monaco tells TypeScript from JavaScript by the file's path, so give it the real one.
        path={`file:///${file.id}`}
        language={getEditorLanguage(file.fileExtension)}
        value={file.content}
        theme={resolvedTheme === "light" ? "modern-light" : "modern-dark"}
        options={options}
        onChange={(value) => onChange(value ?? "")}
        beforeMount={(monaco) => configureMonaco(monaco)}
        onMount={(editor, monaco) => {
          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Space, () =>
            editor.trigger("keyboard", "editor.action.inlineSuggest.trigger", null),
          );
        }}
      />
    </div>
  );
}
