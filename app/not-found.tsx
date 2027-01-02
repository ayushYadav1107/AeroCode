import type { Metadata } from "next";
import Link from "next/link";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <MessagePage title="There's nothing here">
      <p className="mt-3 max-w-md text-pretty text-muted-foreground">
        The address may be wrong, or whoever made this page has deleted it. It&apos;s not one of our bugs, as far as we
        know.
      </p>
      <Button variant="brand" size="lg" className="mt-6 px-4" asChild>
        <Link href="/challenges">See the challenges</Link>
      </Button>
    </MessagePage>
  );
}
