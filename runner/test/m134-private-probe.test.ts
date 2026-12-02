// M134 (found by the SaaS stress test, 2 Dec 2026): an admin page whose sign in guard was removed was rated safe, because
// the probe took the header's "Sign in" link (shown to every signed out visitor of nearly every app) as a sign in wall.
// Only the page's own content counts now; the header, navigation and footer do not. A real wall still counts.
import { afterEach, expect, test } from "bun:test";
import { browserInstalled, openWithoutSignIn } from "../src/proof/browser.ts";

const stops: (() => void)[] = [];
afterEach(() => { while (stops.length) stops.pop()!(); });
const serve = (pages: Record<string, string>) => {
  const s = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: (r) => { const p = new URL(r.url).pathname; return pages[p] ? new Response(pages[p], { headers: { "content-type": "text/html" } }) : new Response("not found", { status: 404 }); } });
  stops.push(() => s.stop(true)); return `http://127.0.0.1:${s.port}/`;
};
const HEADER = "<header><nav><a href='/'>Launchpad</a> <a href='/login'>Sign in</a> <a href='/signup'>Sign up</a></nav></header>";

test.skipIf(!browserInstalled())("a private page open to anyone is open, even with Sign in in the header", async () => {
  const url = serve({
    "/admin": `<!doctype html>${HEADER}<main><h1>Users</h1><table><tr><td>a@x.com</td><td>pro</td></tr></table></main>`,
    "/settings": `<!doctype html>${HEADER}<main><h1>Sign in</h1><form><input name="email"><input type="password" name="password"></form></main>`,
    "/dashboard": `<!doctype html>${HEADER}<main><p>Please sign in to see your projects.</p></main>`,
    "/billing": `<!doctype html><header><a href='/login'>Log in</a></header><main><h2>Your plan: Pro</h2></main><footer>Log in to manage billing</footer>`,
  });
  expect((await openWithoutSignIn(url, ["/admin", "/settings", "/dashboard", "/billing"], { timeoutMs: 15_000 })).sort()).toEqual(["/admin", "/billing"]);
}, 90_000);

// The review notices a change to an app's own sign in guard (the stress test's admin page: getCurrentUser, redirect to /login,
// a role check), so a removed guard is at least worth a careful look, before any browser runs.
import { touchesOf } from "../src/review/rate.ts";
test("a removed or changed guard line touches sign in", () => {
  const t = (removed: string[]) => touchesOf([{ file: "app/admin/page.tsx", kind: "modified" }], [{ file: "app/admin/page.tsx", added: [], removed }]);
  expect(t(["  if (!user || user.role !== 'admin') redirect('/login');"])).toContain("sign_in");
  expect(t(["  const user = await getCurrentUser();"])).toContain("sign_in");
  expect(t(["  if (!session) redirect(\"/sign-in\");"])).toContain("sign_in");
  expect(t(["  if (!isAdmin(user)) notFound();"])).toContain("sign_in");
  expect(t(["  const total = price * qty;"])).not.toContain("sign_in");
});
