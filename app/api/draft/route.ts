import { currentUser } from "@/features/auth/actions";
import { AIError, groqChat } from "@/lib/groq";
import { TOO_MANY, withinLimit } from "@/lib/rate-limit";

const MAX_CODE = 20_000;

const PROMPTS = {
  tests: (code: string, fileName: string) => `Write a test file for the ES module below.

Requirements:
- Use only "node:test" and "node:assert/strict". Start with exactly these imports:
  import assert from "node:assert/strict";
  import test from "node:test";
- Import what you test from "../src/${fileName}".
- Write 5 to 8 small tests with plain-English names. Cover normal use, the exact boundaries, empty input and anything the code treats specially.
- Only assert what this code really does. Work out each expected value step by step before you write it.
- No timers, no network, no file access.

Reply with the file's contents and nothing else.

<code>
${code}
</code>`,
  report: (code: string, fileName: string) => `A bug was planted in ${fileName}. Write the bug report a customer or colleague would send: what they see, when it happens and what still works. They have never seen the code.

Never name a function, variable, file or line, and don't guess at the cause. Two short paragraphs, under 80 words, plain text, no greeting.

The change, as a diff:
<diff>
${code}
</diff>`,
};

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Drafts text for a new challenge. Tests are always run before anyone relies on them. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user?.id) return fail("Not signed in", 401);

  const body = await request.json().catch(() => null);
  const { kind, code, fileName } = body ?? {};
  if ((kind !== "tests" && kind !== "report") || typeof code !== "string" || !code.trim()) {
    return fail("Add some code first.", 400);
  }
  if (!/^[\w-]{1,60}\.js$/.test(fileName)) return fail("The file name has to end in .js.", 400);
  if (code.length > MAX_CODE) return fail("That's too much code to draft from. Keep it under 20 KB.", 413);
  if (!(await withinLimit("ai", user.id))) return fail(TOO_MANY, 429);

  try {
    const text = await groqChat([{ role: "user", content: PROMPTS[kind as keyof typeof PROMPTS](code, fileName) }], {
      temperature: 0.3,
      maxTokens: 4_000,
    });
    // Models like to wrap a file in a code block even when asked not to.
    const fenced = /```\w*\n([\s\S]*?)```/.exec(text);
    return Response.json({ text: `${(fenced ? fenced[1] : text).trim()}\n` });
  } catch (error) {
    if (!(error instanceof AIError)) console.error("Draft failed:", error);
    return fail(error instanceof AIError ? error.message : "The draft failed. Try again.", 502);
  }
}
