import subprocess
import os
import sys
import threading
import time

# ANSI color codes for terminal
COLORS = {
    "ENG1": "\033[94m",    # Light Blue
    "ENG2": "\033[95m",    # Magenta
    "FRONTEND": "\033[96m",# Cyan
    "BACKEND": "\033[92m", # Green
    "SYSTEM": "\033[93m",  # Yellow
    "RESET": "\033[0m"     # Reset
}

def stream_output(pipe, prefix, color):
    """Reads lines from a pipe and prints them with a colored prefix."""
    try:
        for line in iter(pipe.readline, b''):
            decoded_line = line.decode('utf-8', errors='replace').rstrip()
            print(f"{color}[{prefix}] {decoded_line}{COLORS['RESET']}")
    except Exception as e:
        print(f"{COLORS['SYSTEM']}[SYSTEM] Error reading output for {prefix}: {e}{COLORS['RESET']}")

def run_all():
    print(f"{COLORS['SYSTEM']}==================================================={COLORS['RESET']}")
    print(f"{COLORS['SYSTEM']}   🚀 OMNI Terminal: Unified Command Center{COLORS['RESET']}")
    print(f"{COLORS['SYSTEM']}==================================================={COLORS['RESET']}")
    
    print(f"{COLORS['SYSTEM']}[SYSTEM] Cleaning up old processes to prevent port conflicts...{COLORS['RESET']}")
    for port in [8000, 8001, 8002, 5173, 5174, 5175]:
        try:
            output = subprocess.check_output(f"netstat -ano | findstr :{port}", shell=True).decode()
            for line in output.strip().split('\n'):
                if 'LISTENING' in line:
                    pid = line.strip().split()[-1]
                    os.system(f"taskkill /PID {pid} /F >nul 2>&1")
        except Exception:
            pass
    
    root_dir = os.path.dirname(os.path.abspath(__file__))
    
    # We will use the VENV python executable if it exists
    venv_python = os.path.join(root_dir, "omni_backend", "venv", "Scripts", "python.exe")
    if os.path.exists(venv_python):
        python_exe = venv_python
    else:
        python_exe = sys.executable
    
    processes = []
    
    # helper to start and stream
    def start_service(name, cmd, cwd, env=None, color=COLORS["SYSTEM"]):
        print(f"{COLORS['SYSTEM']}Starting {name}...{COLORS['RESET']}")
        p = subprocess.Popen(
            cmd,
            cwd=cwd,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            shell=True if sys.platform == "win32" and cmd[0] == "npm" else False
        )
        t = threading.Thread(target=stream_output, args=(p.stdout, name, color))
        t.daemon = True
        t.start()
        processes.append((name, p))
        return p

    # 1. Start ML Eng 1 (Vision)
    ml1_env = os.environ.copy()
    ml1_env["PYTHONPATH"] = "."
    start_service(
        "ENG1", 
        [python_exe, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"],
        cwd=os.path.join(root_dir, "ml", "eng1"),
        env=ml1_env,
        color=COLORS["ENG1"]
    )
    
    # 2. Start ML Eng 2 (NLP)
    ml2_env = os.environ.copy()
    ml2_env["PYTHONPATH"] = "."
    start_service(
        "ENG2", 
        [python_exe, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8002"],
        cwd=os.path.join(root_dir, "ml", "eng2"),
        env=ml2_env,
        color=COLORS["ENG2"]
    )
    
    # 3. Start React Frontend
    start_service(
        "FRONTEND", 
        ["npm", "run", "dev"],
        cwd=os.path.join(root_dir, "frontend"),
        color=COLORS["FRONTEND"]
    )
    
    # 4. Start Django Backend (Main Intelligence Hub)
    start_service(
        "BACKEND", 
        [python_exe, "manage.py", "runserver", "0.0.0.0:8000"],
        cwd=os.path.join(root_dir, "omni_backend"),
        color=COLORS["BACKEND"]
    )
    
    print(f"\n{COLORS['SYSTEM']}✅ ALL SYSTEMS ONLINE{COLORS['RESET']}")
    print(f"{COLORS['SYSTEM']}---------------------------------------------------{COLORS['RESET']}")
    print(f"{COLORS['FRONTEND']}- Frontend UI: http://localhost:5173{COLORS['RESET']}")
    print(f"{COLORS['BACKEND']}- Master API:  http://localhost:8000{COLORS['RESET']}")
    print(f"{COLORS['ENG1']}- ML Eng 1:    http://localhost:8001{COLORS['RESET']}")
    print(f"{COLORS['ENG2']}- ML Eng 2:    http://localhost:8002{COLORS['RESET']}")
    print(f"{COLORS['SYSTEM']}---------------------------------------------------{COLORS['RESET']}")
    print(f"{COLORS['SYSTEM']}Press Ctrl+C to stop all services.{COLORS['RESET']}\n")
    
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print(f"\n{COLORS['SYSTEM']}🛑 Shutting down all services...{COLORS['RESET']}")
        for name, p in processes:
            print(f"{COLORS['SYSTEM']}Terminating {name}...{COLORS['RESET']}")
            p.terminate()
            
        sys.exit(0)

if __name__ == "__main__":
    run_all()
