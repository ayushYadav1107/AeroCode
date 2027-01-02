"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Bug, Code2, Search, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { startPractice } from "@/features/challenges/actions";
import { SKILL_IDS, SKILLS, type Skill } from "@/features/challenges/skills";
import { TRAINING } from "./app-sidebar";

interface CommandMenuProps {
  challenges: { slug: string; title: string; skill: Skill }[];
  playgrounds: { id: string; title: string }[];
}

/** Ctrl+K: jump to any page, challenge, guide or playground. */
export function CommandMenu({ challenges, playgrounds }: CommandMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const go = (href: string) => {
    setIsOpen(false);
    router.push(href);
  };

  return (
    <>
      <Button
        variant="outline"
        className="text-muted-foreground max-sm:size-9 max-sm:px-0 sm:w-56 sm:justify-start"
        aria-label="Search"
        onClick={() => setIsOpen(true)}
      >
        <Search />
        <span className="hidden sm:inline">Search</span>
        <kbd className="ml-auto hidden font-sans text-xs sm:inline">Ctrl K</kbd>
      </Button>

      <CommandDialog open={isOpen} onOpenChange={setIsOpen} title="Search" description="Jump to a page or a challenge">
        <Command>
          <CommandInput placeholder="Find a challenge, guide or page" />
          <CommandList>
            <CommandEmpty>Nothing with that name.</CommandEmpty>
            <CommandGroup heading="Go to">
              {TRAINING.map(([href, label, Icon]) => (
                <CommandItem key={href} onSelect={() => go(href)}>
                  <Icon />
                  {label}
                </CommandItem>
              ))}
              <CommandItem
                onSelect={() => {
                  setIsOpen(false);
                  startTransition(() => startPractice());
                }}
              >
                <Shuffle />
                Give me a random bug
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Challenges">
              {challenges.map(({ slug, title, skill }) => (
                <CommandItem key={slug} keywords={[SKILLS[skill].label]} onSelect={() => go(`/challenges/${slug}`)}>
                  <Bug />
                  {title}
                  <CommandShortcut className="tracking-normal">{SKILLS[skill].label}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Field guide">
              {SKILL_IDS.map((skill) => (
                <CommandItem key={skill} value={`guide ${SKILLS[skill].label}`} onSelect={() => go(`/guide/${skill}`)}>
                  <BookOpen />
                  {SKILLS[skill].label}
                </CommandItem>
              ))}
            </CommandGroup>
            {playgrounds.length > 0 && (
              <CommandGroup heading="Playgrounds">
                {playgrounds.map(({ id, title }) => (
                  <CommandItem key={id} value={`${title} ${id}`} onSelect={() => go(`/playground/${id}`)}>
                    <Code2 />
                    {title}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
