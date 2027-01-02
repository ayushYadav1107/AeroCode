import type { Skill } from "@/features/challenges/skills";
import type { Puzzle } from "@/features/home/components/puzzle-card";

export interface Guide {
  /** What the kind of bug is, and why people miss it. */
  intro: string;
  puzzle: Puzzle;
  signs: string[];
  /** How to track it down: what to do, then why it works. */
  steps: [action: string, detail: string][];
  prevent: string;
}

export const GUIDES: Record<Skill, Guide> = {
  logic: {
    intro:
      "A condition lets the wrong cases through, or keeps the right ones out. The code around it is usually fine, so it reads well and still does the opposite of what it says.",
    puzzle: {
      file: "billing.js",
      report: "Everyone in the company can open the billing page, not just owners and admins.",
      code: [
        "function canOpenBilling(user) {",
        "  if (!user) return false;",
        "  if (user.suspended) return false;",
        '  return user.role !== "member" || user.role !== "guest";',
        "}",
      ],
      bug: 4,
      fixed: '  return user.role !== "member" && user.role !== "guest";',
      why: "No role is both `\"member\"` and `\"guest\"`, so at least one side is always true. Two things that must both be ruled out need `&&`.",
      test: "a member can't open the billing page",
    },
    signs: [
      "It works for some people or inputs and never for others.",
      "The result is exactly the opposite of what you expect.",
      "A case nobody thought about gets the default treatment.",
    ],
    steps: [
      ["Pick one input that goes wrong", "Use a real one from the report, not one you make up. \"A member opens billing\" is enough."],
      ["Write true or false above each part", "Work out every half of the condition for that one input, and only then combine them."],
      ["Try the neighbour that works", "Compare it with an input that behaves. The part that differs is the part that decides."],
      ["Look for the case that isn't there", "Ask what happens with `null`, an empty list, or a role added last month. Missing code is harder to see than wrong code."],
    ],
    prevent:
      "Say what is allowed instead of what isn't. \"Owner or admin\" stays right when someone adds a new role. \"Not a member\" doesn't.",
  },
  boundary: {
    intro:
      "Everything works in the middle and breaks at the edge: the first item, the last page, the exact limit. People test with typical values, so these get through.",
    puzzle: {
      file: "tickets.js",
      report: "Tickets cost less from age 65, but someone who just turned 65 paid the full price.",
      code: [
        "function ticketPrice(age) {",
        "  if (age < 4) return 0;",
        "  if (age <= 12) return 600;",
        "  if (age > 65) return 800;",
        "  return 1200;",
        "}",
      ],
      bug: 4,
      fixed: "  if (age >= 65) return 800;",
      why: "\"From 65\" includes 65 itself, and `>` leaves it out. Only one age in the world shows the bug.",
      test: "a 65-year-old pays 800",
    },
    signs: [
      "One item is missing, or there is one too many.",
      "Only the first, the last or an empty list goes wrong.",
      "It breaks at a round number, such as 10 or 100.",
    ],
    steps: [
      ["Find the exact value in the report", "\"From 65\", \"up to 10 files\", \"at least 8 people\". That number is your test input."],
      ["Try one below, the value, one above", "Three inputs tell you which side of the line the boundary really falls on."],
      ["Count on your fingers", "For loops and slices, write out the positions for a list of three. Off by one is obvious with three items and invisible with thirty."],
      ["Then try nothing", "Zero items, an empty string, page one of none. Empty is a boundary too."],
    ],
    prevent:
      "Write the test for the boundary first, with the number from the requirement in its name. Halfway values never find these.",
  },
  data: {
    intro:
      "The code is right about what to do and wrong about what it was given. A price is text, a list has one entry, a name has a space in front. Nothing crashes. The answer is just a little off.",
    puzzle: {
      file: "tags.js",
      report: "Typing \"red, blue, red\" saves the tag red twice.",
      code: [
        "function parseTags(text) {",
        '  const tags = text.split(",");',
        "  const unique = new Set(tags);",
        "  return [...unique].sort();",
        "}",
      ],
      bug: 2,
      fixed: '  const tags = text.split(",").map((tag) => tag.trim());',
      why: "Splitting leaves the space in front, so `\"red\"` and `\" red\"` are two different tags. The `Set` does its job on the wrong data.",
      test: "\"red, blue, red\" gives blue and red",
    },
    signs: [
      "Numbers sort as 1, 10, 2, or add up to \"1020\".",
      "It works with your test data and not with real data.",
      "NaN, undefined or [object Object] shows up on the page.",
    ],
    steps: [
      ["Look at the value, not the variable name", "A variable called `price` can hold `\"$9.00\"`. Step to the line and read what is really in it, quotes and all."],
      ["Go back to where it came in", "Forms, files, addresses and other servers all hand you text. Find the line that should have converted it."],
      ["Check the types on both sides", "Before you trust a `<`, a `+` or a `===`, make sure both sides are the same kind of thing."],
      ["Paste in something ugly", "Spaces, accents, an emoji, a field left empty. Real people type all of them."],
    ],
    prevent:
      "Convert and check data once, at the edge, where it arrives. Everything further in can then rely on it.",
  },
  state: {
    intro:
      "Something changed that shouldn't have, or didn't change when it should. The line that fails is rarely the line to blame: the damage was done earlier, somewhere else.",
    puzzle: {
      file: "users.js",
      report: "When one person adds an alert, it shows up for every new user.",
      code: [
        'const DEFAULTS = { theme: "light", alerts: [] };',
        "",
        "function createUser(name) {",
        "  const settings = { ...DEFAULTS };",
        "  settings.name = name;",
        "  return settings;",
        "}",
      ],
      bug: 4,
      fixed: "  const settings = structuredClone(DEFAULTS);",
      why: "The spread copies only the top level. Every user still gets the same `alerts` array, so adding to one adds to all.",
      test: "one person's alert doesn't show up for another",
    },
    signs: [
      "It works the first time and fails the second.",
      "A test passes alone and fails after another one.",
      "Something changes that no code nearby touches.",
    ],
    steps: [
      ["Find the moment it goes bad", "Look for the first step where the value is wrong, not the step where somebody notices."],
      ["Ask who else holds it", "An object or array passed around is shared. Search for every place that keeps it, returns it or puts it in a list."],
      ["Pair up every change", "Each `+=` has a `-=`, each add has a remove, each \"loading\" has a \"done\". Check that the second one runs when things fail as well."],
      ["Run it twice", "Call the same thing two times in a row. If the second answer differs, something was left behind."],
    ],
    prevent:
      "Copy things on the way in and on the way out, all the way down. And change each piece of state in one place only.",
  },
  async: {
    intro:
      "The steps are right and the order isn't. Something carries on before the work it depends on has finished, or two things finish the other way round from usual.",
    puzzle: {
      file: "profile.js",
      report: "Profile pages show someone's posts, but the name above them is blank.",
      code: [
        "async function loadProfile(id) {",
        "  const user = fetchUser(id);",
        "  const posts = await fetchPosts(id);",
        "  return { name: user.name, posts };",
        "}",
      ],
      bug: 2,
      fixed: "  const user = await fetchUser(id);",
      why: "Without `await`, `user` is a promise. A promise has no name, and asking for one gives `undefined` instead of an error.",
      test: "a profile has both a name and posts",
    },
    signs: [
      "It works on your computer and fails on a slow connection.",
      "It works again as soon as you add a `console.log` or a delay.",
      "An error disappears, or a \"saved\" message shows up too early.",
    ],
    steps: [
      ["Mark every await, and every missing one", "Go through the calls one by one. Does it return a promise? Does anyone wait for it?"],
      ["Write down what can happen in between", "At each `await`, other code gets a turn. Anything you read before it may be out of date after it."],
      ["Turn the order around", "Make the first request the slowest. If the old answer overwrites the new one, you have found the race."],
      ["Follow the failure", "Make one call fail and see who catches it. Without `await`, nobody does."],
    ],
    prevent:
      "Test with replies that arrive late and in the wrong order. And check that an answer is still wanted before you use it.",
  },
  time: {
    intro:
      "Money that is a cent out, a bill that skips February, a report on the wrong day. Numbers and dates look simple and come with rules that only show up now and then.",
    puzzle: {
      file: "birthdays.js",
      report: "Birthday cards go out a month late, every time.",
      code: [
        "function birthdayIn(year, birthday) {",
        "  // birthday looks like 1994-03-27",
        '  const [, month, day] = birthday.split("-").map(Number);',
        "  return new Date(year, month, day);",
        "}",
      ],
      bug: 4,
      fixed: "  return new Date(year, month - 1, day);",
      why: "JavaScript counts months from 0, so 3 means April. Days count from 1, which makes it easy to forget.",
      test: "1994-03-27 has its birthday in March",
    },
    signs: [
      "It's out by a cent, an hour, a day or a month.",
      "It only fails at the end of a month or in another country.",
      "The total isn't the sum of its parts.",
    ],
    steps: [
      ["Work one example out by hand", "Do the sum on paper, then step through the code and stop at the first number that differs."],
      ["Name the unit of every number", "Cents or dollars, seconds or milliseconds, percent or fraction. Most wrong factors are a mixed-up unit."],
      ["Ask whose midnight it is", "A date without a time zone means something else on the server than it does for the reader."],
      ["Try the awkward days", "January 31, February 29, the night the clocks change. If it works there, it works."],
    ],
    prevent:
      "Keep money in whole cents and round once, at the end. Keep times in UTC and only turn them into local time to show them.",
  },
  resource: {
    intro:
      "It works, and it keeps getting slower. Something is started and never stopped, or done again and again when once would do. Tests pass, because tests are short.",
    puzzle: {
      file: "product-page.js",
      report: "After looking at twenty products, coming back to the tab loads twenty prices at once.",
      code: [
        "function openProduct(product, page) {",
        "  const refresh = () => page.showPrice(product.id);",
        '  window.addEventListener("focus", refresh);',
        "  const timer = setInterval(refresh, 60_000);",
        "",
        "  return function close() {",
        "    clearInterval(timer);",
        '    window.removeEventListener("focus", () => refresh());',
        "  };",
        "}",
      ],
      bug: 8,
      fixed: '    window.removeEventListener("focus", refresh);',
      why: "The arrow function is a new one that was never added, so nothing is removed. It has to be the same function.",
      test: "closing a product stops its price checks",
    },
    signs: [
      "It gets slower the longer it runs, and a restart fixes it.",
      "One click does the same thing two, three, then four times.",
      "Everything waits once a few things have failed.",
    ],
    steps: [
      ["Do it twenty times", "Open and close the same thing over and over, and watch what grows: memory, listeners, requests."],
      ["Find the other half", "For every open, add, start and acquire, find the close, remove, stop and release."],
      ["Take the way out through the error", "Follow what happens when the middle step throws. The clean-up after it often never runs."],
      ["Count the calls", "Log each time the slow part runs. Once per click and once per item look the same with one item."],
    ],
    prevent:
      "Put the clean-up in finally, right next to the thing it cleans up. And test that closing something really leaves nothing behind.",
  },
  security: {
    intro:
      "The code does what it should for everyone who plays fair. The bug is what it does for someone who doesn't: who changes a number in the address, or types code where a name should go.",
    puzzle: {
      file: "invoices.js",
      report: "If you change the number in the address, you see someone else's invoice.",
      code: [
        "async function showInvoice(request, user) {",
        "  const invoice = await invoices.find(request.params.id);",
        "  if (!invoice) return notFound();",
        "  if (!user) return notFound();",
        "  return page(invoice);",
        "}",
      ],
      bug: 4,
      fixed: "  if (invoice.ownerId !== user?.id) return notFound();",
      why: "It checks that somebody is signed in, but not that the invoice is theirs. Those are two different questions.",
      test: "someone else's invoice isn't found",
    },
    signs: [
      "A check happens in the page, but not on the server.",
      "Something typed by a user ends up in a path, a query or HTML.",
      "An id from outside is used without asking whose it is.",
    ],
    steps: [
      ["Mark everything that comes from outside", "Addresses, forms, headers, file names, messages from other servers. Any of it can be anything."],
      ["Follow it to where it does something", "A query, a file path, a redirect, HTML. That is where it turns into an attack."],
      ["Ask two questions", "Who is this? And are they allowed to do this, to this exact thing? Most holes answer only the first."],
      ["Play the attacker", "Try `../`, a quote, a `<b>`, someone else's id, a second click at the same moment."],
    ],
    prevent:
      "List what is allowed and refuse the rest. And put the check next to the data, so no new page can forget it.",
  },
};
