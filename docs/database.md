# Database

[← Back to README](../README.md)

MongoDB accessed through Prisma. Schema lives in [`prisma/schema.prisma`](../prisma/schema.prisma).

---

## Why MongoDB

Prisma's MongoDB connector requires a **replica set** — a standalone `mongod` will not work. Atlas provides one on the free tier.

Because it is MongoDB rather than SQL, there are no migration files. `prisma db push` reconciles collections and indexes directly, and refuses destructive changes unless you pass `--accept-data-loss`.

```bash
npx prisma db push      # apply schema
npx prisma generate     # regenerate client (also runs on npm install)
npx prisma studio       # browse data
```

The client is generated to `lib/generated/prisma` (not the default location) and is not committed.

---

## Models

### `User`

| Field | Type | Notes |
|---|---|---|
| `id` | `String` | `@id @default(cuid()) @map("_id")` |
| `name` | `String?` | From the OAuth profile |
| `email` | `String` | Unique |
| `image` | `String?` | Avatar URL |
| `role` | `UserRole` | `ADMIN` \| `USER` \| `PREMIUM_USER`, defaults `USER` |

Relations: `accounts`, `myPlayground`, `staredPlayground`, `chatMessages`, `attempts`, `sharedChallenges`, `profile`.

### `Account`

Auth.js OAuth account linkage — provider, tokens, scope. Unique on `[provider, providerAccountId]`, indexed on `userId`. Cascades on user delete.

> Sessions are JWT, so there is no `Session` collection.

### `Playground`

| Field | Type | Notes |
|---|---|---|
| `title` | `String` | |
| `description` | `String?` | |
| `template` | `Templates` | `REACT` \| `NEXTJS` \| `EXPRESS` \| `VUE` \| `HONO` \| `ANGULAR` |
| `userId` | `String` | Owner; cascades |

### `TemplateFile`

Holds a playground's entire file tree as one JSON document.

| Field | Type | Notes |
|---|---|---|
| `content` | `Json` | Serialised `TemplateFolder` |
| `playgroundId` | `String` | **`@unique`** — one per playground |

The tree:

```ts
type TemplateFile   = { filename: string; fileExtension: string; content: string }
type TemplateFolder = { folderName: string; items: (TemplateFile | TemplateFolder)[] }
```

Storing the tree whole means loading a playground is a single read and the result can be mounted straight into a WebContainer. The cost is that saving any one file rewrites the document — acceptable at playground size, unsuitable for large repositories.

Because `playgroundId` is unique, saves use `upsert`.

### `StarMark`

Bookmarks. Unique on `[userId, playgroundId]`, so starring is idempotent.

### `ChatMessage`

Per-playground AI conversation.

| Field | Type | Notes |
|---|---|---|
| `role` | `String` | `"user"` or `"assistant"` |
| `content` | `String` | |
| `playgroundId` | `String` | Cascades |
| `userId` | `String` | Cascades |
| `createdAt` | `DateTime` | Ordering key |

Indexed on `[playgroundId, userId, createdAt]` — the exact shape of the history query. Trimmed to the 10 most recent messages per playground on each write.

### `Attempt`

One person working on one challenge. The id is `<userId>:<slug>`, so there can never be two for the same pair, even without an extra index.

| Fields | Notes |
|---|---|
| `edits`, `seconds`, `runs`, `hints`, `pins`, `found`, `done`, `events`, `chat` | The current try. "Try again" resets them |
| `solvedAt`, `solvedSeconds`, `solvedHints`, `solvedPins` | The first fix. Never changes again, and all scores come from it |
| `title`, `skill`, `difficulty` | Copied in, so lists and statistics don't have to load challenges |
| `reviewAt`, `reviewStep` | When to show it again, for bugs that took a hint or a wrong guess |

`edits` is JSON stored as text, because file names contain dots.

### `SpeedRound`

One person's speed rounds in one week, with the id `<week>:<userId>`. `best` and `bestAt` are their best that week. `bugs`, `answered`, `score`, `misses` and `startedAt` belong to the round being played, and a new round replaces them.

### `SharedChallenge`

A challenge made from someone's own code: the broken and the working version, the tests and the description. Only people with the link can open it.

### `Profile`

Exists only for people who made their results public. Its id is the name in the address, `/u/<id>`.

### `RateLimit`

One counter per person and action, with the time it starts over.

---

## Relationships

```mermaid
erDiagram
    User ||--o{ Account : "OAuth links"
    User ||--o{ Playground : owns
    User ||--o{ StarMark : bookmarks
    User ||--o{ ChatMessage : writes
    User ||--o{ Attempt : "works on"
    User ||--o{ SharedChallenge : makes
    User ||--o| Profile : publishes
    User ||--o{ SpeedRound : plays
    Playground ||--|| TemplateFile : "file tree"
    Playground ||--o{ StarMark : "starred by"
    Playground ||--o{ ChatMessage : "conversation"

    User {
        string id PK
        string email UK
        string name
        string image
        enum   role "USER | ADMIN | PREMIUM_USER"
    }
    Account {
        string id PK
        string userId FK
        string provider UK "google | github"
        string providerAccountId UK
    }
    Playground {
        string id PK
        string title
        string description
        enum   template "REACT | NEXTJS | VUE | ANGULAR | EXPRESS | HONO"
        string userId FK
    }
    TemplateFile {
        string id PK
        json   content "whole TemplateFolder tree"
        string playgroundId FK "unique - one per playground"
    }
    StarMark {
        string id PK
        string userId FK
        string playgroundId FK
        bool   isMarked
    }
    ChatMessage {
        string id PK
        string role "user | assistant"
        string content
        string playgroundId FK
        string userId FK
        date   createdAt "indexed"
    }
    Attempt {
        string id PK "userId:slug"
        string userId FK
        string slug
        bool   done
        date   solvedAt "first fix"
        date   reviewAt "when it comes back"
    }
    SharedChallenge {
        string id PK
        string userId FK
        string title
        string broken
        string fixed
        string tests
    }
    SpeedRound {
        string id PK "week:userId"
        string userId FK
        int    week
        int    best
    }
    Profile {
        string id PK "name in the address"
        string userId FK "unique"
    }
```

Every relation cascades from `User` and `Playground`, so deleting either cleans up completely.

---

## Access patterns

Data access goes through server actions, never direct client queries:

| Location | Responsibility |
|---|---|
| [`features/playground/actions`](../features/playground/actions/index.ts) | Playgrounds: create, list, delete, duplicate, save files, import from repo |
| [`features/challenges/libs/store.ts`](../features/challenges/libs/store.ts) and [`actions`](../features/challenges/actions/index.ts) | Attempts and shared challenges |
| [`features/speed-round`](../features/speed-round) | Speed rounds and the weekly list |
| [`features/profile`](../features/profile) | Public profiles and account deletion |
| [`features/ai-chat/actions`](../features/ai-chat/actions/index.ts) | Chat history |
| [`features/auth/actions`](../features/auth/actions/index.ts) | `currentUser()` |

Every action resolves the session itself and scopes queries by `userId`. Ownership is never taken from client input. A write to a playground you do not own throws instead of failing quietly.

---

## Related

- [Architecture](architecture.md)
- [Setup](setup.md)
