"""trace.json + маркеры req в qa/ -> cases/traceability.md."""
import json
import pathlib
import re
import sys

src, qa_dir, out = map(pathlib.Path, sys.argv[1:4])
rows = json.loads(src.read_text(encoding="utf-8")).get("rows", [])
found = {}
for f in sorted(qa_dir.glob("test_*.py")):
    for m in re.finditer(r'@pytest\.mark\.req\("(F\d+)"\)\s*\ndef (test_\w+)', f.read_text(encoding="utf-8")):
        found.setdefault(m.group(1), []).append(m.group(2))
lines = ["| Требование | Описание | Тест-кейс | Автотест (план) | Автотесты (факт) | Покрытие |",
         "|---|---|---|---|---|---|"]
for r in rows:
    fact = found.get(r["f"], [])
    cov = r.get("cov", "manual")
    if fact and cov == "manual":
        cov = "auto"
    lines.append("| %s | %s | %s | %s | %s | %s |" % (
        r["f"], r["req"], r["tc"], r["at"], ", ".join(fact) or "-", cov))
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("Матрица собрана:", out)