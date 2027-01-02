<div align="center">

<img src="public/logo.svg" alt="AeroCode" width="120" />

# AeroCode

### Get good at finding out what's wrong

AI writes more of our code every year. Somebody still has to work out why it broke.<br/>
AeroCode is where you practise that, on small projects with one hidden bug each.

### [Try it at aerocode-ebon.vercel.app](https://aerocode-ebon.vercel.app/)

The home page has three bugs to find without signing in, and the [field guide](https://aerocode-ebon.vercel.app/guide) has eight more.

[![CI](https://github.com/ayushYadav1107/aerocode/actions/workflows/ci.yml/badge.svg)](https://github.com/ayushYadav1107/aerocode/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-555555)

**[Case study](docs/case-study.md)** · **[Architecture](docs/architecture.md)** · **[Setup](docs/setup.md)** · **[Deployment](docs/deployment.md)** · **[AI](docs/ai-integration.md)** · **[Database](docs/database.md)** · **[API](docs/api-reference.md)**

</div>

![The home page, with a bug to find](docs/images/home.png)

## How it works

1. **Read the bug report.** It says what people see, not what's wrong with the code.
2. **Pin the line.** You commit to a theory before you change anything, and the server checks your guess. That measures how well you diagnose, which passing tests can't.
3. **Fix it.** Step through the failing test, forwards and backwards, to see where it goes wrong. Each challenge is a real Node project with tests and a terminal, running in your browser.
4. **Get a debrief.** Your fix next to the original one, and every step you took to get there.

![A challenge with the right line pinned and two tests failing](docs/images/challenge.png)

![The debrief: what went wrong, the original fix and a timeline](docs/images/debrief.png)

There are 24 hand-written challenges across eight kinds of bug: conditions, boundaries, data shapes, state, async, numbers and dates, leaks, and security.

## Go back to where it went wrong

Any test can be replayed line by line, in both directions. Every variable shows what it was at that moment, and one click takes you to the line that gave it that value.

![A replay: the line about to run, the value of every variable, and a timeline of all the calls](docs/images/replay.png)

There is no debugger inside a browser tab, so the code records itself: each line is rewritten to note where it is and what every variable holds. [How that works](docs/architecture.md#replay).

## It doesn't run out of bugs

The monkey in the logo has a job. It reads working code as a syntax tree, makes one small change a person could have made, and runs the tests. A change that no test notices is thrown away, and so is one that breaks everything.

| | |
|---|---|
| Practice modules | 18 |
| Changes tried | 323 |
| Kept, because the tests catch them | 274 |

That gives everyone the same **daily bug**, and **unlimited practice** on whichever kind gets past you most. CI plants all 323 again on every push to make sure the list is still right.

**Speed rounds** use the same bugs: three minutes, three misses, find as many as you can. They only need a screen to tap on, so they work on a phone. The server picks the bugs, checks each guess and keeps the time, which makes the weekly list fair.

![A speed round on a phone](docs/images/speed-round.png)

## Use your own code

Paste a file and its tests, or the bug that took your team down last week. You get a link to send to a teammate or someone you're interviewing, and you see how each of them tracked it down.

![Bugs found in someone's own code, with the number of tests each one fails](docs/images/create.png)

## See what gets past you

Your dashboard shows which kinds of bug you spot at once and which ones you circle around, and suggests what to do next. Bugs that got past you come back after 2, 7 and 21 days. You can publish a profile to link from a CV, with a badge for your GitHub README. It's private until you turn it on.

![A public profile with strengths by kind of bug](docs/images/profile.png)

## Build things too

Playgrounds are full projects in the same editor: React, Next.js, Vue, Angular, Express or Hono, or any public GitHub repository. They come with a live preview, real shells, AI suggestions as you type, and a chat that reads the file you have open.

![An Express playground with its preview and terminal](docs/images/editor.png)

## Under the hood

```mermaid
flowchart LR
    subgraph browser["Browser"]
        Editor["Monaco editor"]
        WC["WebContainer<br/><i>runs the code and tests</i>"]
    end
    subgraph server["Next.js"]
        Actions["Server actions<br/><i>hints, guesses, scores</i>"]
        AI["AI routes<br/><i>streamed, rate limited</i>"]
    end
    Files[/"challenges/ and practice/"/]
    Mongo[("MongoDB")]
    Groq["Groq"]

    Editor --> WC
    Editor --> Actions & AI
    Files --> Actions
    Actions --> Mongo
    AI --> Groq
```

- **No code runs on the server.** Node runs in the visitor's tab, so strangers' code costs nothing and can't reach anyone else.
- **Answers stay on the server.** Hints arrive one at a time and the explanation only after the fix.
- **Every challenge is proven.** `npm test` plays all 24, once broken, once fixed and once recorded.

More in [Architecture](docs/architecture.md), and the reasoning behind it in the [case study](docs/case-study.md).

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React Compiler), React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui, Monaco, xterm.js |
| Running code | WebContainers, `node:test`, acorn |
| Data | MongoDB Atlas with Prisma |
| Sign-in | Auth.js with GitHub and Google |
| AI | Groq (`openai/gpt-oss-120b`) |

## Run it yourself

```bash
git clone https://github.com/ayushYadav1107/aerocode.git
cd aerocode
npm install
cp .env.example .env     # then fill in the values
npx prisma db push       # creates the collections and indexes
npm run dev
```

You need Node 22.18 or newer, a MongoDB connection string, GitHub and Google sign-in credentials, and a free [Groq key](https://console.groq.com/keys). [Setup](docs/setup.md) explains each one.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm test` | Runs the tests and plays every challenge |
| `npm run practice:build` | Plants every practice bug again and updates the list |
| `npm run lint` | Fails on any error or warning |
| `npm run build` | Makes a production build and checks the types |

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

## Where this is going

None of these exist yet:

- **Results you can rely on.** Tests run in the browser today, so a result is only as honest as the person. Running the final fix again in a sandbox on the server would make them good enough for hiring decisions.
- **Bugs from your own history.** Every commit that fixes a bug and adds a test is a ready-made challenge.
- **Teams.** Shared sets of challenges, and a view of which kinds of bug get past the whole team.
- **More languages.** The engine only needs a parser and a test runner for each one.

## License

[MIT](LICENSE) © Ayush Yadav
