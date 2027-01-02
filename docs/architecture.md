# Architecture

[← Back to README](../README.md)

How AeroCode is put together, and why a few unusual choices exist. Each part has a page of its own.

---

## System overview

AeroCode is a single Next.js App Router application. There is no separate backend. Server actions and API routes do the server work, MongoDB stores state, and people's code runs in their own browser tab.

```mermaid
flowchart LR
    subgraph browser["Browser"]
        direction TB
        UI["React 19 interface"]
        Monaco["Monaco editor"]
        Engine["Bug engine, loop guard<br/>and recorder"]
        WC["WebContainer<br/>Node, tests and dev servers"]
    end

    subgraph server["Next.js on Vercel"]
        direction TB
        MW["middleware.ts<br/>closed by default"]
        SA["Server actions<br/>guesses, hints, scores, saving"]
        API["API routes<br/>coach, chat, suggestions"]
    end

    subgraph outside["Outside services"]
        direction TB
        Mongo[("MongoDB Atlas")]
        Groq["Groq"]
        GH["GitHub API"]
    end

    Disk[/"challenges/, practice/<br/>and templates on disk"/]

    UI --> Monaco --> Engine --> WC
    WC -. "results and previews" .-> UI
    UI --> MW
    MW --> SA & API
    SA --> Mongo
    API --> Groq & GH
    Disk --> SA

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class UI,Monaco,API,SA,Mongo,Groq,GH,Disk dark
    class Engine,MW red
    class WC green
    style browser fill:none,stroke:#71717a
    style server fill:none,stroke:#71717a
    style outside fill:none,stroke:#71717a
```

The important idea: **people's code never runs on the server.** WebContainers run a Node-compatible runtime, compiled to WebAssembly, inside the tab. The server only stores and returns text.

---

## Layout convention

Code is grouped by feature, not by type:

```
features/<feature>/
├── components/   UI for this feature
├── hooks/        client state
├── actions/      "use server" server actions
└── libs/         pure helpers
```

`app/` holds only routing and API handlers and delegates into `features/`. Shared primitives live in `components/ui` (shadcn) and `lib/`.

---

## Authentication

Auth.js (NextAuth v5) with Google and GitHub OAuth, a **JWT session strategy**, and the Prisma adapter for user/account persistence.

```mermaid
flowchart LR
    Req(["Incoming request"]) --> Public{"public in<br/>routes.ts?"}
    Public -- yes --> Allow1["allow"]
    Public -- no --> Session{"genuine<br/>cookie?"}
    Session -- yes --> Page["check that the account<br/>still exists"]
    Session -- no --> Kind{"API<br/>route?"}
    Kind -- yes --> Json["401 with JSON"]
    Kind -- no --> SignIn["sign in, then<br/>return here"]

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class Allow1,Page green
    class Json,SignIn red
    class Req,Public,Session,Kind dark
```

Everything is **closed by default**. A new page needs an account until it is added to `publicRoutes` in [`routes.ts`](../routes.ts). The public pages are the home page, sign-in, the privacy page, share pictures, `/api/health`, the field guide and published profiles (`/u/<name>`).

There are two checks on purpose. The middleware only sees whether the cookie is genuine. `requirePageUser()` and `requireUserId()` in [`require-user.ts`](../features/auth/require-user.ts) also look the account up, so a cookie stops working everywhere once its account is deleted.

After signing in, people return to the page they were opening. `safePath()` only accepts paths inside the site, so a crafted link can't send them elsewhere.

> [!IMPORTANT]
> `trustHost: true` is set in [`auth.config.ts`](../auth.config.ts), which both the main NextAuth instance in `auth.ts` and the separate instance built by `middleware.ts` consume. Without it Auth.js rejects requests whose `Host` header it cannot verify, which breaks every deployment that is not localhost — and on the middleware instance it fails *open*. See [Deployment → The gotchas](deployment.md#the-gotchas).

---

## The parts

| Page | What's in it |
|---|---|
| [The debugging trainer](trainer.md) | Where bugs come from, running tests, points, reviews and speed rounds |
| [Replay](replay.md) | Stepping through a test in both directions |
| [The playground](playground.md) | Files, templates, GitHub import and live previews |
| [AI integration](ai-integration.md) | The coach, drafts, chat and suggestions |
| [Database](database.md) | What is stored, and why it has that shape |

---

## AI

Four routes share one client and one limit per person. Details are in [AI integration](ai-integration.md).

```mermaid
sequenceDiagram
    actor You
    participant P as Coach or chat
    participant R as API route
    participant DB as MongoDB
    participant G as Groq

    You->>P: ask a question
    P->>R: question, code, test results
    R->>DB: count one use, refuse if over the limit
    R->>G: instructions and recent messages
    G-->>R: answer, piece by piece
    R-->>P: passed on as it arrives
```

---

## Theming

`next-themes` with the `class` strategy drives both the UI and the editor:

| Surface | Mechanism |
|---|---|
| UI components | Semantic Tailwind tokens (`bg-background`, `text-muted-foreground`) flip automatically |
| Monaco | Two registered themes, `modern-dark` and `modern-light` |
| Chat code blocks | `react-syntax-highlighter` style switched on the same signal |

Red means "this is where it's wrong" and green means "the tests pass", everywhere. The values are `--brand`, `--brand-ink` and `--pass` in [`globals.css`](../app/globals.css). All of them were checked for contrast in both themes.

---

## When something breaks

- [`instrumentation.ts`](../instrumentation.ts) writes one line of JSON for every server error, without the query string.
- `/api/health` says whether the app can reach its database.
- `app/error.tsx` shows the error's code, which matches the one in the log.

---

## A note on file tracing

Templates, challenges and practice modules are read with paths built while the app is running. Build tools can't see those, so the files would be missing from a serverless bundle. `outputFileTracingIncludes` in [`next.config.ts`](../next.config.ts) adds them. See [Deployment → The gotchas](deployment.md#the-gotchas).

---

## Related

- [Case study](case-study.md)
- [The debugging trainer](trainer.md)
- [Replay](replay.md)
- [The playground](playground.md)
- [Database schema](database.md)
- [API reference](api-reference.md)
- [Deployment](deployment.md)
