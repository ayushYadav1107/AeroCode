# API reference

[← Back to README](../README.md)

Every HTTP route, plus the server actions that back most data access.

---

## Authentication

Every route except `/api/auth/*` and `/api/health` needs a session. [`middleware.ts`](../middleware.ts) answers `401` with JSON when there is none, and each route checks again.

Errors look the same everywhere: `{ "error": "a sentence you can show" }`. Over the limit, it is `429`.

---

## `POST /api/coach`

Help with a challenge. Answers in plain text, piece by piece.

| Field | Type | Notes |
|---|---|---|
| `slug` | `string` | The challenge |
| `message` | `string` | Up to 2,000 characters |
| `edits` | `Record<path, string>` | The code as it is now |
| `results` | `string` | The latest test results |

**Errors**: `400` no message or too long, `404` no such challenge, `502` the AI didn't answer.

---

## `POST /api/draft`

A first version of some text for the create page.

| Field | Type | Notes |
|---|---|---|
| `kind` | `"tests"` or `"report"` | |
| `code` | `string` | The code for tests, or a diff for a report. Up to 20 KB |
| `fileName` | `string` | Such as `cart.js` |

**200**: `{ "text": "..." }`

---

## `POST /api/chat`

The playground's chat. Answers in plain text, piece by piece.

| Field | Type | Notes |
|---|---|---|
| `message` | `string` | Up to 8,000 characters |
| `history` | `{role, content}[]` | The last 10 are used |
| `files` | `{name, content}[]` | The open file and attachments. Up to 6 files, 30 KB of each |

**Errors**: `400` no message or too long, `502` the AI didn't answer.

---

## `POST /api/code-suggestion`

Inline editor completion.

**Body**

| Field | Type | Required |
|---|---|---|
| `fileContent` | `string` | yes |
| `cursorLine` | `number` | yes |
| `cursorColumn` | `number` | yes |
| `suggestionType` | `string` | yes |
| `fileName` | `string` | no |

**200**
```jsonc
{
  "suggestion": "code to insert at the cursor",
  "context": { "language": "TypeScript", "framework": "React", "isInFunction": true, /* … */ },
  "metadata": { "language": "…", "framework": "…", "position": {}, "generatedAt": "ISO" }
}
```

**400** on invalid input. AI failures do **not** error — they return an empty suggestion so typing is never interrupted.

---

## `POST /api/github-import`

Converts a public GitHub repository into a playground file tree.

**Body**
```json
{ "url": "https://github.com/owner/repo" }
```

Accepted forms: full URL, `www.` prefix, `.git` suffix, trailing path, bare `owner/repo`. Non-GitHub hosts are rejected.

**200**
```jsonc
{
  "name": "repo",
  "description": "…",
  "branch": "main",           // the repo's real default branch
  "fileCount": 42,
  "truncated": false,         // true if the file cap was hit
  "templateData": { "folderName": "repo", "items": [] }
}
```

**Limits and filtering**

| | |
|---|---|
| Max files | 300 |
| Max file size | 150 KB |
| Skipped directories | `.git`, `node_modules`, `dist`, `build`, `.next`, `.turbo`, `vendor` |
| Skipped files | Images, fonts, archives, media, binaries, lockfiles |
| Also skipped | Anything containing a NUL byte (binary the extension filter missed) |

**Errors** — `400` malformed URL or nothing importable; `401` signed out; `404` repo missing or private; `429` GitHub rate limit (set `GITHUB_TOKEN`); `502` GitHub unreachable.

> Private repositories are not supported. The OAuth app requests no `repo` scope.

---

## `GET /api/template/[id]`

Returns the starter file tree for a playground's template. Reads from `Aerocode-starters/` in memory — it never writes to disk.

**200**
```json
{ "success": true, "templateJson": { "folderName": "…", "items": [] } }
```

**Errors** — `400` missing id; `404` playground or template not found; `500` unreadable or unserialisable tree.

> This route depends on `outputFileTracingIncludes`. See [Deployment](deployment.md#the-gotchas).

---

## `GET /api/health`

`{ "ok": true }`, or `503` with `{ "ok": false }` when the database can't be reached. Public, for uptime monitors.

---

## `/api/auth/[...nextauth]`

Auth.js handler — sign-in, callbacks, sign-out, session. Publicly reachable by necessity. Callback URLs:

```
<origin>/api/auth/callback/github
<origin>/api/auth/callback/google
```

---

### `GET /u/[name]/badge.svg`

A badge for a GitHub README with someone's level and number of fixed bugs. Public, like the profile it belongs to, and cached for an hour. `404` without a public profile.

---

## Server actions

Most data access uses server actions rather than HTTP. All resolve the session server-side and scope by `userId`.

### Challenges: [`features/challenges/actions`](../features/challenges/actions/index.ts)

| Action | Purpose |
|---|---|
| `saveProgress(slug, progress)` | Edits, time, test runs and the timeline |
| `showHint(slug)` | Reveals one more hint |
| `pinLine(slug, file, line, text)` | Checks a guess: right, near or wrong |
| `finish(slug, progress)` | Records the fix and returns the explanation |
| `tryAgain(slug)` | Starts over, once it has been fixed |
| `startPractice(skill?)` | Opens a practice bug that hasn't been fixed yet |
| `startReview(slug)` | Opens a bug from the review list as if it were new |
| `shareChallenge(input)` / `deleteShared(id)` | Challenges made from someone's own code |

### Speed rounds: [`features/speed-round/actions.ts`](../features/speed-round/actions.ts)

| Action | Purpose |
|---|---|
| `startRound()` | Picks the bugs, starts the clock and returns the first one, without its answer |
| `guessLine(line)` | Checks the guess, then returns the answer and the next bug. `null` once the time is up |

### Account: [`features/profile/actions.ts`](../features/profile/actions.ts)

| Action | Purpose |
|---|---|
| `publishProfile(name)` / `hideProfile()` | The public page at `/u/<name>` |
| `deleteAccount()` | Removes the account and everything in it |

### Playgrounds — [`features/playground/actions`](../features/playground/actions/index.ts)

| Action | Purpose |
|---|---|
| `createPlayground({title, template, description?})` | New playground from a template |
| `createPlaygroundFromRepo({title, description?, templateData})` | New playground from an import |
| `getAllPlaygroundForUser()` | List, newest first, with star state |
| `getPlaygroundById(id)` | Title, description and file tree |
| `SaveUpdatedCode(playgroundId, data)` | Upsert the file tree |
| `deleteProjectById(id)` / `editProjectById(id, data)` / `duplicateProjectById(id)` | Manage |
| `toggleStarMarked(playgroundId, isChecked)` | Star / unstar |

### Chat — [`features/ai-chat/actions`](../features/ai-chat/actions/index.ts)

| Action | Purpose |
|---|---|
| `getChatHistory(playgroundId)` | Last 10 messages, oldest first |
| `saveChatMessage(playgroundId, role, content)` | Append and trim |
| `clearChatHistory(playgroundId)` | Delete the thread |

---

## Related

- [AI integration](ai-integration.md)
- [Database](database.md)
- [Architecture](architecture.md)
