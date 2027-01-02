<div align="center">

<a href="https://aerocode-ebon.vercel.app/"><img src="docs/images/banner.png" alt="AeroCode: get good at finding out what's wrong" width="100%" /></a>

AI writes more of our code every year. Somebody still has to work out why it broke.<br/>
**AeroCode is where you practise that, on small projects with one hidden bug each.**

[![CI](https://github.com/ayushYadav1107/aerocode/actions/workflows/ci.yml/badge.svg)](https://github.com/ayushYadav1107/aerocode/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-555555)

### [Try it: three bugs, no account needed](https://aerocode-ebon.vercel.app/)

[How it works](#how-it-works) · [Replay](#go-back-to-where-it-went-wrong) · [The monkey](#it-doesnt-run-out-of-bugs) · [Tour](#a-quick-tour) · [Under the hood](#under-the-hood) · [Run it](#run-it-yourself) · [Docs](#read-more)

</div>

---

## How it works

```mermaid
flowchart LR
    Report["<b>Read</b><br/>what people see,<br/>not what's wrong"] --> Pin["<b>Pin the line</b><br/>commit to a theory<br/>before you touch it"]
    Pin --> Replay["<b>Replay</b><br/>step through the<br/>failing test"]
    Replay --> Fix["<b>Fix it</b><br/>until every<br/>test passes"]
    Fix --> Debrief["<b>Debrief</b><br/>your fix next to<br/>the original"]
    Debrief -. "missed it? it comes back<br/>after 2, 7 and 21 days" .-> Report

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class Report,Debrief dark
    class Pin red
    class Replay now
    class Fix green
```

Passing tests only show that you got there in the end. Pinning the line first shows whether you **knew** where the bug was, and the server checks that first guess.

<table>
  <tr>
    <td width="50%"><img src="docs/images/challenge.png" alt="A challenge with the right line pinned and two tests failing" /></td>
    <td width="50%"><img src="docs/images/debrief.png" alt="The debrief: what went wrong, the original fix and a timeline" /></td>
  </tr>
  <tr>
    <td align="center">A real Node project with tests and a terminal, in your browser</td>
    <td align="center">What went wrong, and every step you took to find it</td>
  </tr>
</table>

There are **24 hand-written challenges** across eight kinds of bug: conditions, boundaries, data shapes, state, async, numbers and dates, leaks, and security. Each kind has a page in the [field guide](https://aerocode-ebon.vercel.app/guide), open to everyone.

## Go back to where it went wrong

Any test can be replayed line by line, in both directions. Every variable shows what it was at that moment, and one click takes you to the line that gave it that value.

![Stepping through a failing test: the yellow line moves and the variables change with it](docs/images/replay.gif)

A browser tab has no debugger to attach to, so the code records itself. [How that works](docs/replay.md)

## It doesn't run out of bugs

The monkey in the logo has a job. It takes working code, makes one small change a person could have made, and runs the tests.

```mermaid
flowchart LR
    Code["Working code<br/>18 modules"] --> Change["The monkey changes<br/>one small thing<br/><b>323 tried</b>"]
    Change --> Tests{"Run<br/>the tests"}
    Tests -- "nobody notices" --> Bin["Thrown away"]
    Tests -- "everything breaks" --> Bin
    Tests -- "some tests fail" --> Keep["<b>274 kept</b>"]
    Keep --> Daily["Daily bug"] & Practice["Practice"] & Speed["Speed rounds"]

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class Code,Bin,Daily,Practice,Speed dark
    class Change,Tests red
    class Keep green
```

Everyone gets the same **daily bug**, and you can practise whichever kind gets past you most. CI plants all 323 again on every push to make sure the list is still right. [How that works](docs/trainer.md#the-bug-engine)

## A quick tour

<table>
  <tr>
    <td width="260" align="center"><img src="docs/images/speed-round.png" alt="A speed round on a phone" width="230" /></td>
    <td>
      <h3>Speed rounds</h3>
      <p>Three minutes, three misses, find as many as you can. You only need something to tap on, so it works on a phone.</p>
      <p>The server picks the bugs, checks each guess and keeps the time. That makes the weekly list fair.</p>
      <h3>A dashboard that knows your blind spots</h3>
      <p>It shows which kinds of bug you spot at once and which ones you circle around, and suggests what to do next.</p>
      <h3>A profile for your CV</h3>
      <p>Publish your results and add a badge to your GitHub README. It's private until you turn it on.</p>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/images/dashboard.png" alt="The dashboard: today's bug, bugs that are back, and this week's speed rounds" /></td>
    <td width="50%"><img src="docs/images/profile.png" alt="A public profile with strengths by kind of bug" /></td>
  </tr>
  <tr>
    <td align="center"><b>Dashboard</b><br/>What to do next</td>
    <td align="center"><b>Public profile</b><br/>Strengths by kind of bug</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/create.png" alt="Bugs found in someone's own code, with the number of tests each one fails" /></td>
    <td width="50%"><img src="docs/images/editor.png" alt="An Express playground with its preview and terminal" /></td>
  </tr>
  <tr>
    <td align="center"><b>Use your own code</b><br/>Send a teammate or a candidate a link, and see how they track it down</td>
    <td align="center"><b>Playgrounds</b><br/>React, Next.js, Vue, Angular, Express, Hono or any public GitHub repository</td>
  </tr>
</table>

## Under the hood

```mermaid
flowchart LR
    subgraph browser["Your browser"]
        direction TB
        Editor["Monaco editor"] --> Engine["Loop guard<br/>and recorder"]
        Engine --> WC["WebContainer<br/>runs the code and tests"]
    end
    subgraph server["Next.js"]
        direction TB
        Actions["Server actions<br/>hints, guesses, scores"]
        AI["AI routes<br/>streamed, rate limited"]
    end
    Files[/"challenges/<br/>and practice/"/] --> Actions
    browser -- "guesses and questions" --> server
    Actions --> Mongo[("MongoDB")]
    AI --> Groq["Groq"]

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000

    class Editor,Actions,AI,Groq,Mongo,Files dark
    class Engine red
    class WC green
    style browser fill:none,stroke:#71717a
    style server fill:none,stroke:#71717a
```

| Decision | What it gives you |
|---|---|
| **No code runs on the server** | Node runs in the visitor's tab, so strangers' code costs nothing and can't reach anyone else |
| **Answers stay on the server** | Hints arrive one at a time, and the explanation only after the fix |
| **Every challenge is proven** | `npm test` plays all 24: once broken, once fixed and once recorded |
| **Endless loops stop themselves** | A counter in every loop reports them in about 6 seconds instead of 36 |

<details>
<summary><b>What it's built with</b></summary>
<br/>

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React Compiler), React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui, Monaco, xterm.js |
| Running code | WebContainers, `node:test`, acorn |
| Data | MongoDB Atlas with Prisma |
| Sign-in | Auth.js with GitHub and Google |
| AI | Groq (`openai/gpt-oss-120b`) |

</details>

<details>
<summary><b>Where everything is</b></summary>
<br/>

```
app/                 pages and API routes
features/
  challenges/        the trainer: bug engine, test runner, replay, workspace, scores
  speed-round/       three-minute rounds and the weekly list
  guide/             how to recognise and track down each kind of bug
  playground/        the editor, file tree and saving
  webContainers/     Node in the browser, previews and terminals
  ai-chat/           the playground's chat
  profile/           public profiles and account deletion
challenges/          24 broken projects with their tests and fixes
practice/            18 working modules the monkey gets to break
Aerocode-starters/   templates for playgrounds
```

</details>

## Run it yourself

You need Node 22.18 or newer, a MongoDB connection string, GitHub and Google sign-in credentials, and a free [Groq key](https://console.groq.com/keys). [Setup](docs/setup.md) explains each one.

```bash
git clone https://github.com/ayushYadav1107/aerocode.git
cd aerocode
npm install
cp .env.example .env     # then fill in the values
npx prisma db push       # creates the collections and indexes
npm run dev
```

<details>
<summary><b>All the commands</b></summary>
<br/>

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm test` | Runs the tests and plays every challenge |
| `npm run practice:build` | Plants every practice bug again and updates the list |
| `npm run lint` | Fails on any error or warning |
| `npm run build` | Makes a production build and checks the types |

</details>

## Read more

| Page | What's in it |
|---|---|
| **[Case study](docs/case-study.md)** | The problem, the hard parts and the results, with numbers |
| **[Architecture](docs/architecture.md)** | How the pieces fit together |
| **[The trainer](docs/trainer.md)** | Planting bugs, running tests, points and reviews |
| **[Replay](docs/replay.md)** | How code records itself |
| **[Playground](docs/playground.md)** | Files, templates, GitHub import and previews |
| **[AI](docs/ai-integration.md)** · **[Database](docs/database.md)** · **[API](docs/api-reference.md)** | The details |
| **[Setup](docs/setup.md)** · **[Deployment](docs/deployment.md)** | Running it on your computer, and on Vercel |

## Where this is going

None of these exist yet:

- **Results you can rely on.** Tests run in the browser today, so a result is only as honest as the person. Running the final fix again in a sandbox on the server would make them good enough for hiring decisions.
- **Bugs from your own history.** Every commit that fixes a bug and adds a test is a ready-made challenge.
- **Teams.** Shared sets of challenges, and a view of which kinds of bug get past the whole team.
- **More languages.** The engine only needs a parser and a test runner for each one.

## License

[MIT](LICENSE) © Ayush Yadav
