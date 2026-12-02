// The only place the web pages talk to the app. The pages never see keys, tokens or other
// apps' text; they call named commands and listen to named events (technical doc section 2).
type Invoke = (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
type Listen = (event: string, cb: (e: { payload: unknown }) => void) => Promise<() => void>;
// Outside a window (the page tests) there is no app: commands answer nothing and no event comes.
const T = typeof window === "undefined" ? undefined : (window as unknown as { __TAURI__?: { core: { invoke: Invoke }; event: { listen: Listen } } }).__TAURI__;

export const invoke: Invoke = (cmd, args) => (T ? T.core.invoke(cmd, args) : Promise.resolve(undefined));
export const listen: Listen = (event, cb) => (T ? T.event.listen(event, cb) : Promise.resolve(() => {}));
// The pages' state (main.rs tick). M55: it no longer names the app in front; only Home hears of it, as a kind (front-kind).
export type AppState = { clicks: number; card_key: boolean };

// The plan (M138): the shell's plan commands (shell_plan.rs, account.rs), the plan from the Squibby account. Every one but
// status works only from Home; each refuses with a short reason word (plan.ts planProblem says it). Checkout and Manage
// plan open Dodo's own pages in the person's own browser.
export const proCommands = {
  status: () => invoke("plan_status"),
  openCheckout: (item: "pro_monthly" | "pro_yearly" | "max_monthly" | "max_yearly" | "report") => invoke("plan_open_checkout", { item }),
  reportStatus: () => invoke("report_status"),
  openPortal: () => invoke("plan_open_portal"),
};
