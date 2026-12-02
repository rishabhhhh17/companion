// ---------- the plan: from the person's Squibby account (M138, T31; account.rs) ----------
//
// The plan is what Squibby's account server says for the signed in Google account (GET /v1/me), never a key on this Mac.
// It is asked 10 seconds after launch, after sign in and sign out, every 15 minutes, and every 5 seconds for 10 minutes
// after a checkout or the portal was opened (so Pro turns on by itself once Dodo's webhook lands). The engine hears the
// plan (plan.state) and the pages the status (plan-status). Buying and Manage plan open Dodo's own pages in the person's
// browser, made by the server. Offline, the last plan is kept for a day (account::standing).

fn secs() -> u64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0) }
/// One plan read and push at a time, so an older answer can never be the last one heard.
static PRO_LOCK: Mutex<()> = Mutex::new(());
fn pro_lock() -> std::sync::MutexGuard<'static, ()> { PRO_LOCK.lock().unwrap_or_else(|e| e.into_inner()) }
static PRO_TIMER: AtomicBool = AtomicBool::new(false);
/// The last read and the last good answer (account::standing reads both).
static ACCT: Mutex<(Option<account::MeRead>, Option<account::Known>)> = Mutex::new((None, None));
/// Until when (seconds) to ask every few seconds: a checkout or the portal is open in the browser.
static FAST_UNTIL: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
const FAST_SECS: u64 = 600;

/// Asks the server now (when signed in) and says where this Mac stands. Call under PRO_LOCK.
fn acct_refresh() -> account::Standing {
    let token = keystore::read_token();
    let now = secs();
    let read = match &token { Some(t) => account::read_me(account::call(account::ME_PATH, t, None)), None => account::MeRead::SignedOut };
    let mut held = ACCT.lock().unwrap_or_else(|e| e.into_inner());
    if let account::MeRead::Ok(me) = &read { held.1 = Some(account::Known { me: me.clone(), at: now }); }
    if matches!(read, account::MeRead::SignedOut) { held.1 = None; }
    let s = account::standing(token.is_some(), &read, held.1.as_ref(), now);
    held.0 = Some(read);
    s
}
/// Where this Mac stands from the last answer, without asking (for a press that must not wait on the network twice).
fn acct_known() -> account::Standing {
    let held = ACCT.lock().unwrap_or_else(|e| e.into_inner());
    let last = held.0.clone().unwrap_or(account::MeRead::Unreachable);
    account::standing(keystore::read_token().is_some(), &last, held.1.as_ref(), secs())
}

/// Asks the server, tells the engine the plan (`force` when it has just said hello) and the pages the status. Off the
/// calling thread: the network may be slow.
fn plan_push(app: &AppHandle, force: bool) {
    let a = app.clone();
    std::thread::spawn(move || {
        let _one = pro_lock();
        let s = acct_refresh();
        let (tier, on) = account::tier_now(&s);
        if let Some(r) = a.try_state::<runner::Runner>() { let _ = r.push_plan(runner::plan_state_line(tier.word(), on, &format!("plan-{}", now())), force); }
        let _ = a.emit("plan-status", account::status_json(&s));
    });
}

/// The plan timer: 10 seconds after launch, then every 15 minutes, and every 5 seconds while a checkout or the portal is
/// open (FAST_UNTIL). One timer per run.
fn start_plan_timer(app: &AppHandle) {
    use std::sync::atomic::Ordering::SeqCst;
    if PRO_TIMER.swap(true, SeqCst) { return; }
    let a = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(10));
        let mut last = 0u64;
        loop {
            let now = secs();
            let fast = now < FAST_UNTIL.load(SeqCst);
            if fast || now.saturating_sub(last) >= 15 * 60 { plan_push(&a, false); last = now; }
            std::thread::sleep(Duration::from_secs(5));
        }
    });
}

/// The Plan card's status, asked fresh. Any window may ask.
#[tauri::command]
async fn plan_status() -> Value {
    tauri::async_runtime::spawn_blocking(|| { let _one = pro_lock(); account::status_json(&acct_refresh()) }).await
        .unwrap_or_else(|_| account::status_json(&account::Standing::Unknown))
}

