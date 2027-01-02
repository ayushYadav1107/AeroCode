"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAccount, hideProfile, publishProfile } from "./actions";

interface PublicProfileFormProps {
  current?: string;
  suggestion: string;
  /** Where this site lives, for the code that goes in a README. */
  site: string;
}

export function PublicProfileForm({ current, suggestion, site }: PublicProfileFormProps) {
  const [name, setName] = useState(current ?? suggestion);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const publish = () =>
    startTransition(async () => {
      const result = await publishProfile(name);
      if ("error" in result) return setError(result.error);
      setError(null);
      setName(result.name);
      toast.success("Your profile is public");
    });

  const hide = () =>
    startTransition(async () => {
      await hideProfile();
      toast.success("Your profile is private again");
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        publish();
      }}
    >
      <Label htmlFor="profile-name">Address</Label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">/u/</span>
        <Input
          id="profile-name"
          className="w-56"
          value={name}
          maxLength={30}
          aria-invalid={error !== null}
          aria-describedby="profile-error"
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" variant={current ? "outline" : "brand"} disabled={isPending || name === current}>
          {isPending && <Loader2 className="animate-spin" />}
          {current ? "Change" : "Make public"}
        </Button>
        {current && (
          <>
            <Button variant="outline" asChild>
              <Link href={`/u/${current}`}>View</Link>
            </Button>
            <Button type="button" variant="ghost" disabled={isPending} onClick={hide}>
              Make private
            </Button>
          </>
        )}
      </div>
      <p id="profile-error" role="alert" className="mt-2 text-sm text-destructive empty:hidden">
        {error}
      </p>
      {current && <Badge profile={`${site}/u/${current}`} />}
    </form>
  );
}

function Badge({ profile }: { profile: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`[![AeroCode](${profile}/badge.svg)](${profile})`);
      toast.success("Copied. Paste it into your README");
    } catch {
      toast.error("Could not copy the badge");
    }
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- an SVG that is already as small as it gets */}
      <img src={`${profile}/badge.svg`} alt="Your AeroCode badge" height={20} />
      <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
        <Copy />
        Copy for your GitHub README
      </Button>
    </div>
  );
}

export function DeleteAccount() {
  const [typed, setTyped] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <AlertDialog onOpenChange={() => setTyped("")}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Delete account</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes your playgrounds, progress, shared challenges and public profile for good. Nobody can bring
            them back. Type <strong>delete</strong> to confirm.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input aria-label="Type delete to confirm" value={typed} onChange={(event) => setTyped(event.target.value)} />
        <AlertDialogFooter>
          <AlertDialogCancel>Keep my account</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={typed.trim().toLowerCase() !== "delete" || isPending}
            onClick={() => startTransition(() => deleteAccount())}
          >
            {isPending && <Loader2 className="animate-spin" />}
            Delete everything
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
