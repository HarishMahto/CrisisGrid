import subprocess
import sys
res = subprocess.run([r"C:\Users\HP\Desktop\Solution2026\backend\venv\Scripts\python.exe", "-m", "pytest", "tests/", "--tb=short"], capture_output=True, text=True)
with open("test_out.txt", "w", encoding="utf-8") as f:
    f.write(res.stdout)
    f.write(res.stderr)
