"""SmokePilot MVP: OpenAPI-спека -> план проверок + parametrized pytest-файл."""
import json
import pathlib
import sys

import requests

spec_arg = sys.argv[sys.argv.index("--spec") + 1]
spec = requests.get(spec_arg, timeout=20).json() if spec_arg.startswith("http") \
    else json.loads(pathlib.Path(spec_arg).read_text(encoding="utf-8"))
base = spec.get("servers", [{"url": "https://petstore3.swagger.io/api/v3"}])[0]["url"]
plan = []
for path, methods in spec.get("paths", {}).items():
    for method, op in methods.items():
        if method in ("get", "post", "put", "patch", "delete"):
            plan.append({"method": method.upper(), "path": path,
                         "opid": op.get("operationId", path),
                         "secured": bool(op.get("security"))})
pathlib.Path("qa/generated_plan.json").write_text(json.dumps({"base": base, "cases": plan}, indent=1), encoding="utf-8")
src = '''import json, pathlib, pytest, requests
PLAN = json.loads(pathlib.Path(__file__).parent.joinpath("generated_plan.json").read_text())
@pytest.mark.smoke
@pytest.mark.parametrize("case", PLAN["cases"], ids=lambda c: c["opid"])
def test_endpoint(case):
    url = PLAN["base"] + case["path"]
    r = requests.request(case["method"], url, timeout=10)
    assert r.status_code < 500, f"{case['opid']}: server error {r.status_code}"
    if case["method"] == "GET" and r.status_code == 200:
        assert "application/json" in r.headers.get("Content-Type", "")
'''
pathlib.Path("qa/test_generated.py").write_text(src, encoding="utf-8")
print("Сгенерировано проверок:", len(plan))