//! M138 (T31, M116 step 8): the plan comes from the person's Squibby account, never from a key on this Mac.
//!
//! The shell asks Squibby's account server `GET /v1/me` with the sign in token from the Keychain, and turns the answer into
//! the plan for new tasks (plan.state, for the engine) and the Plan card's status (plan-status, for the pages). Buying opens
//! the server's own Dodo checkout in the person's browser (`POST /v1/checkout`), Manage plan opens Dodo's portal
//! (`POST /v1/portal`), and a go live report is paid for by the plan or a credit (`POST /v1/report/use`).
//!
//! Rules it keeps: the token goes to curl on its standard input (a config read with `-K -`), never on a command line, never
//! logged; only Squibby's https server is asked; only https addresses on Dodo's own hosts are opened, and only in the
//! person's browser (rule 2: no login or payment form inside the app). Offline, the last plan the server said is kept for a
//! day, then this Mac reads as Free: being offline never unlocks anything new.

use serde_json::{json, Value};

/// The three plans (founder, 3 Dec 2026). Anything the server says that is not one of them reads as Free.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Tier { Free, Pro, Max }
impl Tier {
    pub fn word(self) -> &'static str { match self { Tier::Free => "free", Tier::Pro => "pro", Tier::Max => "max" } }
    pub fn from_word(s: &str) -> Tier { match s { "pro" => Tier::Pro, "max" => Tier::Max, _ => Tier::Free } }
    pub fn paid(self) -> bool { self != Tier::Free }
}

/// The statuses the server answers (account-routes.ts planNow). Anything else reads as the plain one for the tier.
const STATUSES: &[&str] = &["free", "active", "past_due", "cancelling", "on_hold"];

/// What `/v1/me` said, kept only as far as the Plan card and the engine need it. Never the email, never a token.
#[derive(Clone, Debug, PartialEq)]
pub struct Me {
    pub tier: Tier,
    pub status: &'static str,
    /// Past due or cancelling: the end of the paid plan (ISO, as the server wrote it).
    pub until: Option<String>,
    pub renews_on: Option<String>,
    pub payments_on: bool,
    /// Shares of the day's and the month's allowance used, 0 to 1.
    pub use_today: f64,
    pub use_month: f64,
    pub month_resets_at: Option<String>,
    /// M139: Pro's launch price is still on (the server's count of launch seats is under its limit).
    pub launch_price: bool,
}

#[derive(Clone, Debug, PartialEq)]
pub enum MeRead {
    Ok(Me),
    /// 401: the token is gone or no longer works. The person signs in again; this Mac is Free.
    SignedOut,
    /// 403: the account is paused. The server's words.
    Paused(String),
    /// No answer, or an answer that cannot be read: keep the last plan a while (see `tier_now`).
    Unreachable,
}

fn iso_or_none(v: &Value) -> Option<String> {
    v.as_str().filter(|s| s.len() <= 40 && s.chars().all(|c| c.is_ascii_alphanumeric() || "-:.TZ+".contains(c))).map(str::to_string)
}
fn share(v: &Value) -> f64 { v.as_f64().filter(|f| f.is_finite()).map(|f| f.clamp(0.0, 1.0)).unwrap_or(0.0) }

/// Reads `/v1/me`'s answer. Anything odd is Unreachable (never a paid plan by mistake).
pub fn read_me(answer: Option<(u16, String)>) -> MeRead {
    let Some((code, body)) = answer else { return MeRead::Unreachable };
    let v: Value = serde_json::from_str(&body).unwrap_or(Value::Null);
    match code {
        200 => {
            let Some(plan) = v.get("plan").and_then(Value::as_str) else { return MeRead::Unreachable };
            let tier = Tier::from_word(plan);
            let said = v.get("status").and_then(Value::as_str).unwrap_or("");
            let status = STATUSES.iter().copied().find(|s| *s == said).unwrap_or(if tier.paid() { "active" } else { "free" });
            let u = v.get("use").cloned().unwrap_or(Value::Null);
            MeRead::Ok(Me {
                tier, status,
                until: iso_or_none(&v["until"]), renews_on: iso_or_none(&v["renewsOn"]),
                payments_on: v.pointer("/switches/payments").and_then(Value::as_bool) == Some(true),
                use_today: share(&u["today"]), use_month: share(&u["month"]), month_resets_at: iso_or_none(&u["monthResetsAt"]),
                launch_price: v.get("launchPrice").and_then(Value::as_bool) == Some(true),
            })
        }
        401 => MeRead::SignedOut,
        403 => {
            let said = v.pointer("/error/message").and_then(Value::as_str).unwrap_or("").chars().take(300).collect::<String>();
            MeRead::Paused(if said.is_empty() { concat!("Your ", crate::product!(), " account is paused.").to_string() } else { said })
        }
        _ => MeRead::Unreachable,
    }
}

