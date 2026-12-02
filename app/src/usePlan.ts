// The plan, as Home and Settings read it (M138: the Squibby account's plan). One store for the window: the shell's
// plan_status once, then its plan-status event each time the shell has asked the account server. No timer and no network
// here: only the shell asks the server.
import { useEffect, useState } from "react";
import { listen, proCommands } from "./tauri.ts";
import { OFF, statusFrom, type PlanStatus } from "./plan.ts";

let now: PlanStatus = OFF;
let started = false;
const subs = new Set<(s: PlanStatus) => void>();

/** Keeps a status the shell sent (an answer to a plan command, or the event) and tells every part of the window. */
export function notePlan(v: unknown): PlanStatus {
  now = statusFrom(v);
  for (const f of subs) f(now);
  return now;
}
export const planNow = (): PlanStatus => now;

function start(): void {
  if (started) return;
  started = true;
  void proCommands.status().then((v) => { if (v !== undefined) notePlan(v); }).catch(() => {});
  void listen("plan-status", (e) => notePlan(e.payload));
}

/** The plan now, drawn again whenever it changes. */
export function usePlan(): PlanStatus {
  const [s, set] = useState<PlanStatus>(now);
  useEffect(() => { start(); subs.add(set); set(now); return () => { subs.delete(set); }; }, []);
  return s;
}
