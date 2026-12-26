//! One localhost-only listener per grant. Saved credentials come from the vault owner.
//! We accept only length-delimited JSON POSTs, one request per TCP connection.
use rand::{rngs::OsRng, TryRngCore};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::{HashMap, VecDeque},
    io::{Read, Write},
    net::{Ipv4Addr, Shutdown, TcpListener, TcpStream},
    sync::{mpsc, Arc, Mutex},
    thread,
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use tauri::{Emitter, EventTarget, State, WebviewWindow};

const LIMIT: usize = 96 * 1024 * 1024;
const UNAVAILABLE: &str = "Không mở được kết nối Agent.";
const EXPIRED: &str = "Yêu cầu Agent đã hết hạn.";
type Reply = (u16, Value);
type Result<T> = std::result::Result<T, String>;
type Http<T> = std::result::Result<T, u16>;

fn nonce() -> Result<String> {
    let mut bytes = [0; 32];
    OsRng.try_fill_bytes(&mut bytes).map_err(|_| UNAVAILABLE)?;
    Ok(crate::vault::hex(&bytes))
}

#[derive(Default)]
struct Active {
    stopped: bool,
    errors: VecDeque<(u64, u16)>,
    socket: Option<TcpStream>,
    pending: Option<(String, mpsc::Sender<Reply>)>,
}

const HISTORY_LIMIT: usize = 32;
impl Active {
    // Never retain HTTP headers, request IDs, arguments or response bodies.
    fn record_error(&mut self, at: u64, code: u16) {
        if let Some((last, previous)) = self.errors.back_mut() {
            if *previous == code && at.saturating_sub(*last) < 15_000 {
                *last = at;
                return;
            }
        }
        if self.errors.len() == HISTORY_LIMIT {
            self.errors.pop_front();
        }
        self.errors.push_back((at, code));
    }
}

struct Grant(Arc<Mutex<Active>>, Option<thread::JoinHandle<()>>);
impl Drop for Grant {
    fn drop(&mut self) {
        {
            let mut a = self.0.lock().unwrap_or_else(|e| e.into_inner());
            a.stopped = true;
            a.pending.take();
            if let Some(stream) = a.socket.take() {
                let _ = stream.shutdown(Shutdown::Both);
            }
        }
        // Release both locks before waiting. Dropping the pending sender wakes
        // recv_timeout immediately, including when no webview reply will arrive.
        if let Some(worker) = self.1.take() {
            if worker.thread().id() != thread::current().id() {
                let _ = worker.join();
            }
        }
    }
}

#[derive(Default)]
pub struct Server(Mutex<HashMap<String, Grant>>);
impl Server {
    pub fn stop_all(&self) {
        let grants = std::mem::take(&mut *self.0.lock().unwrap_or_else(|e| e.into_inner()));
        drop(grants);
    }
    pub fn stop(&self, id: &str) {
        let grant = self.0.lock().unwrap_or_else(|e| e.into_inner()).remove(id);
        drop(grant);
    }
    fn health(&self, id: &str) -> Result<Value> {
        let grants = self.0.lock().map_err(|_| UNAVAILABLE)?;
        let Some(grant) = grants.get(id) else {
            return Ok(json!({"listening": false, "errors": []}));
        };
        let active = grant.0.lock().map_err(|_| UNAVAILABLE)?;
        let errors: Vec<_> = active
            .errors
            .iter()
            .map(|(at, code)| json!({"at":at, "code":code}))
            .collect();
        Ok(
            json!({"listening": !active.stopped && grant.1.as_ref().is_some_and(|worker| !worker.is_finished()), "errors": errors}),
        )
    }
    fn reply(&self, request: String, body: Value, status: u16) -> Result<()> {
        if status != 200 && !(400..=599).contains(&status) {
            return Err("Mã phản hồi không hợp lệ.".into());
        }
        let grants = self.0.lock().map_err(|_| EXPIRED)?;
        for grant in grants.values() {
            let mut a = grant.0.lock().map_err(|_| EXPIRED)?;
            if a.pending.as_ref().is_some_and(|(key, _)| key == &request) {
                let (_, tx) = a.pending.take().ok_or(EXPIRED)?;
                return tx.send((status, body)).map_err(|_| EXPIRED.into());
            }
        }
        Err(EXPIRED.into())
    }
    pub fn open(
        &self,
        window: WebviewWindow,
        id: String,
        saved: Option<(u16, String)>,
    ) -> Result<Value> {
        if window.label() != "main" {
            return Err(UNAVAILABLE.into());
        }
        self.start_with(id, saved, move |event| {
            window
                .emit_to(EventTarget::webview_window("main"), "agent-request", event)
                .is_ok()
        })
    }