/// The last answer the server gave, and when (seconds).
#[derive(Clone, Debug, PartialEq)]
pub struct Known { pub me: Me, pub at: u64 }

/// How long a plan the server said is kept while it cannot be reached.
pub const OFFLINE_KEEP_SECS: u64 = 24 * 3600;

/// Where this Mac stands now.
#[derive(Clone, Debug, PartialEq)]
pub enum Standing {
    /// Not signed in to Squibby (no token in the Keychain).
    SignedOut,
    /// The server answered (or answered within a day, while it cannot be reached now: `offline`).
    Known { me: Me, offline: bool },
    /// Signed in, but the server has not answered for more than a day, or never: Free, payments not shown.
    Unknown,
    Paused(String),
}

/// What to believe now, from the last read and the last good answer.
pub fn standing(signed_in: bool, last: &MeRead, known: Option<&Known>, now: u64) -> Standing {
    if !signed_in { return Standing::SignedOut; }
    match last {
        MeRead::Ok(me) => Standing::Known { me: me.clone(), offline: false },
        MeRead::SignedOut => Standing::SignedOut,
        MeRead::Paused(w) => Standing::Paused(w.clone()),
        MeRead::Unreachable => match known {
            Some(k) if now.saturating_sub(k.at) <= OFFLINE_KEEP_SECS => Standing::Known { me: k.me.clone(), offline: true },
            _ => Standing::Unknown,
        },
    }
}

/// The plan for new tasks, and whether payments are on (for plan.state). Only a known paid plan is paid.
pub fn tier_now(s: &Standing) -> (Tier, bool) {
    match s { Standing::Known { me, .. } => (me.tier, me.payments_on), _ => (Tier::Free, false) }
}

/// The checkout items the server sells (dodo.ts CHECKOUT_ITEMS).
pub const ITEMS: &[&str] = &["pro_monthly", "pro_yearly", "max_monthly", "max_yearly", "report"];
pub fn item(word: &str) -> Option<&'static str> { ITEMS.iter().copied().find(|i| *i == word) }

/// What a person on `tier` may buy now: Free any plan or the report; Pro only Max (a plan change); Max nothing.
pub fn can_buy(tier: Tier, item: &str) -> bool {
    match tier {
        Tier::Free => ITEMS.contains(&item),
        Tier::Pro => item == "max_monthly" || item == "max_yearly",
        Tier::Max => false,
    }
}

/// The Plan card's status (the plan-status event and `plan_status`).
pub fn status_json(s: &Standing) -> Value {
    let checkout = |tier: Tier, on: bool| json!({
        "proMonthly": on && can_buy(tier, "pro_monthly"), "proYearly": on && can_buy(tier, "pro_yearly"),
        "maxMonthly": on && can_buy(tier, "max_monthly"), "maxYearly": on && can_buy(tier, "max_yearly"),
        "report": on && can_buy(tier, "report"),
    });
    match s {
        Standing::SignedOut => json!({ "signedIn": false, "paymentsOn": false, "plan": "free", "state": "signedOut", "checkout": checkout(Tier::Free, false), "portal": false }),
        Standing::Unknown => json!({ "signedIn": true, "paymentsOn": false, "plan": "free", "state": "unknown", "checkout": checkout(Tier::Free, false), "portal": false }),
        Standing::Paused(w) => json!({ "signedIn": true, "paymentsOn": false, "plan": "free", "state": "paused", "words": w, "checkout": checkout(Tier::Free, false), "portal": false }),
        Standing::Known { me, offline } => {
            let on = me.payments_on && !offline;
            json!({
                "signedIn": true, "paymentsOn": me.payments_on, "offline": offline,
                "plan": me.tier.word(), "state": if me.payments_on { me.status } else { "off" },
                "until": me.until, "renewsOn": me.renews_on,
                "use": { "today": me.use_today, "month": me.use_month, "monthResetsAt": me.month_resets_at },
                "checkout": checkout(me.tier, on), "portal": on && me.tier.paid(), "launchPrice": me.launch_price,
            })
        }
    }
}

