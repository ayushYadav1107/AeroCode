"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startPractice } from "../actions";
import type { Skill } from "../skills";

interface PracticeButtonProps extends Pick<React.ComponentProps<typeof Button>, "variant" | "size" | "className"> {
  skill?: Skill;
  children: React.ReactNode;
}

export function PracticeButton({ skill, children, ...props }: PracticeButtonProps) {
  const [isPending, startTransition] = useTransition();
  return (
    <Button {...props} disabled={isPending} onClick={() => startTransition(() => startPractice(skill))}>
      {isPending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );
}
