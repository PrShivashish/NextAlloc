"""Make a self-contained hosted lab with every supported CP-SAT result."""
from itertools import product
from pathlib import Path
import json

from public_demo import PAGE, scenario


def export():
    cases = {}
    for caps in product(range(5), repeat=3):
        row = scenario(*caps)
        assert len(row["global"]) >= len(row["greedy"])
        cases[",".join(map(str, caps))] = row
    source = 'const r=await fetch("/scenario?"+params);if(!r.ok)throw Error();\n const result=await r.json();'
    assert source in PAGE
    page = PAGE.replace(source, 'const result=cases[[...params.values()].join(",")];')
    page = page.replace("<script>", "<script>\nconst cases=" + json.dumps(cases, separators=(",", ":")) + ";\n")
    page = page.replace("This example uses invented scores", "All 125 combinations were solved ahead of time with OR-Tools. This example uses invented scores")
    Path(__file__).with_name("index.html").write_text(page, encoding="utf-8")
    print(len(cases), "scenarios exported")


if __name__ == "__main__":
    export()