/// Whether an address from the server may be opened: https, on Dodo's own hosts only (checkout and customer portal, test and
/// live), with no user, no port, nothing odd. The server made it, but the app checks again before the browser sees it.
pub fn payable_url(url: &str) -> bool {
    let Some(host) = crate::net::https_host(url) else { return false };
    host == "dodopayments.com" || host.ends_with(".dodopayments.com")
}

/// What a checkout or the portal answered: a page to open in the browser, or (Pro to Max) a plan change Dodo is making on the
/// card on file, with nothing to open.
#[derive(Clone, Debug, PartialEq)]
pub enum Pay { Open(String), Changed }
/// The answer to `/v1/checkout` or `/v1/portal`, or a short reason word for the page.
pub fn read_pay_answer(answer: Option<(u16, String)>) -> Result<Pay, &'static str> {
    let Some((code, body)) = answer else { return Err("unreachable") };
    let v: Value = serde_json::from_str(&body).unwrap_or(Value::Null);
    match code {
        200 if v.get("changed").and_then(Value::as_bool) == Some(true) => Ok(Pay::Changed),
        200 => v.get("url").and_then(Value::as_str).filter(|u| payable_url(u)).map(|u| Pay::Open(u.to_string())).ok_or("badAnswer"),
        401 => Err("signIn"),
        402 | 403 => Err("refused"),
        404 => Err("noBilling"),
        409 => Err("alreadyHas"),
        503 => Err("notReady"),
        // M141: Dodo took longer than the server waits for a plan change, which may still go through; 502 is Dodo saying no.
        504 => Err("slow"),
        502 => Err("failed"),
        _ => Err("unreachable"),
    }
}

/// The answer to `/v1/report/use`: paid by the plan or a credit, or the report must be bought ($29).
#[derive(Clone, Debug, PartialEq)]
pub enum ReportUse { ByPlan, ByCredit, MustBuy, SignIn, Unreachable }
pub fn read_report_use(answer: Option<(u16, String)>) -> ReportUse {
    let Some((code, body)) = answer else { return ReportUse::Unreachable };
    let v: Value = serde_json::from_str(&body).unwrap_or(Value::Null);
    match code {
        200 if v.get("ok").and_then(Value::as_bool) == Some(true) => if v.get("paidBy").and_then(Value::as_str) == Some("credit") { ReportUse::ByCredit } else { ReportUse::ByPlan },
        402 => ReportUse::MustBuy,
        401 => ReportUse::SignIn,
        _ => ReportUse::Unreachable,
    }
}

// ---------- the network ----------

/// A string for curl's config file, quoted: backslashes and quotes escaped, no line breaks (refused).
fn quoted(s: &str) -> Option<String> {
    if s.chars().any(|c| c == '\n' || c == '\r' || c == '\0') { return None; }
    Some(format!("\"{}\"", s.replace('\\', "\\\\").replace('"', "\\\"")))
}
/// curl's config, read from its standard input: the address, the token as a header, the body. Nothing on the command line.
pub fn curl_config(url: &str, token: &str, body: Option<&str>) -> Option<String> {
    crate::net::https_host(url)?;
    if token.is_empty() || token.len() > 512 || !token.chars().all(|c| c.is_ascii_graphic()) { return None; }
    let mut c = format!("url = {}\nheader = {}\nheader = \"Accept: application/json\"\n", quoted(url)?, quoted(&format!("Authorization: Bearer {token}"))?);
    if let Some(b) = body { c.push_str(&format!("header = \"Content-Type: application/json\"\nrequest = \"POST\"\ndata-binary = {}\n", quoted(b)?)); }
    Some(c)
}
/// The fixed arguments: no settings file of the person's (-q), https only, 20 seconds, the config from standard input.
pub const CURL_ARGS: &[&str] = &["-q", "-sS", "--proto", "=https", "--max-time", "20", "-w", "\n%{http_code}", "-K", "-"];

