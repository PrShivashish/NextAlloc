"""A bounded, anonymous scenario lab using the original NextAlloc solver."""
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, Query, HTTPException
from fastapi.responses import HTMLResponse
from optimizer import optimize

app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
PAGE = Path(__file__).with_name("lab.html").read_text(encoding="utf-8")
SCORES = ((94, 90, 0), (92, 0, 0), (0, 93, 83), (0, 91, 0),
          (81, 0, 89), (0, 0, 84), (73, 76, 0), (0, 0, 72))


@app.middleware("http")
async def headers(request, call_next):
    response = await call_next(request)
    response.headers.update({
        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'",
        "Cache-Control": "public, max-age=180" if response.status_code == 200 else "no-store",
    })
    return response


@app.get("/", response_class=HTMLResponse)
def homepage():
    return PAGE


@lru_cache(maxsize=125)
def solve(web, data, cloud):
    result = optimize({
        "candidates": list(range(len(SCORES))),
        "opportunities": [{"id": i, "capacity": n} for i, n in enumerate((web, data, cloud))],
        "pairs": [{"c": c, "i": i, "score": s}
                  for c, scores in enumerate(SCORES) for i, s in enumerate(scores) if s],
        "params": {"maxTimeSeconds": 2, "workers": 1, "seed": 42}
    })
    if result["status"] != "OPTIMAL":
        raise HTTPException(503, "No proven optimum. Please retry.")
    return {key: result[key] for key in ("global", "greedy", "status")} | {"scores": SCORES}


@app.get("/scenario")
def scenario(web: int = Query(1, ge=0, le=4), data: int = Query(3, ge=0, le=4),
             cloud: int = Query(3, ge=0, le=4)):
    if web + data + cloud == 0:
        return {"global": [], "greedy": [], "scores": SCORES, "status": "NO_SEATS"}
    return solve(web, data, cloud)
