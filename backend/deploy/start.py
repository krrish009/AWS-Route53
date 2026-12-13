"""Run the loopback-only API and public Next.js server as one service."""
import os
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
children = []
stopping = False


def stop(_signum, _frame):
    global stopping
    stopping = True


def start(args, cwd, env=None):
    child = subprocess.Popen(args, cwd=cwd, env=env)
    children.append(child)
    return child


def main():
    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    port = int(os.environ.get("PORT", "3000"))
    if not 1 <= port <= 65535 or port == 8000:
        raise ValueError("PORT must be valid and must not be 8000")
    try:
        api = start([sys.executable, "-m", "uvicorn", "app.main:app",
                     "--host", "127.0.0.1", "--port", "8000"], ROOT / "backend")
        deadline = time.monotonic() + 30
        while not stopping:
            if api.poll() is not None:
                raise RuntimeError("API exited during startup")
            try:
                with urllib.request.urlopen("http://127.0.0.1:8000/api/health", timeout=1) as response:
                    if response.status == 200:
                        break
            except (OSError, urllib.error.URLError):
                pass
            if time.monotonic() >= deadline:
                raise RuntimeError("API did not become ready")
            time.sleep(0.25)
        if stopping:
            return 0
        env = {**os.environ, "HOSTNAME": "0.0.0.0", "PORT": str(port)}
        start(["node", "server.js"], ROOT / "frontend", env)
        while not stopping:
            if any(child.poll() is not None for child in children):
                print("A service process exited unexpectedly", file=sys.stderr, flush=True)
                return 1
            time.sleep(0.25)
        return 0
    finally:
        for child in children:
            if child.poll() is None:
                child.terminate()
        deadline = time.monotonic() + 8
        for child in children:
            try:
                child.wait(timeout=max(0, deadline - time.monotonic()))
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait()


if __name__ == "__main__":
    sys.exit(main())
