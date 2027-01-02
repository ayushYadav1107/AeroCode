# Architecture

[← Back to README](../README.md)

How AeroCode is put together, and why a few unusual choices exist.

---

## System overview

AeroCode is a single Next.js App Router application. There is no separate backend — API routes and server actions do the server work, MongoDB stores state, and user code *runs in the browser* rather than on a server.

```mermaid
flowchart TB
    subgraph browser["🌐 Browser"]
        direction TB
        UI["React 19 UI<br/>Tailwind · shadcn/ui"]
        Monaco["Monaco Editor<br/>light + dark themes"]
        Chat["AI chat and coach"]
        Store["Zustand<br/>file explorer state"]
        WC["WebContainer + xterm.js<br/><i>runs npm install & dev servers</i>"]
    end

    subgraph next["▲ Next.js Server"]
        direction TB
        MW["middleware.ts<br/><i>sign-in check, deny by default</i>"]
        API["API Routes"]
        SA["Server Actions"]
    end

    subgraph external["☁️ External Services"]
        direction TB
        Groq["Groq API<br/>openai/gpt-oss-120b"]
        GH["GitHub REST API"]
        Mongo[("MongoDB Atlas")]
    end

    Disk[/"Aerocode-starters/, challenges/ and practice/<br/>files on disk"/]

    UI --> Monaco & Chat & Store
    Store -- "file tree" --> WC
    WC -. "preview URL<br/>(never touches server)" .-> UI

    Monaco -- "suggestions" --> MW
    Chat -- "messages" --> MW
    UI -- "save · create · import" --> MW

    MW --> API & SA
    API --> Groq & GH
    API & SA --> Disk
    SA --> Mongo

    classDef browserBox fill:#1e1b4b,stroke:#6366f1,color:#e0e7ff
    classDef serverBox fill:#111827,stroke:#6b7280,color:#f3f4f6
    classDef extBox fill:#422006,stroke:#f59e0b,color:#fef3c7
    classDef diskBox fill:#064e3b,stroke:#10b981,color:#d1fae5

    class UI,Monaco,Chat,Store,WC browserBox
    class MW,API,SA serverBox
    class Groq,GH,Mongo extBox
    class Disk diskBox
```

The important idea: **user code never executes on the server.** WebContainers run a Node-compatible runtime compiled to WebAssembly inside the tab. The server only ever stores and retrieves *text*.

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
flowchart TD
    Req(["Incoming request"]) --> Public{"in routes.ts as public?"}
    Public -- yes --> Allow1["allow"]
    Public -- no --> Session{"genuine session cookie?"}
    Session -- yes --> Page["page or route checks<br/>that the account still exists"]
    Session -- no --> Kind{"API route?"}
    Kind -- yes --> Json["401 with JSON"]
    Kind -- no --> SignIn["sign in, then return here"]
