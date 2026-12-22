"""Run the dashboard tests in a fresh local Chromium profile. No pip packages."""
import http.server
import os
from pathlib import Path
import queue
import shutil
import subprocess
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[1]
results = queue.Queue()


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_POST(self):
        if self.path != "/test-result":
            return self.send_error(404)
        size = min(2048, int(self.headers.get("Content-Length", "0")))
        text = self.rfile.read(size).decode()
        self.send_response(204)
        self.end_headers()
        results.put(text)


def main():
    chrome = os.getenv("CHROME_BIN") or shutil.which("google-chrome") or shutil.which("chromium")
    if not chrome:
        raise SystemExit("Set CHROME_BIN to your Chromium or Chrome executable.")
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server, \
            tempfile.TemporaryDirectory() as profile:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/tests/browser.html?isolated"
        process = subprocess.Popen([chrome, "--headless", "--no-first-run",
                                    "--disable-background-networking",
                                    "--user-data-dir=" + profile, url])
        try:
            result = results.get(timeout=40)
            if result != "BROWSER_PASS":
                raise SystemExit(result)
            print(result)
        except queue.Empty:
            raise SystemExit("Browser test timed out")
        finally:
            process.terminate()
            process.wait(timeout=10)
            server.shutdown()


if __name__ == "__main__":
    main()