/// Asks Squibby's server (`path` under runner::ACCOUNT_SERVER) with the token. `program` is curl (tests give a stand in).
pub fn call_with(program: &str, path: &str, token: &str, body: Option<&str>) -> Option<(u16, String)> {
    use std::io::Write;
    let config = curl_config(&format!("{}{}", crate::runner::ACCOUNT_SERVER, path), token, body)?;
    let mut child = std::process::Command::new(program).args(CURL_ARGS).env_clear().env("PATH", "/usr/bin:/bin")
        .stdin(std::process::Stdio::piped()).stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::null()).spawn().ok()?;
    child.stdin.take()?.write_all(config.as_bytes()).ok()?;
    let out = child.wait_with_output().ok()?;
    crate::net::read_curl(&String::from_utf8_lossy(&out.stdout))
}
pub fn call(path: &str, token: &str, body: Option<&str>) -> Option<(u16, String)> { call_with("/usr/bin/curl", path, token, body) }

/// The report's use id for a project: the same project spends one credit however often its report is saved. A one way
/// fingerprint of the folder's path (32 hex characters), so the path itself never leaves this Mac.
pub fn report_use_id(project: &str) -> String {
    use sha2::{Digest, Sha256};
    Sha256::digest(format!("squibby-report:{project}").as_bytes()).iter().take(16).map(|b| format!("{b:02x}")).collect()
}

pub const ME_PATH: &str = "/v1/me";
pub const CHECKOUT_PATH: &str = "/v1/checkout";
pub const PORTAL_PATH: &str = "/v1/portal";
pub const REPORT_USE_PATH: &str = "/v1/report/use";

#[cfg(test)]
mod tests {
    use super::*;

    fn me_json(plan: &str, status: &str, payments: bool) -> String {
        json!({ "plan": plan, "status": status, "until": null, "renewsOn": "2027-01-03T00:00:00.000Z", "email": "a@b.c",
            "use": { "today": 0.25, "month": 1.7, "todayResetsAt": "2026-12-04T00:00:00.000Z", "monthResetsAt": "2027-01-01T00:00:00.000Z" },
            "switches": { "payments": payments, "fixing": true } }).to_string()
    }

