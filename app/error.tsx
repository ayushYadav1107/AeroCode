"use client";

import { useEffect } from "react";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage title="This one is our bug">
      <p className="mt-3 max-w-md text-pretty text-muted-foreground">
        Something went wrong on our side. Your saved work is safe. Trying again often helps.
        {error.digest && ` If it keeps happening, the error code is ${error.digest}.`}
      </p>
      <Button variant="brand" size="lg" className="mt-6 px-4" onClick={reset}>
        Try again
      </Button>
    </MessagePage>
  );
}
