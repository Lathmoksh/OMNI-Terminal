"""Start only the local OMNI development processes; never kill existing services."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time


ROOT = Path(__file__).resolve().parent


def python_executable():
    for filename in (".venv/Scripts/python.exe", ".venv/bin/python", ".venv-test/Scripts/python.exe",
                     ".venv-test/bin/python", "omni_backend/venv/Scripts/python.exe"):
        candidate = ROOT / filename
        if candidate.is_file():
            return str(candidate)
    return sys.executable


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--with-models", action="store_true", help="Also launch existing local ML services.")
    args = parser.parse_args()
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise SystemExit("npm is unavailable. Install Node.js first.")
    python = python_executable()
    environment = os.environ.copy()
    environment.setdefault("REDIS_URL", "redis://127.0.0.1:6379/0")
    from urllib.parse import urlsplit
    if urlsplit(environment["REDIS_URL"]).hostname not in ("127.0.0.1", "localhost", "::1"):
        raise SystemExit("This local launcher only accepts a loopback Redis URL.")
    environment["OMNI_IN_MEMORY"] = "false"
    environment["ML_ENG1_URL"] = "http://127.0.0.1:8001"
    environment["ML_ENG2_URL"] = "http://127.0.0.1:8002"
    environment["NEXT_PUBLIC_OMNI_API"] = "http://127.0.0.1:8000"
    environment["NEXT_PUBLIC_OMNI_WS"] = "ws://127.0.0.1:8000/ws/live/"
    # Redis is explicitly a prerequisite, not a system service started by us.
    commands = [
        ("backend", [python, "manage.py", "runserver", "127.0.0.1:8000", "--noreload"], ROOT/"omni_backend"),
        ("worker", [python, "manage.py", "refresh_market"], ROOT/"omni_backend"),
        ("frontend", [npm, "run", "dev"], ROOT),
    ]
    if args.with_models:
        commands.extend([
            ("vision", [python, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8001"], ROOT/"ml"/"eng1"),
            ("nlp", [python, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8002"], ROOT/"ml"/"eng2"),
        ])
    launched = []
    try:
        for name, cmd, cwd in commands:
            print(f"Launching {name}: {cwd}", flush=True)
            launched.append((name, subprocess.Popen(cmd, cwd=cwd, env=environment)))
        print("Local processes launched. Check diagnostics for Redis and service readiness.")
        print("Frontend: http://127.0.0.1:3000; Ctrl+C stops launched processes.", flush=True)
        while True:
            for name, process in launched:
                if process.poll() is not None:
                    raise RuntimeError(f"{name} stopped with code {process.returncode}")
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        for _, process in reversed(launched):
            if process.poll() is None:
                process.terminate()
        for _, process in launched:
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()


if __name__ == "__main__":
    main()