    #[test]
    fn the_plan_is_what_the_server_says_and_anything_odd_is_never_paid() {
        let MeRead::Ok(m) = read_me(Some((200, me_json("max", "active", true)))) else { panic!() };
        assert_eq!((m.tier, m.status, m.payments_on), (Tier::Max, "active", true));
        assert_eq!((m.use_today, m.use_month), (0.25, 1.0), "shares are kept between 0 and 1");
        assert_eq!(m.renews_on.as_deref(), Some("2027-01-03T00:00:00.000Z"));
        let MeRead::Ok(m) = read_me(Some((200, me_json("platinum", "weird", true)))) else { panic!() };
        assert_eq!((m.tier, m.status), (Tier::Free, "free"), "an unknown plan is Free, an unknown status the plain one");
        assert_eq!(read_me(Some((200, "{}".into()))), MeRead::Unreachable, "no plan in the answer is no answer");
        assert_eq!(read_me(Some((200, "not json".into()))), MeRead::Unreachable);
        assert_eq!(read_me(None), MeRead::Unreachable);
        assert_eq!(read_me(Some((500, "".into()))), MeRead::Unreachable);
        assert_eq!(read_me(Some((401, "".into()))), MeRead::SignedOut);
        assert!(matches!(read_me(Some((403, r#"{"error":{"message":"paused, appeal here"}}"#.into()))), MeRead::Paused(w) if w == "paused, appeal here"));
        let MeRead::Ok(m) = read_me(Some((200, me_json("pro", "active", false)))) else { panic!() };
        assert!(!m.payments_on, "payments off unless the server says exactly true");
        let MeRead::Ok(m) = read_me(Some((200, json!({ "plan": "pro", "until": "<script>", "switches": { "payments": "yes" } }).to_string()))) else { panic!() };
        assert_eq!((m.until, m.payments_on, m.status), (None, false, "active"), "odd dates and switches are dropped");
    }

    #[test]
    fn the_launch_price_is_on_only_when_the_server_says_exactly_true_and_the_page_hears_it() {
        let with = |v: Value| { let mut o: Value = serde_json::from_str(&me_json("free", "free", true)).unwrap(); o["launchPrice"] = v; o.to_string() };
        let MeRead::Ok(m) = read_me(Some((200, with(json!(true))))) else { panic!() };
        assert!(m.launch_price);
        assert_eq!(status_json(&Standing::Known { me: m, offline: false })["launchPrice"], json!(true));
        for odd in [json!(false), json!("true"), json!(1), Value::Null] {
            let MeRead::Ok(m) = read_me(Some((200, with(odd.clone())))) else { panic!() };
            assert!(!m.launch_price, "{odd}");
        }
        let MeRead::Ok(m) = read_me(Some((200, me_json("free", "free", true)))) else { panic!() };
        assert!(!m.launch_price, "an older server that never says it: the regular price");
    }

    #[test]
    fn offline_keeps_the_last_plan_for_a_day_then_reads_free_and_signed_out_is_free() {
        let MeRead::Ok(pro) = read_me(Some((200, me_json("pro", "active", true)))) else { panic!() };
        let k = Known { me: pro.clone(), at: 1_000 };
        assert_eq!(tier_now(&standing(true, &MeRead::Unreachable, Some(&k), 1_000 + OFFLINE_KEEP_SECS)), (Tier::Pro, true));
        assert_eq!(standing(true, &MeRead::Unreachable, Some(&k), 1_000 + 60), Standing::Known { me: pro.clone(), offline: true });
        assert_eq!(standing(true, &MeRead::Unreachable, Some(&k), 1_000 + OFFLINE_KEEP_SECS + 1), Standing::Unknown);
        assert_eq!(tier_now(&Standing::Unknown), (Tier::Free, false));
        assert_eq!(standing(true, &MeRead::Unreachable, None, 5), Standing::Unknown, "never answered: Free");
        assert_eq!(standing(false, &MeRead::Ok(pro.clone()), Some(&k), 5), Standing::SignedOut, "no token: signed out, whatever was said");
        assert_eq!(standing(true, &MeRead::SignedOut, Some(&k), 5), Standing::SignedOut, "a 401 wins over a kept plan");
        assert_eq!(tier_now(&standing(true, &MeRead::Paused("x".into()), Some(&k), 5)), (Tier::Free, false), "paused is Free");
    }

    #[test]
    fn what_each_plan_may_buy() {
        for i in ITEMS { assert!(can_buy(Tier::Free, i), "Free may buy {i}"); }
        assert!(can_buy(Tier::Pro, "max_monthly") && can_buy(Tier::Pro, "max_yearly"), "Pro may move to Max");
        for i in ["pro_monthly", "pro_yearly", "report"] { assert!(!can_buy(Tier::Pro, i), "Pro never buys {i} (the report is included)"); }
        for i in ITEMS { assert!(!can_buy(Tier::Max, i)); }
        assert_eq!(item("max_yearly"), Some("max_yearly"));
        assert_eq!(item("pdt_123"), None, "a product id is never an item: the server picks the product");
    }

    #[test]
    fn the_status_for_the_plan_card() {
        let MeRead::Ok(pro) = read_me(Some((200, me_json("pro", "active", true)))) else { panic!() };
        let s = status_json(&Standing::Known { me: pro.clone(), offline: false });
        assert_eq!((s["plan"].as_str(), s["state"].as_str(), s["portal"].as_bool()), (Some("pro"), Some("active"), Some(true)));
        assert_eq!((s["checkout"]["maxMonthly"].as_bool(), s["checkout"]["proMonthly"].as_bool(), s["checkout"]["report"].as_bool()), (Some(true), Some(false), Some(false)));
        let off = status_json(&Standing::Known { me: pro.clone(), offline: true });
        assert_eq!((off["checkout"]["maxMonthly"].as_bool(), off["portal"].as_bool(), off["offline"].as_bool()), (Some(false), Some(false), Some(true)), "offline: nothing to buy or manage");
        let MeRead::Ok(freeoff) = read_me(Some((200, me_json("free", "free", false)))) else { panic!() };
        let s = status_json(&Standing::Known { me: freeoff, offline: false });
        assert_eq!((s["state"].as_str(), s["checkout"]["proMonthly"].as_bool()), (Some("off"), Some(false)), "payments off: nothing offered");
        assert_eq!(status_json(&Standing::SignedOut)["state"], "signedOut");
        let st = status_json(&Standing::Known { me: pro, offline: false }).to_string();
        assert!(!st.contains("a@b.c"), "the email never reaches the pages from here");
    }

    #[test]
    fn only_dodo_addresses_open_and_the_answers_become_short_words() {
        for ok in ["https://test.checkout.dodopayments.com/session/cks_1", "https://checkout.dodopayments.com/buy/x", "https://customer.dodopayments.com/login/abc", "https://test.customer.dodopayments.com/p"] { assert!(payable_url(ok), "{ok}"); }
        for bad in ["http://checkout.dodopayments.com/x", "https://dodopayments.com.evil.io/x", "https://evildodopayments.com/x", "https://checkout.dodopayments.com:444/x", "https://u@checkout.dodopayments.com/x", "javascript:alert(1)", "https://example.com"] { assert!(!payable_url(bad), "{bad}"); }
        assert_eq!(read_pay_answer(Some((200, r#"{"url":"https://test.checkout.dodopayments.com/session/c"}"#.into()))), Ok(Pay::Open("https://test.checkout.dodopayments.com/session/c".into())));
        assert_eq!(read_pay_answer(Some((200, r#"{"changed":true}"#.into()))), Ok(Pay::Changed), "Pro to Max: nothing to open");
        assert_eq!(read_pay_answer(Some((200, r#"{"changed":"yes"}"#.into()))), Err("badAnswer"));
        assert_eq!(read_pay_answer(Some((200, r#"{"url":"https://evil.example/x"}"#.into()))), Err("badAnswer"), "a strange address is never opened");
        assert_eq!(read_pay_answer(Some((409, "{}".into()))), Err("alreadyHas"));
        assert_eq!(read_pay_answer(Some((503, "{}".into()))), Err("notReady"));
        assert_eq!(read_pay_answer(None), Err("unreachable"));
        // M141: Dodo slow on a plan change (the server's 504) says wait; Dodo saying no (502) is not "no internet".
        assert_eq!(read_pay_answer(Some((504, "{}".into()))), Err("slow"));
        assert_eq!(read_pay_answer(Some((502, "{}".into()))), Err("failed"));
        assert_eq!(read_pay_answer(Some((200, r#"{"changed":true,"waiting":true}"#.into()))), Ok(Pay::Changed));
        assert_eq!(read_report_use(Some((200, r#"{"ok":true,"paidBy":"pro"}"#.into()))), ReportUse::ByPlan);
        assert_eq!(read_report_use(Some((200, r#"{"ok":true,"paidBy":"credit"}"#.into()))), ReportUse::ByCredit);
        assert_eq!(read_report_use(Some((402, "{}".into()))), ReportUse::MustBuy);
        assert_eq!(read_report_use(Some((200, r#"{"ok":false}"#.into()))), ReportUse::Unreachable);
    }

    #[test]
    fn one_project_one_report_use_id_and_the_path_never_shows() {
        let a = report_use_id("/Users/me/shop");
        assert_eq!(a, report_use_id("/Users/me/shop"));
        assert_ne!(a, report_use_id("/Users/me/blog"));
        assert!(a.len() == 32 && a.chars().all(|c| c.is_ascii_hexdigit()) && !a.contains("shop"));
    }

    #[test]
    fn the_token_goes_on_standard_input_only_and_is_quoted_safely() {
        let c = curl_config("https://api.getsquibby.com/v1/me", "tok_abc", None).unwrap();
        assert!(c.contains("header = \"Authorization: Bearer tok_abc\"") && !c.contains("request"), "{c}");
        let c = curl_config("https://api.getsquibby.com/v1/checkout", "t", Some(r#"{"item":"pro_monthly"}"#)).unwrap();
        assert!(c.contains(r#"data-binary = "{\"item\":\"pro_monthly\"}""#) && c.contains("request = \"POST\""), "{c}");
        assert!(curl_config("http://api.getsquibby.com/v1/me", "t", None).is_none(), "https only");
        assert!(curl_config("https://api.getsquibby.com/v1/me", "t\nurl = \"https://evil\"", None).is_none(), "no line breaks smuggled into the config");
        assert!(curl_config("https://api.getsquibby.com/v1/me", "", None).is_none());
        assert!(curl_config("https://a.b/x", "t", Some("a\nb")).is_none());
        assert!(!CURL_ARGS.iter().any(|a| a.contains("Bearer")), "the token is never an argument");
        let src = include_str!("account.rs");
        let net = &src[src.find("pub fn call_with").unwrap()..]; let net = &net[..net.find("\n}\n").unwrap()];
        assert!(net.contains("env_clear()") && net.contains(".args(CURL_ARGS)") && net.contains("stderr(std::process::Stdio::null())"), "{net}");
    }
}
