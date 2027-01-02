import { useCallback, useEffect, useState } from "react";
import { getPlaygroundById, SaveUpdatedCode } from "../actions";
import type { TemplateFolder } from "../types";

interface Loaded {
  id: string;
  title: string;
  /** The tree as loaded. useFileExplorer owns it from then on. */
  tree: TemplateFolder;
}

async function load(id: string): Promise<Loaded> {
  const playground = await getPlaygroundById(id);
  if (!playground) throw new Error("This playground doesn't exist, or it belongs to another account.");

  const saved = playground.templateFiles[0]?.content;
  if (typeof saved === "string") return { id, title: playground.title, tree: JSON.parse(saved) };

  // Nothing has been saved yet, so start from the template.
  const response = await fetch(`/api/template/${id}`);
  if (!response.ok) throw new Error(`The template could not be loaded (${response.status}).`);
  const { templateJson } = await response.json();
  return { id, title: playground.title, tree: templateJson };
}

export function usePlayground(id: string) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    load(id).then(
      (loaded) => isCurrent && setLoaded(loaded),
      (error) => {
        console.error("Error loading playground:", error);
        if (isCurrent) setError(error instanceof Error ? error.message : "The playground could not be loaded.");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [id]);

  const saveTemplateData = useCallback(
    async (tree: TemplateFolder) => {
      try {
        await SaveUpdatedCode(id, tree);
      } catch (error) {
        // Next.js hides server error messages in production, so give callers one to show.
        console.error("Error saving template data:", error);
        throw new Error("Could not save your changes. Please try again.");
      }
    },
    [id],
  );

  return { playground: loaded?.id === id ? loaded : null, error, saveTemplateData };
}
