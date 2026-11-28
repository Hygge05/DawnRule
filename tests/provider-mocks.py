"""Exercise the local HTTP bridge and provider protocols using loopback only."""
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
import importlib.util
import json
import threading
import time
import unittest
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

spec = importlib.util.spec_from_file_location(
    "bridge", Path(__file__).resolve().parents[1] / "model-lab/server.py")
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

REPLIES = {
    "/v1/chat/completions": {"choices": [{"message": {"content": "ok"}}]},
    "/custom/chat/completions": {"choices": [{"message": {"content": "ok"}}]},
    "/v1/messages": {"content": [{"type": "text", "text": "ok"}]},
    "/v1beta/models/mock:generateContent": {
        "candidates": [{"content": {"parts": [{"text": "hidden", "thought": True}, {"text": "ok"}]}}]},
    "/api/chat": {"message": {"content": "ok"}},
}


class Provider(BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.server.received = (self.path, self.headers, body)
        if self.server.gate is not None:
            with self.server.condition:
                self.server.started += 1
                self.server.condition.notify_all()
            self.server.gate.wait(10)
        self.send_response(self.server.reply_status)
        self.end_headers()
        self.wfile.write(json.dumps(REPLIES[self.path]).encode())

    def log_message(self, *_):
        pass


class ProviderMocks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        def serve(handler):
            server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            cls.addClassCleanup(server.server_close)
            cls.addClassCleanup(server.shutdown)
            return server

        cls.provider = serve(Provider)
        cls.provider.reply_status = 200
        cls.provider.gate = None
        cls.local = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        upstream = f"http://127.0.0.1:{cls.provider.server_port}"
        bridge.CUSTOM = upstream + "/custom"
        bridge.KEYS = {name: "test-only" for name in bridge.PROVIDERS}

        class LoopbackTransport:
            def open(self, req, timeout):
                # The provider path, headers and JSON reach a real HTTP handler.
                destination = upstream + urlsplit(req.full_url).path
                local_request = urllib.request.Request(destination, req.data, dict(req.header_items()))
                return cls.local.open(local_request, timeout=timeout)

        bridge.OPENER = LoopbackTransport()
        server = serve(bridge.Handler)
        bridge.PORT = server.server_port
        bridge.ORIGIN = f"http://127.0.0.1:{bridge.PORT}"
        with cls.local.open(bridge.ORIGIN + "/api/status") as status:
            cls.token = json.load(status)["token"]

    def generate(self, provider):
        req = urllib.request.Request(bridge.ORIGIN + "/api/generate",
            json.dumps({"provider": provider, "model": "mock", "prompt": "hello", "max_tokens": 500}).encode(),
            {"Origin": bridge.ORIGIN, "X-Hibiya-Session": self.token, "Content-Type": "application/json"})
        with self.local.open(req, timeout=5) as response:
            return json.load(response)

    def test_protocols(self):
        for provider, path in [
            ("openai", "/v1/chat/completions"), ("custom", "/custom/chat/completions"),
            ("anthropic", "/v1/messages"), ("gemini", "/v1beta/models/mock:generateContent"),
            ("ollama", "/api/chat"),
        ]:
            with self.subTest(provider=provider):
                self.assertEqual(self.generate(provider), {"text": "ok"})
                received, headers, body = self.provider.received
                self.assertEqual(received, path)
                if provider == "gemini":
                    self.assertEqual(headers["x-goog-api-key"], "test-only")
                    self.assertEqual(body["contents"][0]["parts"][0]["text"], "hello")
                    self.assertEqual(body["generationConfig"]["maxOutputTokens"], 500)
                else:
                    self.assertEqual(body["model"], "mock")
                    self.assertEqual(body["messages"], [{"role": "user", "content": "hello"}])
                    if provider == "anthropic":
                        self.assertEqual(headers["anthropic-version"], "2023-06-01")
                        self.assertEqual(headers["x-api-key"], "test-only")
                    if provider in ("custom", "openai"):
                        self.assertEqual(headers["Authorization"], "Bearer test-only")
                    if provider == "ollama":
                        self.assertEqual(body["options"]["num_predict"], 500)
                    else:
                        field = "max_completion_tokens" if provider == "openai" else "max_tokens"
                        self.assertEqual(body[field], 500)

    def test_capacity_and_disconnect(self):
        self.provider.gate = threading.Event()
        self.provider.started = 0
        self.provider.condition = threading.Condition()
        abandoned = HTTPConnection("127.0.0.1", bridge.PORT, timeout=5)
        try:
            with ThreadPoolExecutor(1) as workers:
                active = workers.submit(self.generate, "openai")
                abandoned.request("POST", "/api/generate", json.dumps({
                    "provider": "openai", "model": "mock", "prompt": "abandoned"
                }), {"Origin": bridge.ORIGIN, "X-Hibiya-Session": self.token,
                     "Content-Type": "application/json"})
                try:
                    with self.provider.condition:
                        self.assertTrue(self.provider.condition.wait_for(
                            lambda: self.provider.started == 2, timeout=4))
                    abandoned.close()
                    with self.assertRaises(urllib.error.HTTPError) as caught:
                        self.generate("openai")
                    with caught.exception as err:
                        self.assertEqual(err.code, 429)
                        self.assertIn("busy", json.load(err)["error"].lower())
                    self.assertEqual(self.provider.started, 2)
                finally:
                    self.provider.gate.set()
                self.assertEqual(active.result(timeout=5), {"text": "ok"})
            # Both slots must be available after the abandoned upstream request settles.
            deadline = time.monotonic() + 4
            for _ in range(2):
                self.assertTrue(bridge.UPSTREAM_SLOTS.acquire(timeout=max(0, deadline - time.monotonic())))
                self.addCleanup(bridge.UPSTREAM_SLOTS.release)
        finally:
            abandoned.close()
            self.provider.gate = None

    def test_upstream_error(self):
        self.provider.reply_status = 429
        self.addCleanup(setattr, self.provider, "reply_status", 200)
        with self.assertRaises(urllib.error.HTTPError) as caught:
            self.generate("openai")
        with caught.exception as err:
            self.assertEqual(err.code, 502)
            self.assertIn("429", json.load(err)["error"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
