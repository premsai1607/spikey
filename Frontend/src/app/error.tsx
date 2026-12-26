"use client";

import { Button } from "@/components/ui";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto flex min-h-[60vh] max-w-sm flex-col items-center justify-center gap-4 p-5 text-center">
      <h1 className="text-xl font-bold">We could not load this page</h1>
      <p className="text-sm text-soft">The server did not respond. Please try again in a moment.</p>
      <Button onClick={() => retry()} icon="refresh">Try again</Button>
    </div>
  );
}
