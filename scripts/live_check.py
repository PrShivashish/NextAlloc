"""Read-only availability check. --sample runs 24 GETs, three at a time."""
from concurrent.futures import ThreadPoolExecutor
from time import perf_counter
from urllib.request import urlopen
import sys
import json
import re

BASE = "https://nextalloc-practice.onrender.com"


def read(url):
    with urlopen(url, timeout=150) as response:
        if response.status != 200 or response.url != url:
            raise RuntimeError("Unexpected status or redirect")
        return response.read(), response.headers


def verify():
    data, _ = read(BASE + "/actuator/health")
    assert json.loads(data)["status"] == "UP"
    html, headers = read(BASE + "/")
    assert b"NextAlloc" in html
    assert headers.get("X-Content-Type-Options") == "nosniff"
    assert "frame-ancestors 'none'" in headers.get("Content-Security-Policy", "")
    asset = re.search(rb'src="(/assets/index-[A-Za-z0-9_-]+\.js)"', html)
    assert asset
    js, _ = read(BASE + asset[1].decode())
    assert b"repeat-password" in js and b"Create a practice account" in js
    print("Live checks passed")


def sample(i):
    start = perf_counter()
    path, marker = [("/", b"NextAlloc"), ("/actuator/health", b"UP")][i % 2]
    assert marker in read(BASE + path)[0]
    return round((perf_counter() - start) * 1000)


if __name__ == "__main__":
    verify()
    if "--sample" in sys.argv:
        with ThreadPoolExecutor(max_workers=3) as pool:
            times = sorted(pool.map(sample, range(24)))
        print("24/24 successful; ms median", (times[11]+times[12])/2,
              "p95", times[22], "max", times[-1])