```

Everything is **closed by default**. A new page needs an account until it is added to `publicRoutes` in [`routes.ts`](../routes.ts). The public pages are the home page, sign-in, the privacy page, share pictures, `/api/health`, the field guide and published profiles (`/u/<name>`).

There are two checks on purpose. The middleware only sees whether the cookie is genuine. `requirePageUser()` and `requireUserId()` in [`require-user.ts`](../features/auth/require-user.ts) also look the account up, so a cookie stops working everywhere once its account is deleted.

After signing in, people return to the page they were opening. `safePath()` only accepts paths inside the site, so a crafted link can't send them elsewhere.

> [!IMPORTANT]
> `trustHost: true` is set in [`auth.config.ts`](../auth.config.ts), which both the main NextAuth instance in `auth.ts` and the separate instance built by `middleware.ts` consume. Without it Auth.js rejects requests whose `Host` header it cannot verify, which breaks every deployment that is not localhost — and on the middleware instance it fails *open*. See [Deployment → The gotchas](deployment.md#the-gotchas).

---

## Debugging challenges

Everything about them is in [`features/challenges`](../features/challenges). There are three kinds, and the rest of the app can't tell them apart:

| Kind | Address | Where it comes from |
|---|---|---|
| Hand-written | `/challenges/stuck-uploads` | A folder in [`challenges/`](../challenges) |
| Practice | `/challenges/practice-lru-cache-3` | Working code from [`practice/`](../practice) with bug number 3 planted in it |
| Shared | `/challenges/shared-<id>` | Someone's own code, from the database |

`findChallenge()` in [`store.ts`](../features/challenges/libs/store.ts) turns an address into two halves: a `Challenge`, which goes to the browser, and an `Answer`, which doesn't. Hints, the explanation and the fixed file are all in the second half.

### The bug engine

[`plant-bug.ts`](../features/challenges/libs/plant-bug.ts) parses a file with acorn and applies ten rules to every node. Each rule copies a real mistake and carries a hint and a lesson:

| Rule | Example |
|---|---|
| `compare` | `<` becomes `<=` |
| `offByOne` | `i + 1` becomes `i` |
| `andOr` | `&&` becomes `\|\|`, and `??` becomes `\|\|` |
| `lostNot` | `!ready` becomes `ready` |
| `lostGuard` | an early `return` disappears |
| `lostAwait` | `await save()` becomes `save()` |
| `lostCopy` | `[...list]` becomes `list` |
| `lostStep` | `active -= 1;` disappears |
| `swappedOrder` | `a - b` becomes `b - a` |
| `wrongMath` | `Math.floor` becomes `Math.round` |

Whether a change matters is for the tests to say. `npm run practice:build` plants every possible bug, runs each module's tests, and keeps the ones where some tests fail, some pass and all of them finish. The list goes to `practice/bugs.json`, with the name of a test that each bug breaks. CI repeats this with `-- --check` and fails if the list is out of date.

A module can name its own skill in `module.json`. In code that decides who may open a document, every mistake is a security bug, whichever rule made it.

The ids depend only on the source, so changing a practice module means building the list again.

**The daily bug** needs no storage. [`practice.ts`](../features/challenges/libs/practice.ts) multiplies the day number by a step that shares no factor with the number of bugs, which visits each of them once before any comes back. Days are in UTC, so it changes for everyone at the same moment.

**Your own code** goes through the same engine, in your browser. `/create` checks that your tests pass, then tries changes until it has found up to eight that they catch.

### Running the tests

[`run-tests.ts`](../features/challenges/libs/run-tests.ts) writes the project into a WebContainer and runs `node --test` with a small reporter.

- **Results go to a file**, so nothing the code prints can be mistaken for one.
- **The tests always come from the challenge.** They are read-only in the editor and written again before each run.
- **Endless loops throw.** `guardLoops()` adds a counter to every loop, on the same line so that line numbers still match. `kill()` can't stop a tight loop in a WebContainer, so without this the only way out is to restart it. A run that is still going after 30 seconds does exactly that.
- **The terminal has its own folder** with the code as you typed it, without the counters.

### Replay

[`replay.ts`](../features/challenges/libs/replay.ts) lets people step through a test in both directions. There is no debugger to attach to inside a browser tab, so the code records itself. `addRecording()` rewrites each file so that a call goes before every statement, and around every function:

```js
// what you wrote
  sum += price;

// what runs, on the same line
  __rec.line(__call,4,{"price":()=>price,"sum":()=>sum});sum += price;
```

- **Values are read through small functions.** Reading a `const` before its own line throws, so each one is tried separately and left out if it isn't there yet.
- **Calls know who called them.** Each one gets a number when it starts, which still works when async functions take turns.
- **`#private` fields** don't show up when an object is printed, so methods read them one by one.
- **Nothing moves to another line**, so errors still point at the right place.
- **It stops at 2,000 steps.** Every challenge here needs far fewer.

`npm test` records a failing test of every challenge and checks that it fails with the same message as before. "Where did this value come from?" is a search backwards for the step just before the value first appeared.

### Scores

| | |
|---|---|
| Easy, medium, hard | 10, 20 and 40 points |
| Each hint | costs a fifth |
| Using the coach | counts as one hint |
| Right line on the first guess | half as many points again |

Only the first fix counts, and nobody gets points for a challenge they made. Trying again resets everything except that first result. Before the first fix, hints and guesses can't be reset.

> [!IMPORTANT]
> The tests run in the visitor's browser, so the server trusts the result it is told. It does refuse a fix that changes nothing, and never accepts more time than has really passed. That is enough for practice, and it's why these points don't feed a leaderboard.

### Reviews

