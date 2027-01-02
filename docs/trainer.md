# The debugging trainer

[← Back to README](../README.md)

Where the bugs come from, how tests run in a browser tab, and how the points work.

---

Everything about challenges is in [`features/challenges`](../features/challenges). There are three kinds, and the rest of the app can't tell them apart:

| Kind | Address | Where it comes from |
|---|---|---|
| Hand-written | `/challenges/stuck-uploads` | A folder in [`challenges/`](../challenges) |
| Practice | `/challenges/practice-lru-cache-3` | Working code from [`practice/`](../practice) with bug number 3 planted in it |
| Shared | `/challenges/shared-<id>` | Someone's own code, from the database |

`findChallenge()` in [`store.ts`](../features/challenges/libs/store.ts) turns an address into two halves: a `Challenge`, which goes to the browser, and an `Answer`, which doesn't. Hints, the explanation and the fixed file are all in the second half.

## The bug engine

```mermaid
flowchart LR
    Code["Working code<br/>and its tests"] --> Parse["Read it as a<br/>syntax tree"]
    Parse --> Change["Make one<br/>small change"]
    Change --> Run{"Run<br/>the tests"}
    Run -- "all pass" --> Nobody["Thrown away:<br/>nobody would notice"]
    Run -- "all fail, or<br/>never end" --> Broken["Thrown away:<br/>too obvious"]
    Run -- "some fail" --> Keep["Kept in<br/>bugs.json"]
    Keep --> Use["Daily bug, practice<br/>and speed rounds"]

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class Code,Parse,Use,Nobody,Broken dark
    class Change,Run red
    class Keep green
```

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

## Running the tests

```mermaid
sequenceDiagram
    actor You
    participant E as Editor
    participant P as Loop guard
    participant W as WebContainer
    participant S as Server

    You->>E: run the tests
    E->>P: every file
    P->>W: the same code, with a counter in each loop
    W->>W: node --test
    W-->>E: results, in a file of their own
    E-->>You: one red or green block per test
    opt every test passes
        E->>S: the fixed code
        S-->>You: debrief, points and the original fix
    end
```

[`run-tests.ts`](../features/challenges/libs/run-tests.ts) writes the project into a WebContainer and runs `node --test` with a small reporter.

- **Results go to a file**, so nothing the code prints can be mistaken for one.
- **The tests always come from the challenge.** They are read-only in the editor and written again before each run.
- **Endless loops throw.** `guardLoops()` adds a counter to every loop, on the same line so that line numbers still match. `kill()` can't stop a tight loop in a WebContainer, so without this the only way out is to restart it. A run that is still going after 30 seconds does exactly that.
- **The terminal has its own folder** with the code as you typed it, without the counters.

Stepping through a test is described in [Replay](replay.md).

## Scores

| | |
|---|---|
| Easy, medium, hard | 10, 20 and 40 points |
| Each hint | costs a fifth |
| Using the coach | counts as one hint |
| Right line on the first guess | half as many points again |

Only the first fix counts, and nobody gets points for a challenge they made. Trying again resets everything except that first result. Before the first fix, hints and guesses can't be reset.

> [!IMPORTANT]
> The tests run in the visitor's browser, so the server trusts the result it is told. It does refuse a fix that changes nothing, and never accepts more time than has really passed. That is enough for practice, and it's why these points don't feed a leaderboard.

## Reviews

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Later2: hint or wrong guess
    Later2: back in 2 days
    Later7: back in 7 days
    Later21: back in 21 days
    Later2 --> Later7: found cleanly
    Later7 --> Later21: found cleanly
    Later21 --> [*]: found cleanly
    Later7 --> Later2: missed again
    Later21 --> Later2: missed again
```

A bug that took a hint or a wrong guess comes back after 2 days, then 7, then 21, as long as it is found cleanly each time. Missing it again starts from the beginning. `nextReview()` in [`stats.ts`](../features/challenges/libs/stats.ts) is the whole rule.

## Speed rounds

[`features/speed-round`](../features/speed-round) shows one practice bug after another for three minutes, and you pick the line. It needs no WebContainer, so it works on any phone.

```mermaid
sequenceDiagram
    actor You
    participant B as Browser
    participant S as Server
    participant DB as MongoDB

    You->>B: start the clock
    B->>S: start
    S->>DB: save the bugs and the time
    S-->>B: the first bug, without the answer
    loop until three minutes or three misses
        You->>B: tap a line
        B->>S: that line
        S->>DB: check it, if the round hasn't moved on
        S-->>B: right or wrong, and the next bug
    end
    S-->>B: every answer, and your place this week
```

Here the server does see everything. It picks the bugs, sends one at a time without the answer, checks each guess and keeps the time. The guess is only stored if the round is still where it was when it was read, so sending two at once doesn't count twice. That makes the scores good enough for a weekly list. Only people with a public profile are named on it.

> [!NOTE]
> The practice code is public in this repository, so someone could still look a bug up while they play.

## Adding a challenge

Create the folder and add its name to `CHALLENGE_SLUGS` in [`load.ts`](../features/challenges/libs/load.ts):

```
challenges/<slug>/
├── challenge.json   title, skill, report, three hints, explanation and the fix
├── src/             the broken code
└── test/            one node:test file
```

Hints and explanations can mark code with backticks. `npm test` then checks that the bug fails a test, that other tests still pass, and that the fix passes them all. To add a practice module, put working code and thorough tests in `practice/<name>/` and run `npm run practice:build`.

---

## Related

- [Replay](replay.md)
- [Architecture](architecture.md)
- [Case study](case-study.md)
