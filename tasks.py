"""Единая точка входа: docs / test / bugs / trace / all. Кроссплатформенно, без make."""
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).parent


def run(cmd):
    print(">", " ".join(map(str, cmd)))
    subprocess.run(cmd, check=True, cwd=ROOT)


def _pandoc():
    if shutil.which("pandoc"):
        return None
    try:
        import pypandoc
        return pypandoc
    except ImportError:
        sys.exit("Нет pandoc. Выполните: python -m pip install pypandoc-binary")


def docs():
    pp = _pandoc()
    out = ROOT / "exports"
    out.mkdir(exist_ok=True)
    for md in sorted((ROOT / "docs").glob("*.md")):
        docx = out / (md.stem + ".docx")
        extra = ["--reference-doc", str(ROOT / "template.docx")] if (ROOT / "template.docx").exists() else []
        if pp:
            pp.convert_file(str(md), str(docx), format="md", extra_args=extra)
        else:
            run(["pandoc", str(md), "-o", str(docx)] + extra)
        if shutil.which("soffice"):
            run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", str(out), str(docx)])
        else:
            print("PDF: откройте", docx.name, "в Word -> Сохранить как PDF (или установите LibreOffice)")


def test():
    rep = ROOT / "web" / "reports"
    rep.mkdir(parents=True, exist_ok=True)
    run([sys.executable, "-m", "pytest", "qa",
         "-m", "smoke or contract or integrity or negative",
         "--html=web/reports/report.html", "--self-contained-html",
         "--junitxml=web/reports/junit.xml"])


def bugs():
    run([sys.executable, "tools/bugreport.py", "web/reports/junit.xml", "cases"])


def trace():
    run([sys.executable, "tools/trace.py", "web/data/trace.json", "qa", "cases/traceability.md"])


CMD = {"docs": docs, "test": test, "bugs": bugs, "trace": trace}
if __name__ == "__main__":
    args = sys.argv[1:] or ["all"]
    for a in args:
        if a == "all":
            docs(); test(); bugs(); trace()
        else:
            CMD[a]()