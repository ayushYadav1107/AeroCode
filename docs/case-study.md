# Case study: a debugging trainer that makes its own bugs

[← Back to README](../README.md)

## Situation

AeroCode began as an online editor: pick a template, write code, see it run in the browser. It worked, but so do many others.

Meanwhile, the work around code was changing. AI writes more and more of it, and the slow part is finding out why something is wrong. Practice sites mostly ask you to write a function from scratch. Few give you code that is already broken and ask you to find the reason.

## Task

Turn the editor into a place to practise debugging, with three conditions:

1. **It has to measure finding the bug, not just fixing it.** Passing tests only show that someone got there in the end.
2. **It can't depend on writing every challenge by hand.** People would finish them in a weekend.
3. **It has to run strangers' code safely on a free hosting plan.**

## Action

### Measuring the diagnosis

Before changing anything, you pin the line you think is wrong. The server compares it with the real one and only answers *right*, *right file* or *wrong file*. The first guess is what counts.

Editing moves lines around, so a guess made on line 53 may mean line 52 of the original. The server lines up the two versions with a diff and looks the original line up. Hints and explanations also stay on the server until they are earned, so they can't be read out of the page.

### Making bugs that are real

The engine borrows from mutation testing. It parses working code into a syntax tree and applies ten rules, each copying a mistake people really make: `<` instead of `<=`, a forgotten `await`, a copy that isn't a copy, a missing early return.

Most of the difficulty is in deciding which results are any good. A change that no test notices isn't a bug, and one that breaks everything isn't a puzzle. So each one is run against the module's tests and kept only if some fail, some pass and all of them finish.

The id of a bug depends only on the source, so a file name and a number always give the same one. That is what makes a daily bug possible: everyone gets the same number, and nothing has to be stored.

### Showing what the code really did

Most of debugging is asking what a value was at some earlier moment. A normal debugger only goes forwards, and there is none to attach to in a browser tab.

So the code records itself. Each file is parsed again and rewritten so that every line first notes where it is and what each variable holds. You can then step through a failing test in both directions, and ask of any value: where did this come from?

The risk was changing what the code does while watching it. I recorded all 441 tests of the challenges and of a sample of practice bugs and compared them with normal runs. Every result and every error message was the same. The test suite keeps checking this for each challenge.

### Running code without a server

Node runs inside the visitor's tab, in a WebContainer. That costs nothing to host and keeps one person's code away from everyone else's. It also brought the worst problem: an endless loop can't be stopped from outside, so the only way out was to wait 30 seconds and restart everything.

The engine already had a parser, so it got a second job. Before each run it adds a counter to every loop, on the same line so that line numbers still match. A loop that passes a million rounds throws an error that says so.

### Keeping score fairly

Fixes are tested in the visitor's browser, so the server can't prove them. Speed rounds are built the other way round: the server picks the bugs, keeps the time and checks each guess, and the answer never leaves it early. That is why they have a weekly list and fixes don't.

### Making it hold up

- Every query is tied to the signed-in user, with tests that try each action as somebody else.
- AI features are limited per person, with one atomic counter in the database, because serverless functions don't share memory.
- The coach knows the answer and is told never to give it away. I tried giving up, claiming to be the teacher and telling it to ignore its instructions, and it kept to hints.
- CI runs the linter, the tests, a production build and a full check of the practice bugs on every push.

## Result

| | Before | After |
|---|---|---|
| Hand-written challenges | 5 | 24, each played broken and fixed on every push |
| Generated bugs | none | 274 kept of 323 tried, checked in under 20 seconds |
| Seeing what a value was earlier | add a `console.log` and run again | step back through a recording made in about 1 second |
| Time until an endless loop is reported | 36 seconds | 6 seconds |
| AI chat, suggestions and terminal | 4,412 lines | 845 lines, and answers now stream |
| Lint problems | 52 errors, 88 warnings | none, and CI keeps it that way |
| Automated tests | 36 | 117, in about 4 seconds |

Times were measured on one Windows laptop, with the browser checks running side by side.

## What I would do next

Tests run in the browser, so the server has to take people's word for the result. That is fine for practice and not for hiring. The next step is to run the final version again in a sandbox on the server.

I would also turn real history into challenges. Every commit that fixes a bug and adds a test already has everything one needs.
