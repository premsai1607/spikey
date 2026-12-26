"use client";

import { Button } from "@/components/ui";

export function PrintButton() {
  return <Button icon="download" onClick={() => window.print()}>Download PDF</Button>;
}
