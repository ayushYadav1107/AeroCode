export interface Challenge {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  minutes: number;
  summary: string;
  report: string;
  hints: string[];
  explanation: string;
  /** File contents by path from the project root, e.g. "src/money.js". */
  files: Record<string, string>;
  testFile: string;
}

export interface TestResult {
  name: string;
  ok: boolean;
  error?: string;
}
