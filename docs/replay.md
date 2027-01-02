# Replay

[← Back to README](../README.md)

[`replay.ts`](../features/challenges/libs/replay.ts) lets people step through a test in both directions.

![Stepping through a failing test](images/replay.gif)

---

## The idea

There is no debugger to attach to inside a browser tab, so the code records itself. `addRecording()` rewrites each file so that a call goes before every statement, and around every function:

```js
// what you wrote
  sum += price;

// what runs, on the same line
  __rec.line(__call,4,{"price":()=>price,"sum":()=>sum});sum += price;
```

```mermaid
flowchart LR
    Yours["Your code"] --> Rewrite["Add a note before<br/>every line"]
    Rewrite --> Run["Run one test<br/>in the browser"]
    Run --> Steps["A list of steps:<br/>line, call, variables"]
    Steps --> Back["Step back"]
    Steps --> Forward["Step forward"]
    Steps --> Origin["Where did this<br/>value come from?"]

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class Yours,Run dark
    class Rewrite red
    class Steps now
    class Back,Forward,Origin green
```

Once the steps are on a list, going back is as easy as going forward. Nothing runs again.

## Details that matter

- **Values are read through small functions.** Reading a `const` before its own line throws, so each one is tried separately and left out if it isn't there yet.
- **Calls know who called them.** Each one gets a number when it starts, which still works when async functions take turns.
- **`#private` fields** don't show up when an object is printed, so methods read them one by one.
- **Nothing moves to another line**, so errors still point at the right place.
- **It stops at 2,000 steps.** Every challenge here needs far fewer.

## Where a value came from

"Where did this value come from?" is a search backwards for the step just before the value first appeared. Say an average of 5, 4 and 3 stars comes out as 181, because one rating arrived as text. Asking twice leads to the reason:

```mermaid
flowchart LR
    Wrong["Step 9<br/>sum is '543', not 12"] -- "came from" --> S8["Step 8<br/>adds 3 to '54'"]
    S8 -- "came from" --> S6["Step 6<br/>adds '4' to 5"]
    S6 --> Cause["The cause: '4' is text,<br/>so + joined instead of added"]

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class Wrong red
    class S8,S6 now
    class Cause green
```

## How it is checked

`npm test` records a failing test of every challenge and checks that it fails with the same message as before.

---

## Related

- [The debugging trainer](trainer.md)
- [Architecture](architecture.md)
