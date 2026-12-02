// M139 speed pass: the browser library (playwright-core) is loaded the first time something opens a browser, never when the
// engine starts. Measured on this Mac (3 Dec 2026): loading it costs about 75 MB of memory, kept for as long as the engine
// runs, while most of the day no browser check is running. Once loaded it stays loaded (one import, shared).
let loading: Promise<typeof import("playwright-core")> | null = null;
/** Playwright's chromium, loaded on first use. A failed load is tried again on the next call. */
export async function chromium(): Promise<typeof import("playwright-core").chromium> {
  loading ??= import("playwright-core").catch((e) => { loading = null; throw e; });
  return (await loading).chromium;
}
