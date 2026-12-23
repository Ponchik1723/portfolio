import pathlib, subprocess
ROOT = pathlib.Path("portfolio")
for d in ["docs", "exports", "qa/reports", "cases", ".github/workflows"]:
    (ROOT / d).mkdir(parents=True, exist_ok=True)
(ROOT / "pytest.ini").write_text(
    "[pytest]\naddopts = -ra --strict-markers\n"
    "markers =\n    smoke\n    contract\n    negative\n    req(id): requirement link\n",
    encoding="utf-8")
(ROOT / "requirements.txt").write_text("requests>=2.31\npytest>=8.0\npytest-html\npyyaml\n", encoding="utf-8")
(ROOT / "README.md").write_text("# Портфолио\n\n| Артефакт | Форматы | Версия |\n|---|---|---|\n", encoding="utf-8")
(ROOT / "CHANGELOG.md").write_text("# Changelog\n\n## v1.0\n- ТЗ и руководство пользователя\n", encoding="utf-8")
subprocess.run(["git", "init", str(ROOT)], check=False)
print("Ядро создано:", ROOT)