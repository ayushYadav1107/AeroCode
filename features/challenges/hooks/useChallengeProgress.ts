"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Progress {
  seconds: number;
  hints: number;
  edits: Record<string, string>;
  solved?: { seconds: number; hints: number };
}

export const NEW_PROGRESS: Progress = { seconds: 0, hints: 0, edits: {} };

interface ProgressStore {
  bySlug: Record<string, Progress>;
  update: (slug: string, change: (progress: Progress) => Partial<Progress>) => void;
  reset: (slug: string) => void;
}

// Challenges need no account, so progress is kept in this browser only.
export const useChallengeProgress = create<ProgressStore>()(
  persist(
    (set) => ({
      bySlug: {},
      update: (slug, change) =>
        set(({ bySlug }) => {
          const progress = bySlug[slug] ?? NEW_PROGRESS;
          return { bySlug: { ...bySlug, [slug]: { ...progress, ...change(progress) } } };
        }),
      reset: (slug) =>
        set(({ bySlug }) => ({ bySlug: { ...bySlug, [slug]: NEW_PROGRESS } })),
    }),
    { name: "aerocode-challenges" },
  ),
);

/** 192 -> "3:12" */
export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

/** 0 -> "no hints", 1 -> "1 hint" */
export function formatHints(count: number): string {
  if (count === 0) return "no hints";
  return count === 1 ? "1 hint" : `${count} hints`;
}