    #[cfg(test)]
    fn start(
        &self,
        id: String,
        dispatch: impl Fn(Value) -> bool + Send + 'static,
    ) -> Result<Value> {
        self.start_with(id, None, dispatch)
    }

    pub(crate) fn start_with(
        &self,
        id: String,
        saved: Option<(u16, String)>,
        dispatch: impl Fn(Value) -> bool + Send + 'static,
    ) -> Result<Value> {
        if id.trim().is_empty() || id.len() > 180 {
            return Err(UNAVAILABLE.into());
        }
        let mut grants = self.0.lock().map_err(|_| UNAVAILABLE)?;
        if grants.len() >= 8 && !grants.contains_key(&id) {
            return Err("Tối đa 8 kết nối Agent.".into());
        }
        let (port, token) = match saved {
            Some((port, token))
                if port >= 1024
                    && token.len() == 64
                    && token
                        .bytes()
                        .all(|c| c.is_ascii_digit() || (b'a'..=b'f').contains(&c)) =>
            {
                (port, token)
            }
            Some(_) => return Err("Cổng hoặc khóa Agent đã lưu không hợp lệ.".into()),
            None => (0, nonce()?),
        };
        let expected = Sha256::digest(format!("Bearer {token}").as_bytes());
        // Never move a saved token to an unrelated port.
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, port)).map_err(|error| {
            if port != 0 && error.kind() == std::io::ErrorKind::AddrInUse {
                "Cổng Agent đã được sử dụng. Hãy đóng phiên cũ rồi thử kết nối lại."
            } else {
                UNAVAILABLE
            }
        })?;
        let addr = listener.local_addr().map_err(|_| UNAVAILABLE)?;
        listener.set_nonblocking(true).map_err(|_| UNAVAILABLE)?;
        let state = Arc::new(Mutex::new(Active::default()));
        let active = Arc::clone(&state);
        let name = id.clone();
        let listener_thread = thread::Builder::new()
            .name("study-agent".into())
            .spawn(move || {
                let host = addr.to_string();
                let mut bucket = (Instant::now(), 0);
                loop {
                    if active.lock().map_or(true, |a| a.stopped) {
                        break;
                    }
                    let (mut stream, peer) = match listener.accept() {
                        Ok(v) => v,
                        Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                            thread::sleep(Duration::from_millis(40));
                            continue;
                        }
                        Err(_) => break,
                    };
                    if !peer.ip().is_loopback() {
                        continue;
                    }
                    let timeout = Some(Duration::from_secs(5));
                    if stream.set_nonblocking(false).is_err()
                        || stream.set_read_timeout(timeout).is_err()
                        || stream.set_write_timeout(timeout).is_err()
                    {
                        continue;
                    }
                    let Ok(socket) = stream.try_clone() else {
                        continue;
                    };
                    {
                        let Ok(mut a) = active.lock() else { break };
                        if a.stopped {
                            break;
                        }
                        a.socket = Some(socket);
                    }
                    if bucket.0.elapsed() >= Duration::from_secs(60) {
                        bucket = (Instant::now(), 0)
                    }
                    bucket.1 += 1;
                    let result = if bucket.1 > 120 {
                        Err(429)
                    } else {
                        read_post(&mut stream, &host, &expected).and_then(|(path, body)| {
                            let request = nonce().map_err(|_| 500u16)?;
                            let (tx, rx) = mpsc::channel();
                            {
                                let mut a = active.lock().map_err(|_| 503u16)?;
                                if a.stopped {
                                    return Err(403);
                                }
                                a.pending = Some((request.clone(), tx));
                            }
                            if !dispatch(
                                json!({"id":name,"request":request,"path":path,"body":body}),
                            ) {
                                return Err(503);
                            }
                            rx.recv_timeout(Duration::from_secs(75)).map_err(|_| 504u16)
                        })
                    };
                    {
                        let Ok(mut a) = active.lock() else { break };
                        a.pending.take();
                        if a.stopped {
                            break;
                        }
                        let code = match &result {
                            Ok((code, _)) | Err(code) => *code,
                        };
                        if code >= 400 {
                            let at = SystemTime::now()
                                .duration_since(UNIX_EPOCH)
                                .unwrap_or_default()
                                .as_millis() as u64;
                            a.record_error(at, code);
                        }
                    }
                    let (code, value) =
                        result.unwrap_or_else(|code| (code, json!({"error":"Request refused"})));
                    let _ = send(&mut stream, code, value);
                    if let Ok(mut a) = active.lock() {
                        a.socket.take();
                    }
                }
            })
            .map_err(|_| UNAVAILABLE)?;
        let previous = grants.insert(id, Grant(state, Some(listener_thread)));
        drop(grants);
        drop(previous);
        Ok(json!({"port":addr.port(),"token":token}))
    }
}

