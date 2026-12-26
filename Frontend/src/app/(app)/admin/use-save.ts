"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorText } from "@/lib/send";

/** Runs a change, keeps its busy and error state, and refreshes the page afterwards. */
export function useSave() {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; saved: boolean; error: string }>({ busy: false, saved: false, error: "" });
  const save = async (work: () => Promise<unknown>) => {
    setState({ busy: true, saved: false, error: "" });
    try {
      await work();
      setState({ busy: false, saved: true, error: "" });
      router.refresh();
      return true;
    } catch (err) {
      setState({ busy: false, saved: false, error: errorText(err) });
      return false;
    }
  };
  return { ...state, save, changed: () => setState((s) => (s.saved ? { ...s, saved: false } : s)) };
}
