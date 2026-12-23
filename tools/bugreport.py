"""junit.xml -> черновики баг-репортов в cases/."""
import pathlib
import sys
import xml.etree.ElementTree as ET

junit, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
n = 0
for tc in ET.parse(junit).getroot().iter("testcase"):
    fail = tc.find("failure")
    if fail is None:
        fail = tc.find("error")
    if fail is None:
        continue
    n += 1
    body = (
        "# BUG-%03d: %s\n\n" % (n, tc.get("name"))
        + "- Компонент: %s\n" % tc.get("classname")
        + "- Шаги: воспроизвести тест `%s`\n" % tc.get("name")
        + "- Ожидаемо: проверка проходит\n"
        + "- Фактически: %s\n" % (fail.get("message") or "")[:300]
        + "- Лог:\n```\n%s\n```\n" % (fail.text or "")[:800]
        + "- Статус: open\n- Severity: TBD\n"
    )
    (out / ("BUG-%03d.md" % n)).write_text(body, encoding="utf-8")
print("Баг-репортов создано:", n)