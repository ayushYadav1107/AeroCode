"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Monkey } from "@/components/monkey";
import { Button } from "@/components/ui/button";
import { PuzzleCard, type Puzzle } from "./puzzle-card";

const PUZZLES: Puzzle[] = [
  {
    file: "pages.js",
    report: "The last page of search results is always missing.",
    code: [
      "function pageNumbers(total, perPage) {",
      "  const count = Math.ceil(total / perPage);",
      "  const pages = [];",
      "  for (let n = 1; n < count; n++) {",
      "    pages.push(n);",
      "  }",
      "  return pages;",
      "}",
    ],
    bug: 4,
    fixed: "  for (let n = 1; n <= count; n++) {",
    why: "The loop stops one short. Pages count from 1, so the last one is `count` itself.",
    test: "30 results, 10 per page: shows pages 1, 2, 3",
  },
  {
    file: "volume.js",
    report: "Muting a video doesn't stick. Reopen it and the sound is back at 50.",
    code: [
      "function loadVolume(saved) {",
      "  const volume = saved.volume || 50;",
      "  const clamped = Math.min(volume, 100);",
      "  return Math.round(clamped);",
      "}",
    ],
    bug: 2,
    fixed: "  const volume = saved.volume ?? 50;",
    why: "`0` counts as false, so `||` swaps a real 0 for 50. `??` only steps in when nothing was saved.",
    test: "a saved volume of 0 stays 0",
  },
  {
    file: "invite.js",
    report: "People say \"invite sent\" appears even when our mail server is down.",
    code: [
      "async function invite(email) {",
      "  try {",
      "    sendMail(email, TEMPLATE);",
      '    return "Invite sent";',
      "  } catch {",
      '    return "Could not send";',
      "  }",
      "}",
    ],
    bug: 3,
    fixed: "    await sendMail(email, TEMPLATE);",
    why: "Without `await`, the function moves on before the mail fails, so `catch` never sees the error.",
    test: 'a failed send shows "Could not send"',
  },
];

/** A taste of the real thing that needs no account: find the bad line. */
export function SpotTheBug({ isSignedIn }: { isSignedIn: boolean }) {
  const [round, setRound] = useState(0);
  const [firstGuesses, setFirstGuesses] = useState(0);

  return (
    <div className="relative">
      <Monkey width={170} className="aero-peek absolute -top-[92px] right-6 sm:right-10" />
      <PuzzleCard
        key={round}
        puzzle={PUZZLES[round]}
        label={`Bug report ${round + 1} of ${PUZZLES.length}`}
        className="shadow-xl shadow-black/5"
        onFound={(isFirstGuess) => isFirstGuess && setFirstGuesses(firstGuesses + 1)}
      >
        {round < PUZZLES.length - 1 ? (
          <Button variant="outline" size="lg" className="mt-3 px-4" onClick={() => setRound(round + 1)}>
            Next bug
            <ArrowRight />
          </Button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="brand" size="lg" className="px-4" asChild>
              <Link href="/challenges">
                {isSignedIn ? "Try a full challenge" : "Sign in for a full challenge"}
                <ArrowRight />
              </Link>
            </Button>
            <p className="text-sm text-muted-foreground">
              {firstGuesses} of {PUZZLES.length} on the first guess
            </p>
          </div>
        )}
      </PuzzleCard>
    </div>
  );
}