fn read_post(stream: &mut TcpStream, host: &str, expected: &[u8]) -> Http<(String, Value)> {
    let start = Instant::now();
    let mut buf = [0; 8192];
    let mut n = 0;
    let (offset, path, len) = loop {
        if n == buf.len() {
            return Err(431);
        }
        if start.elapsed() > Duration::from_secs(5) {
            return Err(408);
        }
        let read = stream.read(&mut buf[n..]).map_err(|_| 408u16)?;
        if read == 0 {
            return Err(400);
        }
        n += read;
        let mut headers = [httparse::EMPTY_HEADER; 48];
        let mut req = httparse::Request::new(&mut headers);
        let httparse::Status::Complete(offset) = req.parse(&buf[..n]).map_err(|_| 400u16)? else {
            continue;
        };
        if req.method != Some("POST") || req.version != Some(1) {
            return Err(405);
        }
        let path = match req.path {
            Some(p @ ("/tools" | "/call")) => p,
            _ => return Err(404),
        };
        if req.headers.iter().any(|h| {
            [
                "Origin",
                "Transfer-Encoding",
                "Expect",
                "Content-Encoding",
                "Upgrade",
            ]
            .iter()
            .any(|k| k.eq_ignore_ascii_case(h.name))
        }) {
            return Err(403);
        }
        let one = |key: &str| -> Http<&str> {
            let mut list = req
                .headers
                .iter()
                .filter(|h| h.name.eq_ignore_ascii_case(key));
            let first = list.next().ok_or(400u16)?;
            if list.next().is_some() {
                return Err(400);
            }
            std::str::from_utf8(first.value).map_err(|_| 400u16)
        };
        if one("Host")? != host {
            return Err(403);
        }
        if &Sha256::digest(one("Authorization").map_err(|_| 401u16)?.as_bytes())[..] != expected {
            return Err(401);
        }
        if !one("Content-Type")?
            .split(';')
            .next()
            .unwrap_or("")
            .trim()
            .eq_ignore_ascii_case("application/json")
        {
            return Err(415);
        }
        let length = one("Content-Length")?;
        if !length.bytes().all(|b| b.is_ascii_digit()) {
            return Err(400);
        }
        let len = length.parse::<usize>().map_err(|_| 400u16)?;
        if len > LIMIT || path == "/tools" && len > 4096 {
            return Err(413);
        }
        break (offset, path.to_string(), len);
    };
    if n - offset > len {
        return Err(400);
    }
    let mut bytes = vec![0u8; len];
    let mut pos = n - offset;
    bytes[..pos].copy_from_slice(&buf[offset..n]);
    while pos < len {
        if start.elapsed() > Duration::from_secs(20) {
            return Err(408);
        }
        let read = stream.read(&mut bytes[pos..]).map_err(|_| 408u16)?;
        if read == 0 {
            return Err(400);
        }
        pos += read;
    }
    let body: Value = serde_json::from_slice(&bytes).map_err(|_| 400u16)?;
    if !body.is_object() {
        return Err(400);
    }
    Ok((path, body))
}

