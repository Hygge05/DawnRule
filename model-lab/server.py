"""Local-only Model Lab bridge. Python 3.10+, standard library only."""
import getpass
import json
import os
import re
import secrets
import sys
from threading import BoundedSemaphore
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = "127.0.0.1"
PORT = 8765
ORIGIN = f"http://{HOST}:{PORT}"
ROOT = Path(__file__).resolve().parent.parent
TOKEN = secrets.token_urlsafe(32)
UPSTREAM_SLOTS = BoundedSemaphore(2)
KEYS = {}
CUSTOM = os.environ.get("HIBIYA_CUSTOM_BASE", "").rstrip("/")
OLLAMA = "http://127.0.0.1:11434"
PROVIDERS = {"openai": "OPENAI_API_KEY", "gemini": "GEMINI_API_KEY",
             "anthropic": "ANTHROPIC_API_KEY", "custom": "HIBIYA_CUSTOM_KEY"}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())

def custom_url():
    parsed = urllib.parse.urlsplit(CUSTOM)
    if parsed.username or parsed.password or parsed.query or parsed.fragment or not parsed.hostname:
        raise ValueError("Invalid custom base URL.")
    if parsed.scheme != "https" and not (parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost", "::1")):
        raise ValueError("Custom base must use HTTPS or HTTP loopback.")
    return CUSTOM + "/chat/completions"

def make_request(payload):
    provider = payload.get("provider")
    model = payload.get("model")
    prompt = payload.get("prompt")
    if provider not in ("openai", "gemini", "anthropic", "ollama", "custom"):
        raise ValueError("Unknown provider.")
    if not isinstance(model, str) or not re.fullmatch(r"[A-Za-z0-9._:/-]{1,160}", model):
        raise ValueError("Enter a valid provider model ID.")
    if not isinstance(prompt, str) or not 1 <= len(prompt) <= 60000:
        raise ValueError("Invalid prompt length.")
    tokens = payload.get("max_tokens", 2048)
    temp = payload.get("temperature", 0.7)
    if type(tokens) is not int or not 256 <= tokens <= 4096 or type(temp) not in (int, float) or not 0 <= temp <= 1:
        raise ValueError("Invalid generation settings.")
    key = KEYS.get(provider, "")
    if provider in ("openai", "gemini", "anthropic") and not key:
        raise ValueError("No key configured in local bridge.")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if provider == "gemini":
        name = model.removeprefix("models/")
        if "/" in name:
            raise ValueError("Invalid Gemini model ID.")
        url = "https://generativelanguage.googleapis.com/v1beta/models/" + urllib.parse.quote(name, safe="") + ":generateContent"
        headers["x-goog-api-key"] = key
        body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": temp, "maxOutputTokens": tokens, "responseMimeType": "application/json"}}
    elif provider == "anthropic":
        url = "https://api.anthropic.com/v1/messages"
        headers.update({"x-api-key": key, "anthropic-version": "2023-06-01"})
        body = {"model": model, "max_tokens": tokens, "temperature": temp,
                "messages": [{"role": "user", "content": prompt}]}
    elif provider == "ollama":
        url = OLLAMA + "/api/chat"
        body = {"model": model, "messages": [{"role": "user", "content": prompt}],
                "stream": False, "format": "json", "options": {"temperature": temp, "num_predict": tokens}}
    else:
        url = "https://api.openai.com/v1/chat/completions" if provider == "openai" else custom_url()
        if key:
            headers["Authorization"] = "Bearer " + key
        body = {"model": model, "messages": [{"role": "user", "content": prompt}],
                "max_completion_tokens" if provider == "openai" else "max_tokens": tokens, "stream": False}
        # Some reasoning models reject temperature; leave provider defaults on OpenAI.
        if provider == "custom":
            body["temperature"] = temp
    return provider, urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")

def extract_text(provider, data):
    if provider == "gemini":
        return "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"] if not p.get("thought"))
    if provider == "anthropic":
        return "".join(p.get("text", "") for p in data["content"] if p.get("type") == "text")
    if provider == "ollama":
        return data["message"]["content"]
    return data["choices"][0]["message"]["content"]

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass  # No request bodies, credentials, or story contents in access logs.

    def valid_host(self):
        return self.headers.get("Host") == f"{HOST}:{PORT}"

    def respond(self, status, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def do_GET(self):
        if not self.valid_host() or self.headers.get("Sec-Fetch-Site") == "cross-site":
            return self.respond(403, {"error": "Local origin only."})
        if self.path == "/api/status":
            return self.respond(200, {"pid": os.getpid(), "token": TOKEN, "configured": {
                "openai": bool(KEYS.get("openai")), "gemini": bool(KEYS.get("gemini")),
                "anthropic": bool(KEYS.get("anthropic")), "ollama": True, "custom": bool(CUSTOM)}})
        assets = {
            "/": ("preview-v2/index.html", "text/html; charset=utf-8"),
            "/preview-v2/": ("preview-v2/index.html", "text/html; charset=utf-8"),
            "/preview-v2/index.html": ("preview-v2/index.html", "text/html; charset=utf-8"),
            "/app.js": ("preview-v2/app.js", "application/javascript; charset=utf-8"),
            "/preview-v2/app.js": ("preview-v2/app.js", "application/javascript; charset=utf-8"),
            "/styles.css": ("preview-v2/styles.css", "text/css; charset=utf-8"),
            "/preview-v2/styles.css": ("preview-v2/styles.css", "text/css; charset=utf-8"),
            "/engine/core.js": ("engine/core.js", "application/javascript; charset=utf-8"),
        }
        asset = assets.get(self.path)
        if not asset:
            return self.respond(404, {"error": "Not found."})
        try:
            page = (ROOT / asset[0]).read_bytes()
        except OSError:
            return self.respond(404, {"error": "Missing project asset."})
        if asset[0] == "preview-v2/index.html":
            page = page.replace(b"<html ", b'<html data-local-bridge="true" ', 1)
        self.send_response(200)
        self.send_header("Content-Type", asset[1])
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(page)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(page)

    def do_POST(self):
        if (not self.valid_host() or self.headers.get("Origin") != ORIGIN
                or not secrets.compare_digest(self.headers.get("X-Hibiya-Session", ""), TOKEN)):
            return self.respond(403, {"error": "Local session required."})
        if self.path != "/api/generate":
            return self.respond(404, {"error": "Not found."})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 1 <= size <= 250000:
                raise ValueError("Invalid request size.")
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError("Invalid request.")
            provider, req = make_request(payload)
        except (ValueError, TypeError, KeyError):
            return self.respond(400, {"error": "Invalid request, model ID, or missing provider configuration."})
        if not UPSTREAM_SLOTS.acquire(blocking=False):
            return self.respond(429, {"error": "Bridge busy. Retry after another generation finishes."})
        try:
            with OPENER.open(req, timeout=90) as response:
                raw = response.read(2_000_001)
                if len(raw) > 2_000_000:
                    raise ValueError("Response too large.")
                result = json.loads(raw)
            text = extract_text(provider, result)
            if not isinstance(text, str) or not text.strip():
                raise ValueError("Empty response.")
            return self.respond(200, {"text": text})
        except urllib.error.HTTPError as e:
            return self.respond(502, {"error": f"Provider HTTP {e.code}. Check model, key, quota, and compatibility."})
        except Exception:
            return self.respond(502, {"error": "Provider unavailable, timed out, or returned an unsupported response."})

        finally:
            UPSTREAM_SLOTS.release()

def main():
    import argparse
    global PORT, ORIGIN
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=PORT)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not (ROOT / "preview-v2" / "index.html").is_file():
        sys.exit("Run from the complete repository. preview-v2/index.html is missing.")
    print("DAWNRULE MODEL LAB — local session")
    print("Optional keys: Enter to skip. Inputs are hidden and held in process memory only.")
    for provider, env in PROVIDERS.items():
        if provider == "custom" and not CUSTOM:
            continue
        KEYS[provider] = os.environ.get(env, "")
        if not KEYS[provider] and sys.stdin.isatty():
            KEYS[provider] = getpass.getpass(f"{provider} API key (optional): ").strip()
    if CUSTOM:
        custom_url()
    server = ThreadingHTTPServer((HOST, args.port), Handler)
    PORT = server.server_port
    ORIGIN = f"http://{HOST}:{PORT}"
    print(f"Open {ORIGIN}/", flush=True)
    if not args.no_browser:
        webbrowser.open(ORIGIN + "/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
