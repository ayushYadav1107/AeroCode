# AI integration

[← Back to README](../README.md)

One client, one limit per person, and four places that use it.

---

## Provider

AeroCode uses **Groq**, which serves open models behind an OpenAI-compatible API. It was chosen because the free tier needs no credit card and inference is fast — a full-context coding answer returns in roughly 1–2 seconds.

The client is a plain `fetch` in [`lib/groq.ts`](../lib/groq.ts) rather than an SDK, since the endpoint is one POST.

```ts
groqChat(messages, { temperature?, maxTokens? })    // the whole answer
groqStream(messages, { temperature?, maxTokens? })  // piece by piece
```

[`streamAnswer()`](../lib/stream-answer.ts) turns the second into a plain-text response, and [`readAnswer()`](../lib/read-answer.ts) reads it in the browser. It waits for the first piece before it answers, so a failure can still become a proper error.

| Setting | Default |
|---|---|
| `GROQ_MODEL` | `openai/gpt-oss-120b` |
| `GROQ_TIMEOUT_MS` | `30000` |

> [!IMPORTANT]
> Available models vary by Groq account. If you see `model_not_found`, list what your key can reach and set `GROQ_MODEL` accordingly:
> ```bash
> curl -s https://api.groq.com/openai/v1/models -H "Authorization: Bearer $GROQ_API_KEY"
> ```

### Errors

`AIError` messages are written for the person using the app, so routes show them as they are. What Groq really said goes to the server log only.

### Limits

Every AI route counts against the same allowance: 30 requests in 10 minutes, and 100 for suggestions as you type. [`rate-limit.ts`](../lib/rate-limit.ts) keeps one counter per person in the database, because serverless functions don't share memory. It is increased atomically: of 36 requests sent at the same moment, exactly 30 get through.

---

## The coach: `/api/coach`

Helps with a challenge without solving it.

It gets the bug report, the code as it is right now, the latest test results **and the answer**, with instructions never to reveal it. Knowing the answer is what lets it tell someone that their theory is wrong.

Asking is saved before the answer arrives, so closing the tab doesn't avoid the cost of one hint.

> [!NOTE]
> Instructions can be talked around in the end. Nothing depends on them: anyone determined enough only spoils their own practice.

---

## Drafts: `/api/draft`

Writes a first version of two things on the create page: tests for someone's code, and a bug report that doesn't give the cause away. Drafted tests have to pass against the working code before they can be used, so a wrong one never gets through.

---

## The playground chat: `/api/chat`

Sends the question, up to ten earlier messages and the open file, along with anything attached. Answers arrive as they are written.

### The code-fence normalizer

[`normalize-code-fences.ts`](../features/ai-chat/normalize-code-fences.ts) exists because language models sometimes return code with no ``` fence, or a fence with no language tag. Either case renders as plain prose in react-markdown, which means the chat panel never mounts its code-block component — so you lose syntax highlighting and the **Insert** button.

It repairs two cases:

```mermaid
flowchart TD
    In(["Model response"]) --> HasFence{"already fenced?"}

    HasFence -- yes --> Labelled{"opening fence<br/>has a language?"}
    Labelled -- yes --> Keep["✅ leave untouched"]
    Labelled -- no --> AddLang["🏷️ add the active<br/>file's language"]

    HasFence -- no --> Ratio{"≥60% of non-blank<br/>lines look like code?"}
    Ratio -- yes --> Wrap["📦 wrap whole reply<br/>in a fenced block"]
    Ratio -- no --> Prose["✅ leave as prose"]

    Keep & AddLang & Wrap & Prose --> Out(["Rendered with<br/>Copy and Insert"])

    classDef ok fill:#052e16,stroke:#22c55e,color:#dcfce7
    classDef fix fill:#422006,stroke:#f59e0b,color:#fef3c7
    classDef q fill:#1e1b4b,stroke:#6366f1,color:#e0e7ff
    class Keep,Prose ok
    class AddLang,Wrap fix
    class HasFence,Labelled,Ratio q
```

The 60% threshold is what stops ordinary prose being swallowed into a code block:

```
"function f() {"          → wrapped
"You should memoize it."  → left alone
```

Covered by `normalize-code-fences.test.ts`, including the prose boundary.

> This is a safety net, not the primary mechanism. The system prompt asks for fenced output and current models comply; the normalizer only matters when one doesn't.

---

## Suggestions as you type: `/api/code-suggestion`

Registered with Monaco as an inline completion provider in [`inline-suggestions.ts`](../features/playground/libs/inline-suggestions.ts). Monaco already handles the ghost text and the keys, and cancels a request when you carry on typing.

| Key | What it does |
|---|---|
| (pause) | Asks after 600 ms without typing |
| `Ctrl+Space` | Asks right away |
| `Tab` | Accepts |
| `Esc` | Dismisses |

Before asking, the route looks at the code around the cursor: the language, the framework, ten lines either side, and whether it is inside a function or a class. If anything fails it returns an empty suggestion, so typing is never interrupted.

---

## Chat persistence

Conversations are stored per playground so they survive reloads and follow you between devices.

[`features/ai-chat/actions/index.ts`](../features/ai-chat/actions/index.ts) exposes three server actions:

| Action | Behaviour |
|---|---|
| `getChatHistory(playgroundId)` | Last 10 messages, oldest first |
| `saveChatMessage(...)` | Appends, then trims beyond the 10 most recent |
| `clearChatHistory(...)` | Wipes the thread |

Every query is scoped by `userId` as well as `playgroundId`, so one user cannot read another's history.

> [!NOTE]
> This file is `"use server"`, which means **only async functions may be exported**. A plain exported `const` there is a build error — keep constants unexported or in another module.

---

## Changing provider

Everything goes through [`lib/groq.ts`](../lib/groq.ts), so swapping providers means editing one file. Any OpenAI-compatible endpoint (OpenAI, OpenRouter, Together, a local Ollama with its compat layer) needs only a different base URL, key and model.

---

## Related

- [API reference](api-reference.md)
- [Architecture](architecture.md)