A bug that took a hint or a wrong guess comes back after 2 days, then 7, then 21, as long as it is found cleanly each time. Missing it again starts from the beginning. `nextReview()` in [`stats.ts`](../features/challenges/libs/stats.ts) is the whole rule.

### Speed rounds

[`features/speed-round`](../features/speed-round) shows one practice bug after another for three minutes, and you pick the line. It needs no WebContainer, so it works on any phone.

Here the server does see everything. It picks the bugs, sends one at a time without the answer, checks each guess and keeps the time. The guess is only stored if the round is still where it was when it was read, so sending two at once doesn't count twice. That makes the scores good enough for a weekly list. Only people with a public profile are named on it.

> [!NOTE]
> The practice code is public in this repository, so someone could still look a bug up while they play.

### Adding a challenge

Create the folder and add its name to `CHALLENGE_SLUGS` in [`load.ts`](../features/challenges/libs/load.ts):

```
challenges/<slug>/
├── challenge.json   title, skill, report, three hints, explanation and the fix
├── src/             the broken code
└── test/            one node:test file
```

`npm test` then checks that the bug fails a test, that other tests still pass, and that the fix passes them all. To add a practice module, put working code and thorough tests in `practice/<name>/` and run `npm run practice:build`.

---

## The playground

### How files are stored

A playground's files live as a single JSON blob — a `TemplateFolder` tree — in the `TemplateFile` collection:

```ts
type TemplateFile   = { filename: string; fileExtension: string; content: string }
type TemplateFolder = { folderName: string; items: (TemplateFile | TemplateFolder)[] }
```

This denormalised shape means opening a playground is one query rather than a tree of joins, and the whole tree can be handed to a WebContainer in one go.

> [!NOTE]
> The trade-off: a single file edit rewrites the whole document. Fine at playground scale, wrong for a real filesystem.

### Where the files come from

Two sources produce an identical tree, so everything downstream is unaware of the origin:

```mermaid
flowchart LR
    subgraph sources["Origin"]
        T["📁 Template<br/>REACT · NEXTJS · VUE<br/>ANGULAR · EXPRESS · HONO"]
        G["🐙 GitHub repo URL"]
    end

    T --> TR["/api/template/[id]<br/><i>scans disk</i>"]
    G --> GR["/api/github-import<br/><i>fetches tree + blobs</i>"]

    TR --> Tree["TemplateFolder JSON"]
    GR --> Tree

    Tree --> DB[("TemplateFile<br/>in MongoDB")]
    Tree --> Mount["Mounted into<br/>WebContainer"]
    Tree --> Explorer["File explorer<br/>+ Monaco tabs"]

    classDef src fill:#422006,stroke:#f59e0b,color:#fef3c7
    classDef mid fill:#111827,stroke:#6b7280,color:#f3f4f6
    classDef out fill:#1e1b4b,stroke:#6366f1,color:#e0e7ff
    class T,G src
    class TR,GR,Tree mid
    class DB,Mount,Explorer out
```

Client-side, [`useFileExplorer`](../features/playground/hooks/useFileExplorer.ts) (Zustand) owns the file tree, open tabs, the active file, and unsaved-change flags. Files are identified by their path from the project root, never by name alone.

### Editing and running

```mermaid
sequenceDiagram
    actor You
    participant M as Monaco
    participant Z as Zustand store
    participant W as WebContainer
    participant S as Server Action
    participant DB as MongoDB

    You->>M: type
    M->>Z: updateFileContent()
    Z-->>M: tab marked unsaved ●

    You->>M: Ctrl+S
    M->>S: SaveUpdatedCode()
    S->>DB: upsert TemplateFile
    S->>W: writeFileSync(path, content)
    W-->>You: dev server hot-reloads preview

    Note over W: npm install and dev servers<br/>run inside the browser tab
```

> [!IMPORTANT]
> WebContainers require **cross-origin isolation**. [`next.config.ts`](../next.config.ts) sets `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy` on every route. The COEP value lives in [`coep.ts`](../features/webContainers/coep.ts) so the header and client agree on one value — it is `require-corp`, because `credentialless` is Chromium-only and breaks Firefox and Safari. Remove these headers and the preview stops working entirely.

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
- [Database schema](database.md)
- [API reference](api-reference.md)
- [Deployment](deployment.md)
