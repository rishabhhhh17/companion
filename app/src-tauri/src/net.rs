//! M138: the few network helpers the shell still needs once the license key (T17) is gone: an https address check, and a
//! curl call that reads its body from standard input with nothing of the app's environment but a plain PATH.

/// The host of an https address with nothing odd in it: no user, no port, no spaces or control characters, at most 300
/// characters. None for anything else.
pub fn https_host(url: &str) -> Option<&str> {
    let rest = url.strip_prefix("https://")?;
    if url.len() > 300 || url.chars().any(|c| c.is_whitespace() || c.is_control()) { return None; }
    let host = rest.split(['/', '?', '#']).next()?;
    if host.is_empty() || host.contains('@') || host.contains(':') || !host.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-') { return None; }
    Some(host)
}

/// curl's arguments for a JSON POST whose body comes on standard input: no settings file (-q), https only, 20 seconds, the
/// status on its own last line.
pub fn curl_args(url: &str) -> Vec<String> {
    ["-q", "-sS", "--proto", "=https", "--max-time", "20", "-X", "POST", "-H", "Content-Type: application/json", "-H", "Accept: application/json", "--data-binary", "@-", "-w", "\n%{http_code}", url].iter().map(|s| s.to_string()).collect()
}

/// What curl printed: the body, then a line with the status. 000 (no answer) is None.
pub fn read_curl(out: &str) -> Option<(u16, String)> {
    let (body, code) = out.rsplit_once('\n').unwrap_or(("", out));
    let code: u16 = code.trim().parse().ok()?;
    (code >= 100).then(|| (code, body.to_string()))
}

/// A JSON POST with the program named (tests give a stand in). curl reads no settings file and starts with nothing of the
/// app's environment but a plain PATH: SSLKEYLOGFILE, CURL_CA_BUNDLE, the proxy variables and the like never see the body.
pub fn post_json_with(program: &str, url: &str, body: &str) -> Option<(u16, String)> {
    use std::io::Write;
    https_host(url)?;
    let mut child = std::process::Command::new(program).args(curl_args(url)).env_clear().env("PATH", "/usr/bin:/bin")
        .stdin(std::process::Stdio::piped()).stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::null()).spawn().ok()?;
    child.stdin.take()?.write_all(body.as_bytes()).ok()?;
    let out = child.wait_with_output().ok()?;
    read_curl(&String::from_utf8_lossy(&out.stdout))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn https_only_plain_hosts_and_curls_answer_is_body_then_status() {
        assert_eq!(https_host("https://api.getsquibby.com/v1/me"), Some("api.getsquibby.com"));
        for bad in ["http://a.b", "https://u@a.b", "https://a.b:8443/x", "https://a b", "ftp://a.b", "https://"] { assert!(https_host(bad).is_none(), "{bad}"); }
        assert_eq!(read_curl("{\"a\":1}\n200"), Some((200, "{\"a\":1}".to_string())));
        assert_eq!(read_curl("\n000"), None);
        let a = curl_args("https://a.b/x");
        assert!(a.contains(&"--data-binary".to_string()) && a.contains(&"@-".to_string()) && a.contains(&"=https".to_string()));
        let src = include_str!("net.rs");
        let post = &src[src.find("pub fn post_json_with").unwrap()..]; let post = &post[..post.find("\n}\n").unwrap()];
        assert!(post.contains("env_clear()") && post.contains("write_all(body.as_bytes())") && post.contains("stderr(std::process::Stdio::null())"));
    }
}
