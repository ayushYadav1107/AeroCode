import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { SKILL_IDS, SKILLS } from "@/features/challenges/skills";
import { GUIDES } from "@/features/guide/guides";

const description = "Eight kinds of bug: how to recognise each one, and how to track it down.";
export const metadata: Metadata = { title: "Field guide", description };

export default function GuideIndex() {
  return (
    <>
      <PageHeader title="Field guide">{description} Each one starts with a small bug to find.</PageHeader>
      <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {SKILL_IDS.map((skill) => (
          <li key={skill} className="group relative border-t-2 border-foreground pt-3">
            <h2 className="text-xl font-bold tracking-tight">
              <Link href={`/guide/${skill}`} className="group-hover:text-brand-ink after:absolute after:inset-0">
                {SKILLS[skill].label}
              </Link>
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">{GUIDES[skill].signs[0]}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
