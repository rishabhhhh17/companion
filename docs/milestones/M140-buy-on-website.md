# M140: buying on the website

Founder, 3 Dec 2026: "people will buy it on the website. The app is connected to the server, so it will be bought through
the website." Branch `m140/buy-on-website` (on `m48/launch`).

## How it works

A buy link on getsquibby.com is a plain link to the account server, `https://api.getsquibby.com/buy?item=pro_monthly`
(also `pro_yearly`, `max_monthly`, `max_yearly`, `report`). The server signs the person in with Google itself, so the
website never holds a sign in token. It then opens the same Dodo checkout the app opens, for the same account.

- Accounts are keyed by Google's `sub` (`google:<sub>`). Google gives one person the same `sub` for every OAuth client in
  one project, so a sign in on the website and one in the app reach the same account.
- `GET /buy` (`usage-proxy/src/buy-routes.ts`):
  - Checks the item and the payment switches.
  - Sends the browser to Google with a state value, a PKCE challenge and a server nonce (`makeNonce`).
  - The state, the verifier, the nonce and the item ride in a signed, HttpOnly, Secure, SameSite=Lax cookie
    (`__Host-sq_buy`, 10 minutes). Writes nothing.
- `GET /buy/google`:
  - The state must match the cookie, and the code is traded for an ID token with the web client's secret and the
    verifier.
  - The ID token must name the web client as its audience, carry a verified email, and carry the nonce of this trip,
    which the server signed and never used before.
  - The sign in steps are the app's own (`signInWithGoogle` in `account-routes.ts`, shared with `/v1/signin/google`), so
    the account is made if it is new and keeps its email.
  - The sign in token made there is stopped at once.
  - The purchase is the app's own code (`createBillingRoutes(...).purchase`, the same `startPurchase` as
    `/v1/checkout`): the launch or regular price, Pro to Max as a plan change, "you already have Pro", and the report
    included on Pro.
  - It ends at Dodo's checkout, or on a small page saying what happened. Every such page says nothing was charged.
- `GET /v1/prices` now also says `payments`. It is true only with `PAYMENTS_ON` on and `PAYMENT_PROVIDER` set to dodo.
- After paying, `/paid/done` says: "Open Squibby and sign in with the same Google account."
- The app keeps its own buy buttons. Both paths share one piece of code.

## Settings

`GOOGLE_WEB_CLIENT_ID` and `GOOGLE_WEB_CLIENT_SECRET` are the website's own Google client: a **Web application** OAuth
client in the same Google Cloud project as the app's, with the redirect address `https://api.getsquibby.com/buy/google`.

Both are optional. Without them, `/buy` says buying on the website is not set up yet, and nothing else changes. The
deploy script does not require them.

## Website (site-src-r78)

- **pricing.html:** buy links on the Pro, Max and go live tickets, hidden until `/v1/prices` says `payments: true`.
  While they show, the "payments are not open yet" line says how buying works.
- **assets/r69-pricing.js:**
  - Reads `/v1/prices`.
  - Once `launchPrice` is false it shows $25 and $240 and drops the launch line, so the 500th seat no longer needs a
    hand edit.
- **assets/r71-pricing.css:** a ticket dimmed by the "who are you" picker comes back to full strength under the pointer or
  keyboard focus, so its buy links never look switched off.
- **_headers:** `connect-src` allows `https://api.getsquibby.com`. No Google script on the site.

## Tests

`usage-proxy/test/m140-buy-on-website.test.ts`, 17 tests (on the memory store and the Durable Object store):
- The trip to Google.
- The pages for an unknown item, payments off, and buying not set up.
- A new person signed in and sent to Dodo with signed metadata, and no token kept.
- The same account after the website purchase.
- Pro bought again is refused.
- Pro to Max.
- Refusals for: no cookie, another state, an old cookie, another key's cookie, a cancelled sign in, another client's
  token, an unverified email, another nonce, the same trip used twice, and Google refusing the code.
- The whole server.

Each safety check was removed once on purpose (the trip nonce, the state, the token stop, the verifier), and tests failed
each time.

## Still to do

1. The founder makes the web client (about 3 minutes in Google Cloud).
2. A test window like M138's: buy Pro **on the website** with Dodo's 4242 test card, open the app, and see Pro.