/// Opens the server's Dodo checkout for one item (pro_monthly, pro_yearly, max_monthly, max_yearly, report) in the person's
/// own browser (only from Home). The server picks the product and the price; the page only names the item. On Pro, a Max
/// item is a plan change Dodo makes on the card on file: nothing opens. Answers "opened" or "changed".
#[tauri::command]
async fn plan_open_checkout(app: AppHandle, window: tauri::WebviewWindow, item: String) -> Result<String, String> {
    if settings::only_card(window.label()).is_err() { return Err("notCard".into()); }
    let item = account::item(&item).ok_or("notReady")?;
    let r = tauri::async_runtime::spawn_blocking(move || {
        let (tier, on) = account::tier_now(&acct_known());
        if !on { return Err("notReady"); }
        if !account::can_buy(tier, item) { return Err("alreadyHas"); }
        let token = keystore::read_token().ok_or("signIn")?;
        account::read_pay_answer(account::call(account::CHECKOUT_PATH, &token, Some(&json!({ "item": item }).to_string())))
    }).await.unwrap_or(Err("unreachable"));
    log("plan_checkout", json!({ "item": item, "ok": r.is_ok(), "why": r.as_ref().err() }));
    let said = match r? { account::Pay::Open(url) => { open_pay_page(&url)?; "opened" } account::Pay::Changed => "changed" };
    FAST_UNTIL.store(secs() + FAST_SECS, std::sync::atomic::Ordering::SeqCst);
    start_plan_timer(&app);
    Ok(said.to_string())
}

/// Opens Dodo's customer portal (Manage plan: change card, cancel, invoices) in the person's own browser.
#[tauri::command]
async fn plan_open_portal(app: AppHandle, window: tauri::WebviewWindow) -> Result<(), String> {
    if settings::only_card(window.label()).is_err() { return Err("notCard".into()); }
    let r = tauri::async_runtime::spawn_blocking(|| {
        let token = keystore::read_token().ok_or("signIn")?;
        account::read_pay_answer(account::call(account::PORTAL_PATH, &token, Some("{}")))
    }).await.unwrap_or(Err("unreachable"));
    log("plan_portal", json!({ "ok": r.is_ok(), "why": r.as_ref().err() }));
    let account::Pay::Open(url) = r.map_err(|w| if w == "notReady" { "portalNotReady" } else { w })? else { return Err("badAnswer".into()) };
    open_pay_page(&url)?;
    FAST_UNTIL.store(secs() + FAST_SECS, std::sync::atomic::Ordering::SeqCst);
    start_plan_timer(&app);
    Ok(())
}

/// M79 (M138): may this project's go live report be saved? Payments off, or a paid plan: yes. Free with payments on: the
/// server spends a report credit for this project once (the same project again spends nothing), or says to buy one.
fn report_allowed(project: &str) -> Result<(), &'static str> {
    let (tier, on) = account::tier_now(&acct_known());
    if !on || tier.paid() { return Ok(()); }
    let token = keystore::read_token().ok_or("signIn")?;
    let body = json!({ "useId": account::report_use_id(project) }).to_string();
    match account::read_report_use(account::call(account::REPORT_USE_PATH, &token, Some(&body))) {
        account::ReportUse::ByPlan | account::ReportUse::ByCredit => Ok(()),
        account::ReportUse::MustBuy => Err("reportNotBought"),
        account::ReportUse::SignIn => Err("signIn"),
        account::ReportUse::Unreachable => Err("unreachable"),
    }
}
/// What the Share report panel shows about buying the report.
#[tauri::command]
async fn report_status(window: tauri::WebviewWindow) -> Result<Value, String> {
    if settings::only_card(window.label()).is_err() { return Err("notCard".into()); }
    Ok(tauri::async_runtime::spawn_blocking(|| {
        let s = acct_known();
        let (tier, on) = account::tier_now(&s);
        json!({ "paymentsOn": on, "needed": on && !tier.paid(), "checkout": on && account::can_buy(tier, "report") })
    }).await.unwrap_or_else(|_| json!({ "paymentsOn": false, "needed": false, "checkout": false })))
}

/// Only Dodo's own pages, only in the person's browser (rule 2).
fn open_pay_page(url: &str) -> Result<(), String> {
    if !account::payable_url(url) { return Err("notReady".into()); }
    let ok = std::process::Command::new("/usr/bin/open").arg(url).stdin(std::process::Stdio::null()).stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null()).status().is_ok_and(|s| s.success());
    log("pro_page_opened", json!({ "ok": ok }));
    if ok { Ok(()) } else { Err("browser".into()) }
}
