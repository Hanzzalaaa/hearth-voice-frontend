"use client";
import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type SetStateAction,
  type ReactNode,
} from "react";
import type { Entry } from "./session";

// Keep the last call available across same-tab navigation, never in browser storage.
const CallEvents = createContext<
  [Entry[], Dispatch<SetStateAction<Entry[]>>] | null
>(null);

export function CallEventsProvider({ children }: { children: ReactNode }) {
  const events = useState<Entry[]>([]);
  return <CallEvents.Provider value={events}>{children}</CallEvents.Provider>;
}

export function useCallEvents() {
  const events = useContext(CallEvents);
  if (!events) throw new Error("CallEventsProvider is missing");
  return events;
}