fn send(stream: &mut TcpStream, status: u16, body: Value) -> std::io::Result<()> {
    let bytes = serde_json::to_vec(&body)?;
    if bytes.len() > LIMIT {
        return send(stream, 413, Value::Null);
    }
    write!(stream,"HTTP/1.1 {status} Response\r\nConnection: close\r\nCache-Control: no-store\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n",bytes.len())?;
    stream.write_all(&bytes)
}

#[tauri::command]
pub fn agent_health(window: WebviewWindow, state: State<'_, Server>, id: String) -> Result<Value> {
    if window.label() != "main" {
        return Err(UNAVAILABLE.into());
    }
    state.health(&id)
}
#[tauri::command]
pub fn agent_stop(state: State<'_, Server>, id: String) {
    state.stop(&id)
}
#[tauri::command]
pub fn agent_stop_all(state: State<'_, Server>) {
    state.stop_all()
}
#[tauri::command]
pub fn agent_reply(
    state: State<'_, Server>,
    request: String,
    body: Value,
    status: u16,
) -> Result<()> {
    state.reply(request, body, status)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn post(credential: Value, extra: &str) -> String {
        let port = credential["port"].as_u64().unwrap() as u16;
        let token = credential["token"].as_str().unwrap();
        let Ok(mut stream) = TcpStream::connect((Ipv4Addr::LOCALHOST, port)) else {
            return String::new();
        };
        stream
            .set_read_timeout(Some(Duration::from_secs(4)))
            .unwrap();
        let _=write!(stream,"POST /tools HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: Bearer {token}\r\nContent-Type: application/json\r\n{extra}Content-Length: 2\r\n\r\n{{}}");
        let mut data = String::new();
        let _ = stream.read_to_string(&mut data);
        data
    }

    #[test]
    fn saved_identity_survives_stop_with_pending_call_and_rejects_stale_reply() {
        let s = Server::default();
        let (tx, rx) = mpsc::channel();
        let c = s.start("one".into(), move |e| tx.send(e).is_ok()).unwrap();
        let port = c["port"].as_u64().unwrap() as u16;
        let token = c["token"].as_str().unwrap().to_owned();
        let before = c.clone();
        let call = thread::spawn(move || post(before, ""));
        let outstanding = rx.recv_timeout(Duration::from_secs(3)).unwrap();
        s.stop_all();
        let resumed = s
            .start_with("another".into(), Some((port, token)), |_| false)
            .unwrap();
        assert!(call.join().unwrap().is_empty());
        assert_eq!(resumed, c);
        assert!(s
            .reply(
                outstanding["request"].as_str().unwrap().to_owned(),
                Value::Null,
                200
            )
            .is_err());
        assert!(post(c.clone(), "").starts_with("HTTP/1.1 503"));
        s.stop("another");
        s.start_with("another".into(), Some((port, nonce().unwrap())), |_| false)
            .unwrap();
        assert!(post(c, "").starts_with("HTTP/1.1 401"));
    }

    #[test]
    fn occupied_or_invalid_saved_identity_does_not_start_another_listener() {
        let s = Server::default();
        let occupied = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
        let port = occupied.local_addr().unwrap().port();
        let token = nonce().unwrap();
        assert!(s
            .start_with("busy".into(), Some((port, token.clone())), |_| false)
            .is_err());
        drop(occupied);
        for pair in [
            (0, token.clone()),
            (1023, token),
            (port, "A".repeat(64)),
            (port, "a".repeat(63)),
        ] {
            assert!(s.start_with("busy".into(), Some(pair), |_| false).is_err());
        }
        assert!(s.0.lock().unwrap().is_empty());
    }

    #[test]
    fn authenticates_and_rejects_header_confusion() {
        let s = Server::default();
        let (tx, rx) = mpsc::channel();
        let c = s.start("one".into(), move |e| tx.send(e).is_ok()).unwrap();
        let mut invalid = c.clone();
        invalid["token"] = json!("wrong");
        assert!(post(invalid, "").starts_with("HTTP/1.1 401"));
        assert!(post(c.clone(), "Origin: https://example.org\r\n").starts_with("HTTP/1.1 403"));
        assert!(post(c.clone(), "Host: localhost\r\n").starts_with("HTTP/1.1 400"));
        assert!(post(c.clone(), "Content-Length: 2\r\n").starts_with("HTTP/1.1 400"));
        assert!(rx.try_recv().is_err());
        let call = thread::spawn(move || post(c, ""));
        let event = rx.recv_timeout(Duration::from_secs(3)).unwrap();
        assert_eq!(event["id"], "one");
        assert_eq!(event["path"], "/tools");
        let req = event["request"].as_str().unwrap().to_owned();
        s.reply(req.clone(), json!({"tools":[]}), 200).unwrap();
        let response = call.join().unwrap();
        assert!(response.starts_with("HTTP/1.1 200"));
        assert!(response.ends_with(r#"{"tools":[]}"#));
        assert!(s.reply(req, Value::Null, 200).is_err());
    }

    #[test]
    fn history_is_bounded_and_coalesces_consecutive_errors() {
        let mut a = Active::default();
        a.record_error(1000, 408);
        a.record_error(2000, 408);
        assert_eq!(a.errors.len(), 1);
        assert_eq!(a.errors.back(), Some(&(2000, 408)));
        a.record_error(17000, 408);
        assert_eq!(a.errors.len(), 2);
        for i in 0..HISTORY_LIMIT {
            a.record_error(18000 + i as u64, if i % 2 == 0 { 429 } else { 504 });
        }
        assert_eq!(a.errors.len(), HISTORY_LIMIT);
        assert_eq!(a.errors.front(), Some(&(18000, 429)));
    }

    #[test]
    fn health_is_redacted_and_isolated_per_grant() {
        let s = Server::default();
        let (tx, rx) = mpsc::channel();
        let c = s.start("one".into(), move |e| tx.send(e).is_ok()).unwrap();
        let other = s.start("two".into(), |_| false).unwrap();
        let mut invalid = c.clone();
        invalid["token"] = json!("wrong");
        assert!(post(invalid, "").starts_with("HTTP/1.1 401"));
        assert!(post(other, "").starts_with("HTTP/1.1 503"));
        let call = thread::spawn(move || post(c, ""));
        let event = rx.recv_timeout(Duration::from_secs(3)).unwrap();
        s.reply(
            event["request"].as_str().unwrap().into(),
            json!({"private":"hidden"}),
            409,
        )
        .unwrap();
        assert!(call.join().unwrap().starts_with("HTTP/1.1 409"));
        let health = s.health("one").unwrap();
        let errors = health["errors"].as_array().unwrap();
        assert_eq!(errors.len(), 2);
        assert_eq!(errors[0]["code"], 401);
        assert_eq!(errors[1]["code"], 409);
        for error in errors {
            assert_eq!(error.as_object().unwrap().len(), 2);
            assert!(error["at"].as_u64().unwrap() > 1_000_000_000_000);
        }
        assert_eq!(health["listening"], true);
        s.stop("one");
        assert_eq!(
            s.health("one").unwrap(),
            json!({"listening":false, "errors":[]})
        );
        assert_eq!(s.health("two").unwrap()["errors"][0]["code"], 503);
    }

    #[test]
    fn revocation_cancels_pending_requests() {
        let s = Server::default();
        let (tx, rx) = mpsc::channel();
        let c = s.start("one".into(), move |e| tx.send(e).is_ok()).unwrap();
        let call = thread::spawn(move || post(c, ""));
        let event = rx.recv_timeout(Duration::from_secs(3)).unwrap();
        s.stop_all();
        assert!(s
            .reply(event["request"].as_str().unwrap().into(), json!({}), 200)
            .is_err());
        assert!(call.join().unwrap().is_empty());
    }
}
